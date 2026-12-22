// Häufige Anliegen: nur eigene kurze Namen und je ein Link zur Seite der Stadt. Keine kopierten Texte.
// Alle Eintragsnummern am angegebenen Tag im Serviceportal geöffnet und mit dem Seitentitel verglichen.
export const RATHAUS_CHECKED='2026-12-22';
export const RATHAUS_ALL='https://www.verl.de/serviceportal?ansicht=alle-dienstleistungen';
export const rathausURL=id=>'https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag='+id;
export const RATHAUS=[
 ['Ausweis & Anmelden',[['Personalausweis',61],['Reisepass',44],['Meldebescheinigung',39],['Wohnsitz anmelden oder ummelden',45],['Führungszeugnis',155]]],
 ['Auto & Führerschein',[['Führerschein',99],['Auto zulassen oder ummelden',167],['Wunschkennzeichen',166],['Abgeschlepptes Auto',87],['Parkausweis bei Schwerbehinderung',194]]],
 ['Kinder & Familie',[['Geburt anzeigen',49],['Elterngeld & Elternzeit',161],['Unterhaltsvorschuss',79],['Frühe Hilfen',20],['Beiträge für OGS und Betreuung',210]]],
 ['Heiraten & Urkunden',[['Heiraten',132],['Urkunden',130],['Unterschrift beglaubigen',150],['Zeugnis beglaubigen',151],['Sterbefall',92]]],
 ['Straße & Umwelt',[['Straßenschaden',85],['Straßenbeleuchtung',86],['Wilder Müll',24],['Sperrmüll',72],['Osterfeuer',84],['Fundbüro',182]]],
 ['Geld & Soziales',[['Grundsteuer',122],['Grundsicherung im Alter und bei Erwerbsminderung',81],['Schwerbehindertenausweis',89],['Wohnberechtigungsschein',8],['Rentenfragen',163]]],
];
// Gut erhaltene Dinge abgeben oder abholen lassen (steht unter „Finden & Teilen“).
export const SECONDHAND_URL=rathausURL(169);
