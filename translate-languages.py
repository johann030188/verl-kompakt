"""Incremental, local machine translation DE→EN (→RU/TR/AR). No text is sent to a translation service.

Models are public Argos packages pinned by SHA-256; only CTranslate2 model data and SentencePiece
tokenizers are read, never pickle/Python model code. Reviewed text (ui-<lang>.json) wins over MT.
Usage: python translate-languages.py [--check] [--lang ru,en]

Turkish and Arabic content is NOT machine-translated by default (auto: False). A test run on
17.12.2026 showed that the two-step chains de→en→tr and de→en→ar changed facts (e.g. weekday
„Mittwoch“ became „Monday“, „Verl“ became „oven“) and left whole sentences in English. Their
interfaces use the hand-written ui-tr.json/ui-ar.json; content stays German until a better model
or a native-speaker review is available. They can still be tested explicitly with --lang tr,ar.
"""
import argparse, collections, datetime, hashlib, json, os, pathlib, re, sys, tempfile, urllib.request, zipfile

# name -> (sha256 of the .argosmodel archive, folder name inside the archive)
MODELS = {
    'translate-de_en-1_3': ('becc2b0011f8249fcb89be9ecb75ba0d876b1fab93c28ee6ff0420936897d637', 'translate-de_en-1_3'),
    'translate-en_ru-1_9': ('591d743ae103752b88ffc38785c50421320f4eff93c8967e0d3d2e14d4e27811', 'translate-en_ru-1_9'),
    'translate-en_tr-1_5': ('2d553a00880a0c21dea5b1c375535659e6bf18c9bf2ce9847c2a2fd2ff50316a', 'translate-en_tr-1_5'),
    'translate-en_ar-1_0': ('e2a6e84337f7ebbb55f9dc61dcba3a861c0d786ae5a46fa198fd8d6473f5c775', 'en_ar'),
}
# Output file, reviewed overrides and model chain per target language.
LANGUAGES = {
    'ru': {'output': 'russian.json', 'reviewed': 'ui-ru.json', 'chain': ['translate-de_en-1_3', 'translate-en_ru-1_9']},
    'en': {'output': 'english.json', 'reviewed': 'ui-en.json', 'chain': ['translate-de_en-1_3']},
    'tr': {'output': 'turkish.json', 'reviewed': 'ui-tr.json', 'chain': ['translate-de_en-1_3', 'translate-en_tr-1_5'], 'auto': False},
    'ar': {'output': 'arabic.json', 'reviewed': 'ui-ar.json', 'chain': ['translate-de_en-1_3', 'translate-en_ar-1_0'], 'auto': False},
}
TEXT_KEYS = {'title','summary','paragraphs','relevance','imageCaption','category','credit','label','day','weekday','note','notice','bookingNotice','membershipInfo','seasonLabel','programLabel','scheduleNotice','ageLabel','feeLabel','period','description','sport','name','location','source','type','notes','audience','assessment','caution','cuisine','setting','sourceLabel','availabilityLabel','eventTitle'}
SKIP_KEYS = {'streets','stops','urls','team','home','away','teamURL','address','stationName','direction','provider','place','organizer'}
NAMES = {'Verl kompakt','Stadt Verl','TV Verl','SC Verl','Sportclub Verl','Droste-Haus','Radio Gütersloh','Schulministerium NRW','Polizei Gütersloh / Presseportal'}
def clean(s): return re.sub(r'\s+', ' ', str(s)).strip()

# Strings with operator/family details must never enter the public translation file.
# Personal names are kept out of this public script: list them one per line in the
# untracked file .private-terms (see .gitignore) or in VERL_PRIVATE_TERMS (comma-separated).
def _private_terms():
    terms=['Johann','hotmail']
    f=pathlib.Path(__file__).with_name('.private-terms')
    if f.exists(): terms+=[t.strip() for t in f.read_text(encoding='utf-8').splitlines() if t.strip() and not t.startswith('#')]
    terms+=[t.strip() for t in os.environ.get('VERL_PRIVATE_TERMS','').split(',') if t.strip()]
    return re.compile('|'.join(re.escape(t) for t in terms),re.I)
PRIVATE_TERMS=_private_terms()
def private_text(s): return bool(PRIVATE_TERMS.search(s) or re.search(r'[\w.+-]+@[\w-]+\.[\w.]+',s))

def load(path, default=None):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except FileNotFoundError: return default
def collect(value, result, key='', parents=()):
    if key in SKIP_KEYS: return
    if isinstance(value, dict):
        for k,v in value.items(): collect(v, result, k, parents+(key,))
    elif isinstance(value,list):
        for v in value: collect(v,result,key,parents)
    elif isinstance(value,str) and key in TEXT_KEYS:
        s=clean(value)
        if len(s)>1 and re.search(r'[A-Za-zÄÖÜäöüß]',s) and not re.search(r'https?://|@|\[object Object\]',s) and s not in NAMES: result.add(s)
def prepare_models(root, names):
    root.mkdir(parents=True,exist_ok=True)
    for name in names:
        digest, inner = MODELS[name]
        target=root/name
        if (target/'model/model.bin').exists() and (target/'sentencepiece.model').exists(): continue
        archive=root/(name+'.argosmodel')
        if not archive.exists():
            req=urllib.request.Request('https://data.argosopentech.com/argospm/v1/'+name+'.argosmodel',headers={'User-Agent':'VerlKompakt translation setup'})
            with urllib.request.urlopen(req,timeout=90) as response, archive.open('wb') as output:
                while chunk:=response.read(1024*1024): output.write(chunk)
        if hashlib.sha256(archive.read_bytes()).hexdigest()!=digest:
            archive.unlink(missing_ok=True); raise ValueError('Translation model checksum mismatch: '+name)
        with zipfile.ZipFile(archive) as z:
            for member in z.infolist():
                # Extract only inert inference files; skip Stanza .pt / pickle models.
                if member.filename.startswith(inner+'/model/') or member.filename==inner+'/sentencepiece.model':
                    if '..' in pathlib.PurePosixPath(member.filename).parts: raise ValueError('Unsafe model path')
                    z.extract(member,root)
        if inner!=name:
            if target.exists(): raise ValueError('Model folder already exists: '+name)
            (root/inner).rename(target)
        archive.unlink(missing_ok=True)
def pieces(text, limit=240):
    sentences=re.split(r'(?<=[.!?;])\s+(?=[A-ZÄÖÜ0-9„«(])',text)
    out=[]
    for s in sentences:
        while len(s)>limit:
            pos=s.rfind(' ',0,limit)
            if pos<limit//3: pos=limit
            out.append(s[:pos]);s=s[pos:].lstrip()
        if s:out.append(s)
    return out
def protect_numbers(text):
    originals=[]
    def sub(m):
        i=len(originals);originals.append(m.group(0));letters=''
        while True:
            letters=chr(65+i%26)+letters;i=i//26-1
            if i<0:break
        return ' __NUM_'+letters+'__ '
    return re.sub(r'\d+(?:[.,:/–-]\d+)*',sub,text),originals
def restore_numbers(text,originals):
    result=text
    for i,value in enumerate(originals):
        n=i;letters=''
        while True:
            letters=chr(65+n%26)+letters;n=n//26-1
            if n<0:break
        marker='__NUM_'+letters+'__'
        if result.count(marker)!=1:raise ValueError('Number placeholder changed during translation: '+repr(text)+' expected '+marker)
        result=result.replace(marker,value)
    if '__NUM_' in result:raise ValueError('Unexpected number placeholder')
    return result
def wanted_strings(root):
    wanted=set()
    for file in ['live.json','articles.json','droste-program.json','opening-hours.json','event-tips.json','restaurants.json','family-guide.json','verl-abc.json','event-prices.json','development/directory-extras.json','development/directory-contacts.json']:
        value=load(root/file,{});collect(value,wanted)
    wanted.update(clean(s) for s in load(root/'translation-ui-strings.json',[]) if clean(s) and not private_text(s))
    return wanted
def plan(root, lang, wanted):
    cfg=LANGUAGES[lang]
    reviewed={k:v for k,v in load(root/cfg['reviewed'],{}).items() if not private_text(k)}
    old=load(root/cfg['output'],{}); translations=dict(old.get('translations',{}))
    translations.update(reviewed)
    stale=set(translations)-wanted-set(reviewed)
    for key in stale: del translations[key]
    missing=sorted(s for s in wanted if s not in translations)
    changed=any(old.get('translations',{}).get(k)!=v for k,v in reviewed.items())
    return {'cfg':cfg,'reviewed':reviewed,'old':old,'translations':translations,'stale':stale,'missing':missing,'changed':changed}
class Engines:
    def __init__(self, model_dir):
        self.dir=pathlib.Path(model_dir); self.loaded={}
    def get(self, name):
        if name not in self.loaded:
            prepare_models(self.dir,[name])
            import ctranslate2, sentencepiece
            p=self.dir/name
            self.loaded[name]=(sentencepiece.SentencePieceProcessor(model_file=str(p/'sentencepiece.model')),ctranslate2.Translator(str(p/'model'),device='cpu',compute_type='int8',inter_threads=1,intra_threads=min(4,os.cpu_count() or 2)))
        return self.loaded[name]
MONTHS_EN='January|February|March|April|May|June|July|August|September|October|November|December'
def tidy(text, lang):
    """Small, safe clean-ups of model output that do not change meaning."""
    if lang=='en':
        # „16. December“ → „16 December“, „1. to 3. January“ → „1 to 3 January“
        text=re.sub(r'\b(\d{1,2})\.\s+(?=(?:'+MONTHS_EN+r')\b)',r'\1 ',text)
        text=re.sub(r'\b(\d{1,2})\.\s+(to|and|or|until)\s+(?=\d{1,2} (?:'+MONTHS_EN+r')\b)',r'\1 \2 ',text)
        text=re.sub(r'(\d)Euro\b',r'\1 euros',text)
    return text
def translate_missing(missing, chain, engines, lang):
    def infer(values):
        for name in chain:
            tokenizer,engine=engines.get(name)
            tokens=[tokenizer.encode(v,out_type=str) for v in values]
            if any(len(v)>480 for v in tokens):raise ValueError('Translation input exceeded safe token length')
            output=engine.translate_batch(tokens,beam_size=4,max_decoding_length=512,max_input_length=512)
            values=[tokenizer.decode(v.hypotheses[0]) for v in output]
        return values
    done={}; errors=[]
    entries=[(s,pieces(s)) for s in missing]
    for start in range(0,len(entries),24):
        batch=entries[start:start+24];chunks=[chunk for _,parts in batch for chunk in parts];protected=[protect_numbers(c) for c in chunks];values=[p[0] for p in protected]
        values=infer(values)
        for i,(value,protected_item) in enumerate(zip(values,protected)):
            try:values[i]=clean(restore_numbers(value,protected_item[1]))
            except ValueError:
                # If a model altered a placeholder, keep every numeric value
                # verbatim and translate only the surrounding text segments.
                split=re.split(r'(\d+(?:[.,:/–-]\d+)*)',chunks[i]);plain=[x for j,x in enumerate(split) if j%2==0 and x.strip()];translated=iter(infer(plain))
                values[i]=clean(' '.join(next(translated) if j%2==0 and x.strip() else x for j,x in enumerate(split)))
        offset=0
        for source,parts in batch:
            result=' '.join(values[offset:offset+len(parts)]);offset+=len(parts)
            # Never accept a blank/error response as a translation.
            if not result.strip(): errors.append(source);continue
            done[source]=tidy(result,lang)
        print(json.dumps({'lang':lang,'translated':min(start+24,len(entries)),'total':len(entries)}),flush=True)
    return done, errors
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',default='.');ap.add_argument('--check',action='store_true');ap.add_argument('--lang',default=','.join(l for l,c in LANGUAGES.items() if c.get('auto',True)));ap.add_argument('--model-dir',default=os.environ.get('VERL_TRANSLATION_MODELS',str(pathlib.Path.home()/'.cache/verl-translation-models')));a=ap.parse_args();root=pathlib.Path(a.root)
    langs=[l.strip() for l in a.lang.split(',') if l.strip()]
    for l in langs:
        if l not in LANGUAGES: raise SystemExit('Unknown language: '+l)
    wanted=wanted_strings(root); plans={l:plan(root,l,wanted) for l in langs}
    if a.check:
        report={l:{'missing':len(p['missing']),'cached':len(p['translations']),'needed':bool(p['missing'] or p['changed'] or p['stale'] or not (root/p['cfg']['output']).exists())} for l,p in plans.items()}
        needed=any(r['needed'] for r in report.values())
        print(json.dumps({'languages':report,'needed':needed},ensure_ascii=False))
        if os.environ.get('GITHUB_OUTPUT'):
            with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('needed='+str(needed).lower()+'\n')
        return
    engines=Engines(a.model_dir); failed=[]
    for lang,p in plans.items():
        cfg=p['cfg'];translations=p['translations'];errors=[]
        try:
            if p['missing']:
                done,errors=translate_missing(p['missing'],cfg['chain'],engines,lang);translations.update(done)
        except Exception as e:
            # A failed language never blocks the others and never removes earlier translations.
            print(json.dumps({'lang':lang,'error':str(e)[:300]},ensure_ascii=False),flush=True);failed.append(lang)
            if not (root/cfg['output']).exists(): continue
            errors=sorted(set(p['missing'])-set(translations))
        engine='Argos / CTranslate2 ('+', '.join(n.replace('translate-','').rsplit('-',2)[0].replace('_','-') for n in cfg['chain'])+'), reviewed overrides'
        result={'version':1,'source':'de','target':lang,'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00','Z'),'engine':engine,'reviewedCount':len(p['reviewed']),'translations':translations,'pending':errors,'contentHash':hashlib.sha256('\n'.join(sorted(wanted)).encode()).hexdigest()}
        target=root/cfg['output'];temp=target.with_suffix('.json.tmp');temp.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf-8');temp.replace(target)
        print(json.dumps({'lang':lang,'entries':len(translations),'missing':len(errors),'target':str(target)},ensure_ascii=False),flush=True)
        if errors: failed.append(lang)
    if failed: raise RuntimeError('Translations incomplete for: '+', '.join(sorted(set(failed))))
if __name__=='__main__':main()
