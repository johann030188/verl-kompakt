(() => {
  if (new URLSearchParams(location.search).get('anmerkungen') !== '1') return;
  document.documentElement.dataset.verlReview = '';
  const key = 'verl-kompakt.private-review.v1';
  let notes = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) notes = saved.filter(n => n && typeof n.area === 'string' && typeof n.text === 'string');
  } catch {}
  const open = document.createElement('button');
  open.type = 'button'; open.id = 'verl-review-open'; open.textContent = 'Anmerkungen';
  const panel = document.createElement('dialog');
  panel.id = 'verl-review';
  panel.setAttribute('aria-labelledby', 'verl-review-title');
  panel.innerHTML = `<div class="vr-title"><h2 id="verl-review-title">Meine Anmerkungen</h2><button type="button" class="vr-close">Schließen</button></div>
    <p>Hier kannst du Änderungen notieren. Sie bleiben in diesem Browser, bis du sie kopierst und im Chat teilst.</p>
    <form><label for="vr-area">Wo in der App?</label><input id="vr-area" maxlength="160" placeholder="z. B. Startseite, Wetter oder Logo" required>
    <label for="vr-note">Was soll sich ändern?</label><textarea id="vr-note" maxlength="4000" placeholder="Deine Idee" required></textarea>
    <div class="vr-actions"><button type="submit">Anmerkung speichern</button></div></form>
    <h3>Gespeichert</h3><ol class="vr-notes"></ol>
    <div class="vr-actions"><button type="button" class="vr-copy">Alle kopieren</button></div>
    <textarea class="vr-export" hidden readonly aria-label="Alle Anmerkungen zum Kopieren"></textarea>
    <p id="verl-review-status" role="status"></p>`;
  document.body.append(open, panel);
  const area = panel.querySelector('#vr-area'), note = panel.querySelector('#vr-note'),
        status = panel.querySelector('#verl-review-status'), list = panel.querySelector('.vr-notes'),
        copy = panel.querySelector('.vr-copy'), exported = panel.querySelector('.vr-export');
  const save = next => {
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { status.textContent = 'Speichern ist nicht möglich. Dein Text wurde nicht gelöscht.'; return false; }
    notes = next; render(); return true;
  };
  function render() {
    list.replaceChildren();
    copy.disabled = !notes.length;
    if (!notes.length) {
      const empty = document.createElement('li');
      empty.textContent = 'Noch keine Anmerkungen.';
      list.append(empty);
    }
    notes.forEach((entry, i) => {
      const li = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = entry.area + ': ';
      const del = document.createElement('button');
      del.type = 'button'; del.textContent = 'Entfernen'; del.setAttribute('aria-label', 'Anmerkung ' + (i + 1) + ' entfernen');
      del.addEventListener('click', () => {
        if (confirm('Diese Anmerkung löschen?') && save(notes.filter((_, j) => j !== i))) {
          exported.hidden = true; status.textContent = 'Anmerkung entfernt.';
        }
      });
      li.append(label, document.createTextNode(entry.text), del);
      list.append(li);
    });
  }
  open.addEventListener('click', () => panel.showModal());
  panel.querySelector('.vr-close').addEventListener('click', () => panel.close());
  panel.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const text = note.value.trim(), section = area.value.trim();
    if (!text || !section) { status.textContent = 'Bitte Bereich und Anmerkung eingeben.'; return; }
    if (save([...notes, {area:section, text}])) {
      note.value = ''; exported.hidden = true;
      status.textContent = 'In Safari gespeichert. Noch nicht gesendet.';
    }
  });
  copy.addEventListener('click', async () => {
    const out = 'Anmerkungen zu Verl kompakt\n\n' + notes.map((n, i) => (i + 1) + '. ' + n.area + ': ' + n.text).join('\n\n');
    try {
      await navigator.clipboard.writeText(out);
      status.textContent = 'Kopiert. Jetzt im Chat einfügen.';
    } catch {
      exported.value = out; exported.hidden = false; exported.focus(); exported.select();
      status.textContent = 'Text markiert. Bitte selbst kopieren.';
    }
  });
  render();
})();
