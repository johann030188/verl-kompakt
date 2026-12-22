// Öffentliche, kostenlose Spielplätze in Verl. Einzeln geprüft am 22.12.2026 an den Detailseiten der Stadt und am
// Spielplatzbedarfsbericht 2026. Eigene Kurzangaben, keine übernommenen Texte oder Bilder. geo = Kartenmarke der Stadtseite.
export const PLAYGROUND_SOURCES={
 overview:'https://www.verl.de/wohnen-leben/angebote-fuer-kinder/spielplaetze.html',
 report:'https://www.verl.de/fileadmin/user_upload/Bilder_und_Dateien/05_Politik_und_Verwaltung/02_Verwaltung/Veroeffentlichungen/Spielplatzbedarfsbericht_2026.pdf',
 checkedAt:'2026-12-22',
};
export const PLAYGROUND_DISTRICTS=['Bornholte','Kaunitz','Sende','Sürenheide','Verl'];
export const PLAYGROUNDS=[
 {id:'annaburger-strasse',district:'Verl',name:'Annaburger Straße',address:'Annaburger Straße, 33415 Verl',note:'Eingezäunt, zwei Zugänge',features:['Karussell','Wippe'],geo:[51.880541,8.518612],page:'annaburger-strasse'},
 {id:'kleiststrasse',district:'Verl',name:'Kleiststraße',address:'Kleiststraße, 33415 Verl',features:['Seilbahn','Inklusionsspielgerät'],geo:[51.870019,8.501484],page:'kleiststrasse'},
 {id:'loensweg',district:'Verl',name:'Lönsweg',address:'Lönsweg, 33415 Verl',note:'Zugang über den Parkplatz des Kleingartenvereins',features:['Doppel-Federtier als Fisch','Große Sandfläche'],geo:[51.87215,8.50968],page:'loensweg'},
 {id:'moerikestrasse',district:'Verl',name:'Mörikestraße',address:'Mörikestraße, 33415 Verl',features:['Dinosaurier-Federtier','Kletteranlage'],geo:[51.87347,8.51158],page:'moerikestrasse'},
 {id:'papendiek',district:'Verl',name:'Papendiek',address:'Papendiek, 33415 Verl',features:['Nestschaukel','Hangrutsche'],geo:[51.877,8.51907],page:'papendiek'},
 {id:'weberstrasse',district:'Verl',name:'Weberstraße',address:'Weberstraße, 33415 Verl',features:['Auto-Federtier','Kletteranlage mit Rutsche'],geo:[51.87288,8.50304],page:'weberstrasse'},
 {id:'wilhelm-busch-strasse',district:'Verl',name:'Wilhelm-Busch-Straße',address:'Wilhelm-Busch-Straße, 33415 Verl',note:'Nur zu Fuß oder mit dem Fahrrad erreichbar',features:['Laufkarussell','Klettern und Hangeln'],geo:[51.874074,8.515037],page:'wilhelm-busch-strasse'},
 {id:'elsternweg',district:'Verl',name:'Elsternweg',address:'Elsternweg, 33415 Verl',features:['Kleinkindschaukel','Karussell'],geo:[51.87616,8.49833],page:'elsternweg'},
 {id:'hermannsweg',district:'Verl',name:'Hermannsweg',address:'Hermannsweg, 33415 Verl',features:['Kleinkindschaukel','Kleinkindrutsche'],geo:[51.87657,8.49301],page:'hermannsweg'},
 {id:'hoelscherweg',district:'Verl',name:'Hölscherweg',address:'Hölscherweg, 33415 Verl',note:'Vier Zugänge',features:['Zwei Rutschen','Stehwippe'],geo:[51.87396,8.49863],page:'hoelscherweg'},
 {id:'katherine-allfrey-strasse',district:'Verl',name:'Katherine-Allfrey-Straße',address:'Katherine-Allfrey-Straße, 33415 Verl',features:['Kleinkindschaukel','Schwebebalken'],geo:[51.87291,8.4975],page:'katherine-allfrey-strasse'},
 {id:'roggenkamp',district:'Verl',name:'Roggenkamp',address:'Roggenkamp, 33415 Verl',features:['Kleinkindschaukel','Schwebebalken'],geo:[51.87146,8.49676],page:'roggenkamp'},
 {id:'varusweg',district:'Verl',name:'Varusweg',address:'Varusweg, 33415 Verl',features:['Große Kletteranlage mit Rutsche','Kleinkindschaukel'],geo:[51.87468,8.49488],page:'varusweg'},
 {id:'westfalenweg',district:'Verl',name:'Westfalenweg',address:'Westfalenweg, 33415 Verl',features:['Stehkarussell','Sandbagger'],geo:[51.87914,8.50172],page:'westfalenweg'},
 {id:'amselweg',district:'Verl',name:'Amselweg',address:'Amselweg, 33415 Verl',features:['Kleinkindschaukel','Elefanten-Federtier'],geo:[51.88314,8.49527],page:'amselweg'},
 {id:'finkenweg',district:'Verl',name:'Finkenweg',address:'Finkenweg, 33415 Verl',features:['Doppelschaukel','Enten-Federtier'],geo:[51.8826,8.49149],page:'finkenweg'},
 {id:'kranichweg',district:'Verl',name:'Kranichweg',address:'Kranichweg, 33415 Verl',note:'Nur zu Fuß oder mit dem Fahrrad erreichbar',features:['Tischtennisplatte','Schwebebalken'],geo:[51.88531,8.49514],page:'kranichweg'},
 {id:'pirolweg',district:'Verl',name:'Pirolweg',address:'Pirolweg, 33415 Verl',note:'Zugänge vom Fuß- und Radweg',features:['Karussell','Reckstangen'],geo:[51.88218,8.49639],page:'pirolweg'},
 {id:'rebhuhnweg',district:'Verl',name:'Rebhuhnweg',address:'Rebhuhnweg, 33415 Verl',note:'Am Radweg, letzte Meter zu Fuß',features:['Seilbahn','Abgetrennter Kleinkindbereich'],geo:[51.88111,8.48889],page:'rebhuhnweg'},
 {id:'zum-meierhof',district:'Verl',name:'Zum Meierhof',address:'Zum Meierhof, 33415 Verl',note:'Direkt neben dem Freibad',features:['Integratives Karussell','Seilbahn'],geo:[51.88951,8.50087],page:'zum-meierhof'},
 {id:'hagenbrock',district:'Verl',name:'Hagenbrock',address:'Ewersweg 2, 33415 Verl',note:'Auf dem Gelände der Baseballanlage',features:['Kleinkindschaukel','Nestschaukel'],geo:[51.868845,8.488521],page:'hagenbrock-baseballanlage'},
 {id:'jostweg',district:'Verl',name:'Jostweg',address:'Jostweg, 33415 Verl',features:['Kleinkindschaukel','Stehwippe'],geo:[51.87204,8.47118],page:'jostweg'},
 {id:'schlangenweg',district:'Verl',name:'Schlangenweg',address:'Schlangenweg, 33415 Verl',features:['Einpunktschaukel','Spielhäuschen'],geo:[51.87119,8.47729],page:'schlangenweg'},
 {id:'sielhorstweg',district:'Verl',name:'Sielhorstweg',address:'Sielhorstweg, 33415 Verl',features:['Spielhäuschen','Stehkarussell'],geo:[51.87264,8.47143],page:'sielhorstweg'},
 {id:'gleiwitzer-strasse',district:'Sürenheide',name:'Gleiwitzer Straße',address:'Gleiwitzer Straße, 33415 Verl',note:'Nur über Fußwege erreichbar',features:['Spielgerät „Navigator“','Schwebebalken'],geo:[51.89,8.46017],page:'gleiwitzer-strasse'},
 {id:'grillenstrasse-gross',district:'Sürenheide',name:'Grillenstraße',label:'Großer Platz',address:'Grillenstraße, 33415 Verl',note:'Am Ende der Sackgasse, beim Bolzplatz',features:['Seilbahn','Kletterwand'],geo:[51.88907,8.4847],page:'grillenstrasse-gross'},
 {id:'grillenstrasse-klein',district:'Sürenheide',name:'Grillenstraße',label:'Kleiner Platz',address:'Grillenstraße, 33415 Verl',features:['Karussell','Federtiere'],geo:[51.8895204,8.4827257],page:'grillenstrasse-klein'},
 {id:'masurenstrasse',district:'Sürenheide',name:'Masurenstraße',address:'Masurenstraße, 33415 Verl',features:['Kleinkindschaukel','Feuerwehr-Federgerät'],geo:[51.89198,8.46778],page:'masurenstrasse'},
 {id:'posener-strasse',district:'Sürenheide',name:'Posener Straße',address:'Posener Straße, 33415 Verl',features:['Drehkarussell','Bänke für Jugendliche'],geo:[51.89207,8.46666],page:'posener-strasse'},
 {id:'trakehner-strasse',district:'Sürenheide',name:'Trakehner Straße',address:'Trakehner Straße, 33415 Verl',features:['Rollstuhlgeeignetes Karussell','Ebenerdiges, rollstuhlgeeignetes Trampolin'],geo:[51.89356,8.46302],page:'trakehner-strasse'},
 {id:'dahlienweg',district:'Bornholte',name:'Dahlienweg',address:'Dahlienweg, 33415 Verl',features:['Kleinkindschaukel','Holzliegen'],geo:[51.87718,8.53461],page:'dahlienweg'},
 {id:'lupinenweg',district:'Bornholte',name:'Lupinenweg',address:'Lupinenweg, 33415 Verl',features:['Nestschaukel','Großer Sandbereich'],geo:[51.87678,8.53823],page:'lupinenweg'},
 {id:'koeldingsweg',district:'Kaunitz',name:'Köldingsweg',address:'Köldingsweg, 33415 Verl',note:'Nur zu Fuß erreichbar',features:['Eltern-Kind-Schaukel','Drehbarer Tisch'],geo:[51.85302,8.56278],page:'koeldingsweg'},
 {id:'peitzweg',district:'Kaunitz',name:'Peitzweg',address:'Peitzweg, 33415 Verl',note:'Letzte Meter zu Fuß',features:['Inklusionswippe','Eltern-Kind-Schaukel'],geo:[51.85788,8.57045],page:'peitzweg'},
 {id:'sophienweg',district:'Kaunitz',name:'Sophienweg',address:'Sophienweg, 33415 Verl',features:['Seilbahn','Klettertürme mit Sprungelement'],geo:[51.859474,8.574191],page:'sophienweg'},
 {id:'zum-furlbach',district:'Kaunitz',name:'Zum Furlbach',address:'Zum Furlbach, 33415 Verl',note:'Neben der Kita „Kleine Strolche“',features:['Slackline','Kleinkindschaukel'],geo:[51.85396,8.5666],page:'zum-furlbach'},
 {id:'kieselweg',district:'Sende',name:'Kieselweg',address:'Kieselweg, 33415 Verl',note:'Beim Dorfgemeinschaftshaus',features:['Kleinkindschaukel','Kleinkindrutsche'],geo:[51.90426,8.55637],page:'kieselweg'},
 {id:'lessingstrasse',district:'Verl',name:'Lessingstraße',address:'Lessingstraße',note:'Eingezäunt, ein Zugang',features:['Karussell','Sandbagger'],reportPages:'18'},
 {id:'buermsche-wiese',district:'Verl',name:'Bürmsche Wiese',address:'Bürmsche Wiese',note:'Neben dem Rathaus',features:['Trampolin','Hängematte'],reportPages:'48–49'},
 {id:'spielpunkt-marktplatz',district:'Verl',name:'Spielpunkt Marktplatz',address:'Marktplatz',note:'Vor der alten Post',features:['Drehwirbel','Mauer zum Balancieren'],reportPages:'22–23'},
];
export const playgroundTitle=x=>(x.id==='spielpunkt-marktplatz'?x.name:'Spielplatz '+x.name)+(x.label?' ('+x.label+')':'');
export const playgroundPage=x=>x.page?'https://www.verl.de/wohnen-leben/angebote-fuer-kinder/spielplaetze/spielplatz-'+x.page+'.html':'';
// Normaler Link ohne Schlüssel und ohne eingebettete Karte. Ohne Kartenmarke der Stadt gibt es keine Route.
export const routeLink=x=>x.geo?'https://www.google.com/maps/dir/?api=1&destination='+x.geo.join('%2C'):'';
export const playgroundsIn=district=>PLAYGROUNDS.filter(x=>x.district===district).sort((a,b)=>a.name.localeCompare(b.name,'de'));
