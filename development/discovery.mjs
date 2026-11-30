export const LIBRARY = {
 home:'https://www.bibliothek.verl.de/',
 catalog:'https://sb-verl.lmscloud.net/',
 lending:'https://www.bibliothek.verl.de/de/unsere-angebote/bibliothek-der-dinge.php',
};
export const LOCAL_MARKET={
 free:'https://www.kleinanzeigen.de/s-zu-verschenken/verl/c192l1639',
 books:'https://www.verl.de/politik-verwaltung/veroeffentlichungen/pressearchiv/news/lesestoff-fuer-alle-neuer-offener-buecherschrank-im-stadtgebiet.html',
 secondhand:'https://www.proarbeit.info/secondhand/verl/',
 swap:'https://www.kleinanzeigen.de/s-tauschen/verl/c273l1639',
 used:'https://www.kleinanzeigen.de/s-spielzeug/verl/preis::25/c23l1639',
};
export function giftsSearch(query=''){
 const terms=query.trim().slice(0,80).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(encodeURIComponent).join('-');
 return terms?'https://www.kleinanzeigen.de/s-zu-verschenken/verl/'+terms+'/k0c192l1639':LOCAL_MARKET.free;
}
