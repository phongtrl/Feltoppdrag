'use strict';

// ================= Konfigurasjon =================
const NVDB_URL = 'https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/veglenkesekvenser/segmentert';
const NVDB_OBJ_URL = 'https://nvdbapiles.atlas.vegvesen.no/vegobjekter/api/v4/vegobjekter';
const X_CLIENT = 'geokjemisk-kartlegging-feltplanlegger';
const PAGE_SIZE = 1000;
const MAX_AREA_KM2 = 2000;
const STORE_KEY = 'geokjemi-feltplan-v1';

// ================= Versjon og endringslogg =================
const APP_VERSION = '2.1.1';
const CHANGELOG = [
  { v: '2.1.1', date: '22. des. 2026', items: ['Morenesøket finner også mindre felt med sammenhengende dekke'] },
  { v: '2.1', date: '22. des. 2026', items: ['Morenesøket leser hele NGU-kartet rundt punktet: nøyaktig, raskere, og minst 50 m fra veg', 'Flytt alle punkter som ikke ligger på morene, samlet fra dagsplanen', 'Angre når du flytter eller sletter et punkt', 'Prøveskjemaet lagrer utkast underveis, viser bildene og bruker det beste GPS-treffet', 'Feltkortet viser når du er tilbake på basecamp, regnet fra nå', 'Tryggere uten nett: appen fryser ikke lenger når løsmassesjekken mangler dekning', 'Tydelig varsel når bomdata mangler, og ruten unngår bommer der grunneier har sagt nei'] },
  { v: '2.0.4', date: '15. des. 2026', items: ['«Finn morene i nærheten» søker ut til 1 km i 24 retninger, gir opptil tre forslag og viser dem som grønne prikker i kartet'] },
  { v: '2.0.3', date: '15. des. 2026', items: ['«Oppdater nå» henter også feltfunksjonene på nytt'] },
  { v: '2.0.2', date: '15. des. 2026', items: ['Rettet feil som stoppet alle nye feltfunksjoner fra 2.0, blant annet morenesjekken', 'Sikrere lesing av løsmassetype fra NGU'] },
  { v: '2.0.1', date: '15. des. 2026', items: ['Ryddigere oppdateringskort: full bredde på teksten, knappene nederst og «Les mer» for detaljer'] },
  { v: '2.0', date: '15. des. 2026', items: ['Registrer prøver i felt: ID, horisont, dybde, materiale, notat, bilde og GPS', 'Eksport av prøver (CSV, GeoJSON) og bilder (ZIP)', 'Sjekk av prøvested: løsmassetype fra NGU, finn morene i nærheten, avstand til veg', 'Klargjør hele turen for bruk uten nett', 'Grunneierlogg for bommer, med eiendom og eksport', 'Gangtid med stigning, dagslys og varsel om mørke', 'GPX og utskrift av dagsplanen', 'Live fremdrift og varsel når du er fremme', 'Værvarsel for dagens område', 'Del prosjektet med andre feltlag'] },
  { v: '1.90', date: '15. des. 2026', items: ['Utvidet «Hva er nytt»: mer om nyeste versjon og kort om viktige oppdateringer før', 'Nyeste versjon er uthevet i versjonshistorikken'] },
  { v: '1.89', date: '14. des. 2026', items: ['Kartlag-listen lukkes ved å sveipe mot høyre, som tegnforklaringen'] },
  { v: '1.88', date: '14. des. 2026', items: ['Fanelinjen har fått ikoner og små tellere: prøver i dag, framdrift, og prikk ved ny versjon'] },
  { v: '1.87', date: '14. des. 2026', items: ['Dager med én prøve zoomes også inn – kartet zoomer til prøvene, ikke basecamp'] },
  { v: '1.86', date: '14. des. 2026', items: ['Kartet zoomer til dagens prøver når du bytter dag'] },
  { v: '1.85', date: '13. des. 2026', items: ['Hver dag har sin egen basecamp – en ny dag starter med basecampen fra dagen før'] },
  { v: '1.84', date: '13. des. 2026', items: ['Bytte av dag starter ikke lenger oppdraget automatisk – «Fortsett oppdraget» venter på deg'] },
  { v: '1.83', date: '13. des. 2026', items: ['Tydelig «Fortsett oppdraget»-knapp nederst på kartet når et lagret oppdrag ikke er lastet inn'] },
  { v: '1.82', date: '12. des. 2026', items: ['Ved oppstart spør appen om pågående oppdrag skal lastes inn igjen eller ikke'] },
  { v: '1.81', date: '12. des. 2026', items: ['Detaljerte bygninger vises fra lenger ute (ca. 300 m-målestokk)'] },
  { v: '1.80', date: '12. des. 2026', items: ['Når oppdraget er startet vises bare bommer på eller nær ruten (innen ca. 250 m)'] },
  { v: '1.79', date: '12. des. 2026', items: ['Nye, ryddige bomsymboler: små runde skilt med farge etter status (låst, ulåst, stengt for bil, nøkkel)', 'Bommer utenfor ruten blir mindre og roligere når en plan er laget'] },
  { v: '1.78', date: '12. des. 2026', items: ['Jevnere overgang til fanen: rammen og teksten følger kortets form hele veien'] },
  { v: '1.77', date: '12. des. 2026', items: ['Kortet får fanens form når det minimeres: runde ender, ramme og «A · P8» tones inn'] },
  { v: '1.76', date: '12. des. 2026', items: ['Rask og lett «sug inn»: kortet flates ut og formes om til fanen – ingen tunge kopier eller bilder'] },
  { v: '1.75', date: '12. des. 2026', items: ['Helt glatt «sug inn»-effekt: kortet tegnes rad for rad og bøyes jevnt inn i fanen'] },
  { v: '1.74', date: '12. des. 2026', items: ['Feltkortet forvrenges og suges rett inn i fanen «A · P8» – nederste del først, som en trakt'] },
  { v: '1.73', date: '12. des. 2026', items: ['Feltkortet suges inn i fanen som i et svart hull – helt tett, uten å tones ut', 'Effekten følger fingeren: dra kortet ned, eller dra fanen opp for å trekke det ut igjen'] },
  { v: '1.72', date: '12. des. 2026', items: ['Feltkortet «suges inn» i den lille fanen når det sveipes ned, og vokser ut igjen når fanen trykkes'] },
  { v: '1.71', date: '12. des. 2026', items: ['Tegnforklaringen på mobil får plass helt ned til panelet', 'Ingen hvit stripe under fanene når panelet er nede'] },
  { v: '1.70', date: '12. des. 2026', items: ['Oppdateringskortet viser hva som er nytt i den nye versjonen'] },
  { v: '1.69', date: '12. des. 2026', items: ['«Oppdater nå» henter nå den nye versjonen med en gang (gikk ofte via nettleserens mellomlager før)'] },
  { v: '1.68', date: '12. des. 2026', items: ['Tegnforklaringen lukkes ved å sveipe mot høyre (eller trykke på knappen)', 'Sveip ned for å gjemme kortet med neste prøve – en liten fane henter det fram igjen'] },
  { v: '1.67', date: '12. des. 2026', items: ['Tegnforklaringen på mobil dekker ikke lenger etappekort og etappevelger, og har egen lukkeknapp', 'Tydelig «Skjul ▴ / Vis ▾» på tegnforklaringen'] },
  { v: '1.66', date: '12. des. 2026', items: ['5 × 5 km-rutenettet er tydeligere, ligger øverst og har ikke lenger tekst i rutene'] },
  { v: '1.65', date: '11. des. 2026', items: ['Animert oppstartsskjerm: kartet brettes ut, ruten tegnes og nålen faller på plass'] },
  { v: '1.64', date: '11. des. 2026', items: ['Eiendom (gnr/bnr og kommune) i bom- og punktvinduet, med lenke til Se eiendom'] },
  { v: '1.63', date: '11. des. 2026', items: ['PC: tegnforklaringen i to spalter, lav nok til at kartknappene er fri', 'PC: smalere og mer kompakt sidepanel', 'Gjenoppretter stiler for varselmerker, punktvindu og oppdateringskort som falt ut i 1.62'] },
  { v: '1.62', date: '11. des. 2026', items: ['Glassdråpen i fanelinjen er byttet ut med en elastisk oransje strek'] },
  { v: '1.61', date: '11. des. 2026', items: ['Ny overgang mellom fanene: «glid med dybde» – ny side glir inn over, den gamle trekker seg tilbake'] },
  { v: '1.60', date: '10. des. 2026', items: ['«Se etter oppdatering» under Verktøy → App og offline'] },
  { v: '1.59', date: '10. des. 2026', items: ['Punktvinduet holder alt innhold innenfor rammen på mobil'] },
  { v: '1.58', date: '10. des. 2026', items: ['Beskjeden om ny versjon ligger øverst til venstre i kartet (PC) og rett over panelet (mobil)'] },
  { v: '1.57', date: '10. des. 2026', items: ['Nytt, tydeligere sykkelsymbol'] },
  { v: '1.56', date: '10. des. 2026', items: ['Beskjed når en ny versjon er klar – oppdater nå eller ved neste oppstart'] },
  { v: '1.55', date: '10. des. 2026', items: ['Punktnavnet vises ved siden av nålen i stedet for over'] },
  { v: '1.54', date: '10. des. 2026', items: ['Alle punkter har de samme navigasjonsvalgene'] },
  { v: '1.53', date: '10. des. 2026', items: ['Steg 2 i navigasjonen starter fra parkeringen ved punktet, ikke fra der du står'] },
  { v: '1.52', date: '10. des. 2026', items: ['Tydeligere navigasjonssteg: «Kjør til parkering», «Gå … fra parkering»'] },
  { v: '1.51', date: '10. des. 2026', items: ['Knappen heter alltid «Apple Maps»'] },
  { v: '1.50', date: '10. des. 2026', items: ['Naviger med sykkel, eller bil + sykkel i to steg', 'Flytt et punkt eller skriv inn posisjonen direkte i punktvinduet'] },
  { v: '1.49', date: '10. des. 2026', items: ['Tegnforklaringen kan felles sammen, og valget huskes'] },
  { v: '1.48', date: '10. des. 2026', items: ['Fanene står fast øverst – bare innholdet i sidene ruller'] },
  { v: '1.47', date: '10. des. 2026', items: ['Ruten tegnes uten pigger når man zoomer ut', 'Varseltrekantene har en rolig faresone-puls og et lite rykk innimellom'] },
  { v: '1.46', date: '10. des. 2026', items: ['Varsler vises bare som et lite merke på ruten – selve ruten er ren'] },
  { v: '1.45', date: '10. des. 2026', items: ['Varselkanten har rette ender – ingen utstikkere'] },
  { v: '1.44', date: '10. des. 2026', items: ['Stripet varselkant ligger utenfor det svarte omrisset, så ruten ser ut som før'] },
  { v: '1.43', date: '10. des. 2026', items: ['Varselmerker på ruten for bommer og mulige stengte veger', 'Berørt del av ruten får stripet kant', 'Samlet «ting å sjekke før avreise» i dagsplanen', 'Vinterstengte, værutsatte og periodevis stengte veger fra NVDB'] },
  { v: '1.42', date: '10. des. 2026', items: ['Fanemarkøren er en glassdråpe som flyter mellom fanene og forstørrer teksten den ligger over'] },
  { v: '1.41', date: '10. des. 2026', items: ['Bygninger fra Kartverket oppå løsmassekartet', 'Fanene glir side om side når man bytter, og streken under fanene følger fingeren'] },
  { v: '1.40', date: '10. des. 2026', items: ['Sveip sidelengs i panelet for å bytte mellom Oppdrag, Dagsplan og Verktøy'] },
  { v: '1.39', date: '9. des. 2026', items: ['Arbeidstimer velges på et hjul', 'Panelet nede viser bare fanene'] },
  { v: '1.38', date: '9. des. 2026', items: ['Timer-feltet og «Fordel på dager» står på linje'] },
  { v: '1.37', date: '9. des. 2026', items: ['Toppen på iPhone håndteres som i Arealplan: statusfeltet får appens farge, uten uskarphet'] },
  { v: '1.36', date: '9. des. 2026', items: ['Feltkortet glir og tones ut i takt med panelet når det dras opp'] },
  { v: '1.35', date: '9. des. 2026', items: ['Fjerner uskarphet øverst i Safari på iPhone'] },
  { v: '1.34', date: '9. des. 2026', items: ['Feltkortet skjules når panelet er dratt opp, og er mer kompakt', 'Toppfeltet i Safari får samme farge som toppstripen'] },
  { v: '1.33', date: '9. des. 2026', items: ['Ryddigere skjema på iPhone og Android: like høye felt på linje, ingen overlapp', 'Toppstripen tones ikke lenger ut i Safari, og ingen tomt felt nederst'] },
  { v: '1.32', date: '9. des. 2026', items: ['Geologen bøyer knærne og tar kraft med beina når han hakker'] },
  { v: '1.31', date: '9. des. 2026', items: ['Lite symbol og tekst som viser at kortene kan sveipes'] },
  { v: '1.30', date: '9. des. 2026', items: ['Versjonsnummer under lastestolpen'] },
  { v: '1.29', date: '9. des. 2026', items: ['Sveip på feltkortet for å bla mellom etappene'] },
  { v: '1.28', date: '9. des. 2026', items: ['Geologen står oppå lastestolpen og graver der fyllingen slutter'] },
  { v: '1.27', date: '9. des. 2026', items: ['Navigasjonsknappene kjennes igjen som Google Maps og Apple Maps'] },
  { v: '1.26', date: '9. des. 2026', items: ['Lukkekrysset i punktvinduet har fått egen plass', '«Uten nett» vises ved navnet i toppstripen', 'Tydeligere knapper for Google Maps og Apple Maps'] },
  { v: '1.25', date: '9. des. 2026', items: ['Fremdriften i toppstripen vises helt på mobil'] },
  { v: '1.24', date: '9. des. 2026', items: ['Mindre punktvindu med symboler og kort tekst', 'Punktvinduet holdes unna kort, piler og knapper'] },
  { v: '1.23', date: '9. des. 2026', items: ['Rettet: etappen ble fortsatt delvis skjult bak kortet og pilene på mobil', 'Start- og slutt-lapper står under punktet og dekker ikke nåla', 'Bokstavmerker i samme stil som kartnålene'] },
  { v: '1.22', date: '9. des. 2026', items: ['Ruten legges alltid i den delen av kartet som ikke er dekket av kort, knapper og panel', 'Mer kompakt etappekort på mobil'] },
  { v: '1.21', date: '9. des. 2026', items: ['Prøver NVDB på nytt automatisk ved midlertidige feil', 'Bruker lagrede data hvis NVDB har serverfeil'] },
  { v: '1.20', date: '9. des. 2026', items: ['«Neste stopp» vises over neste prøve'] },
  { v: '1.19', date: '9. des. 2026', items: ['Pulsen under neste prøve står stille mens nåla hopper'] },
  { v: '1.18', date: '9. des. 2026', items: ['Prøvene vises som kartnåler i samme stil som logoen', 'Neste prøve hopper og pulserer på bakken'] },
  { v: '1.17', date: '9. des. 2026', items: ['Ny logo: brettet kart med rute og kartnål'] },
  { v: '1.16', date: '9. des. 2026', items: ['Mye raskere beregning av gangvei fra vegen til prøvene', 'Gangveier huskes, så dagsplaner hentes raskt på nytt'] },
  { v: '1.15', date: '9. des. 2026', items: ['Geologen har fått rød jakke'] },
  { v: '1.14', date: '9. des. 2026', items: ['En geolog graver seg bortover lastestolpen'] },
  { v: '1.13', date: '9. des. 2026', items: ['Lasteindikator med prosent når dagsplan, vegnett og bommer hentes'] },
  { v: '1.12', date: '9. des. 2026', items: ['Naviger til et punkt med Google Maps eller Apple Maps, med bil eller til fots'] },
  { v: '1.11', date: '9. des. 2026', items: ['Ryddet tegnforklaring: vegtyper og løsmassetyper i kompakte lister'] },
  { v: '1.10', date: '9. des. 2026', items: ['Lys modus er standard, med animert bytte til mørk modus', 'Trykk på logoen eller navnet for å oppdatere appen', 'Versjonshistorikk'] },
  { v: '1.9', date: '9. des. 2026', items: ['Kartet flyr jevnt til nytt mål, også over lange avstander', 'Piler for å bla gjennom etappene og følge reiseruten', 'Varsel om bom langs etappen – grunneier må muligens varsles'] },
  { v: '1.8', date: '8. des. 2026', items: ['Feltmodus på mobil med kort for neste prøve, «Kjør hit», «Gå hit» og «Tatt»', 'Kan installeres som app', 'Offline-modus og nedlasting av dagens område'] },
  { v: '1.7', date: '8. des. 2026', items: ['Gangadkomst følger stier fra NVDB, OpenStreetMap og Kartverkets Turrutebasen', 'Parkering (P) og gangtid til hver prøve', 'Ryddet tegnforklaring'] },
  { v: '1.6', date: '8. des. 2026', items: ['Ruten oppdateres automatisk når et punkt fjernes fra et startet oppdrag', 'Moderne kartknapper og lagliste ved siden av knappene', 'Import av punktlag fra shapefil'] },
  { v: '1.5', date: '8. des. 2026', items: ['Dagsplaner huskes og hentes automatisk', '«Fortsett oppdraget» når prøver allerede er tatt', 'Neste prøve er animert som et oppdragsmål', 'Prøvene vokser ved hover'] },
  { v: '1.4', date: '7. des. 2026', items: ['Oppdragstype «Geokjemisk kartlegging»', 'NGUs løsmassekart og 5 × 5 km rutenett', 'Satellittbilde som bakgrunnskart'] },
  { v: '1.3', date: '7. des. 2026', items: ['Mobiltilpasning med panel som kan dras opp og ned', 'Min posisjon', 'Tegnforklaring for rekkevidde', 'Sveipbart etappekort'] },
  { v: '1.2', date: '7. des. 2026', items: ['Punkter låses når oppdraget er startet', 'Valgt etappe med omriss og start/slutt', 'Tydeligere retningspiler'] },
  { v: '1.1', date: '7. des. 2026', items: ['Bommer ryddes etter zoomnivå', 'Tur og retur tegnes side om side', 'Merkelapp på bommer som påvirker ruten'] },
  { v: '1.0', date: '7. des. 2026', items: ['Første versjon: prøvepunkter, basecamp og dagsplan med vegnett fra NVDB'] },
];

// Mer om nyeste versjon (vises i «Hva er nytt» og øverst i versjonshistorikken). Én linje per punkt.
const RELEASE_DETAILS = {
  '2.1': [
    'Uten dekning kunne løsmassesjekken gå i ring og fryse appen når et punkt ble åpnet. Nå prøver den én gang, og du kan trykke «Prøv igjen».',
    'Redigerte du en prøve i etterkant, ble posisjonen byttet ut med der du satt. Nå beholdes posisjonen fra felt, og GPS langt unna punktet brukes bare hvis du velger det selv.',
    'Svakt GPS-signal slår ikke lenger av posisjonen, og knappene på feltkortet svarer selv om posisjonen oppdateres samtidig.',
    '«Klargjør hele turen» kontrollerer at kartflisene faktisk er lagret, prøver på nytt og sier fra hvis noe mangler.',
    'Import av prosjekt spør om du vil slå sammen, erstatte eller avbryte.',
  ],
  '2.0': [
    'Når du trykker «Tatt» åpnes et skjema for prøven: prøve-ID, horisont, dybde, materiale, notat og bilde. GPS-posisjon og nøyaktighet lagres automatisk.',
    'Under Verktøy → Felt eksporterer du prøvene som CSV eller GeoJSON (med UTM33-koordinater), og bildene som én ZIP-fil.',
    'Punktvinduet viser løsmassetypen fra NGU. Ligger punktet ikke på morene, kan appen lete etter morene i nærheten og flytte punktet dit. Punkter nærmere enn 50 m fra veg får varsel.',
    '«Klargjør hele turen» laster ned kart, vegnett, bommer, gangveier, løsmasse og vær for alle dagene på én gang.',
    'Gangtiden tar nå hensyn til stigning fra Kartverkets terrengmodell, og dagsplanen varsler hvis du kommer hjem etter mørkets frembrudd.',
  ],
  '1.90': [
    'Når en ny versjon er klar, forteller oppdateringskortet nå mer om hva som er nytt – og nevner kort de viktigste endringene siden sist.',
    'Versjonshistorikken (trykk på versjonsnummeret eller Verktøy → App og offline) viser nyeste versjon øverst i et eget, uthevet kort.',
    'Under følger «Viktige oppdateringer» – en kort oversikt over de største nyhetene – og til slutt hele historikken, som kan foldes ut.',
  ],
};
// Viktige milepæler: kort tekst i «Viktige oppdateringer»
const MAJOR_RELEASES = {
  '2.1': 'Nytt morenesøk, angre, tryggere prøveskjema og bedre drift uten nett',
  '2.0': 'Prøveregistrering, stedssjekk, offline for hele turen, grunneierlogg, vær og deling',
  '1.88': 'Fanelinjen med ikoner og tellere',
  '1.85': 'Egen basecamp for hver dag',
  '1.82': 'Velg selv om oppdraget lastes ved oppstart',
  '1.79': 'Nye bomsymboler, og bare relevante bommer under oppdrag',
  '1.76': 'Feltkortet kan sveipes ned til en liten fane',
  '1.64': 'Eiendom (gnr/bnr) i bom- og punktvinduet',
  '1.56': 'Beskjed og «Hva er nytt» ved ny versjon',
  '1.50': 'Navigasjon med sykkel og bil + sykkel/gange i to steg',
  '1.43': 'Varsler for bommer og stengte veger langs ruten',
  '1.40': 'Sveip mellom Oppdrag, Dagsplan og Verktøy',
  '1.16': 'Mye raskere gangvei fra veg til prøve',
  '1.8': 'Feltmodus på mobil, installer som app og bruk uten nett',
  '1.5': 'Dagsplaner huskes',
  '1.0': 'Første versjon',
};
const OFFROAD_KMH = 3; // gangfart i terreng mellom veg og prøvepunkt
const ROAD_WALK_KMH = 4.5; // gangfart på veg, f.eks. forbi en låst bom

for (const z of [32, 33, 35]) {
  proj4.defs(`EPSG:258${z}`, `+proj=utm +zone=${z} +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`);
}

// Antatte hastigheter (km/t) per vegkategori – fartsgrenser hentes ikke fra NVDB.
const CAR_SPEED = { E: 80, R: 70, F: 60, K: 40, P: 30, S: 25 };
const CAR_TYPES = ['enkelBilveg', 'kanalisertVeg', 'rampe', 'rundkjøring', 'gatetun', 'bilferje'];
const FERRY_TYPES = new Set(['bilferje', 'passasjerferje']);
const GS_TYPES = new Set(['gangOgSykkelveg', 'sykkelveg', 'gangveg', 'fortau', 'gangfelt', 'gågate', 'trapp']);
const carSpeed = s => (FERRY_TYPES.has(s.typeVeg) ? 15 : (CAR_SPEED[s.kat] ?? 30));
const CAR_SET = new Set(CAR_TYPES);
const CAR_TERRAIN_SET = new Set([...CAR_TYPES, 'traktorveg']);
// Kanalisert E-veg og ramper behandles som motorveg (forbudt for gående/syklende).
const isMotorway = s => s.typeVeg === 'rampe' || (s.typeVeg === 'kanalisertVeg' && s.kat === 'E');

const PROFILES = {
  bil: { label: 'Bil', verb: 'Kjør', noun: 'Kjøring', allow: s => CAR_SET.has(s.typeVeg), oneway: true, speed: carSpeed },
  terreng: {
    label: 'Bil + traktorveg', verb: 'Kjør', noun: 'Kjøring', allow: s => CAR_TERRAIN_SET.has(s.typeVeg), oneway: true,
    speed: s => (s.typeVeg === 'traktorveg' ? 15 : carSpeed(s)),
  },
  sykkel: {
    label: 'Sykkel', verb: 'Sykle', noun: 'Sykling', allow: s => !isMotorway(s) && s.typeVeg !== 'trapp', oneway: true,
    speed: s => (FERRY_TYPES.has(s.typeVeg) ? 15 : (s.typeVeg === 'sti' || s.typeVeg === 'traktorveg' ? 10 : 18)),
  },
  gange: {
    label: 'Til fots', verb: 'Gå', noun: 'Gange', allow: s => !isMotorway(s), oneway: false,
    speed: s => (FERRY_TYPES.has(s.typeVeg) ? 15 : 5),
  },
};

const MODES = {
  gange: { label: 'Gå', color: '#2f7d32', maxKmh: 5, weight: 3 },
  sykkel: { label: 'Sykkel', color: '#0b62d6', maxKmh: 20, weight: 5 },
  bil: { label: 'Bil', color: '#d7191c', maxKmh: 80, weight: 8 },
};
const SA_COLORS = ['#006837', '#31a354', '#78c679', '#fdae61', '#d7191c'];

const ROAD_CLASSES = {
  E: { color: '#d7301f', label: 'Europaveg', desc: 'Nasjonal hovedveg med høy standard og mye gjennomgangstrafikk.' },
  R: { color: '#fc8d59', label: 'Riksveg', desc: 'Statlig hovedveg, normalt god standard og asfaltert.' },
  F: { color: '#e6b800', label: 'Fylkesveg', desc: 'Regional veg. Standarden varierer – kan være smal og svingete.' },
  K: { color: '#4575b4', label: 'Kommunal veg', desc: 'Lokalveg eller gate i tettsted og boligområder.' },
  P: {
    color: '#7b3294', label: 'Privat veg', desc: 'Privat eid veg, f.eks. gårdsveg, hyttefeltveg eller industriveg.',
    warn: 'Privat veg – kan ha bom, bompenger eller dårlig vintervedlikehold. Avklar ferdsel med grunneier.',
  },
  S: {
    color: '#1a9850', label: 'Skogsbilveg', desc: 'Veg bygd for skogsdrift, som oftest smal grusveg.',
    warn: 'Skogsbilveg – ofte grus og bom. Bomkort eller kjøretillatelse kan være nødvendig.',
  },
  GS: { color: '#00a3a3', label: 'Gang- og sykkelveg', desc: 'Veg, fortau eller sti for gående og syklende. Ikke for bil.' },
  STI: {
    color: '#8c510a', label: 'Traktorveg / sti', desc: 'Enkel veg eller sti i terreng.',
    warn: 'Traktorveg/sti – krever terrenggående kjøretøy, sykkel eller gange.',
  },
  FERJE: {
    color: '#1f78b4', label: 'Ferje', desc: 'Ferjestrekning.',
    warn: 'Ferje – sjekk rutetider. Ventetid er ikke med i tidsestimatet.',
  },
  X: { color: '#8a8a8a', label: 'Annen veg', desc: 'Veg uten vegkategori i NVDB.' },
};
const TYPE_NOTE = {
  kanalisertVeg: 'midtdelt veg', rampe: 'rampe', rundkjøring: 'rundkjøring', gatetun: 'gatetun – gangfart',
  fortau: 'fortau', trapp: 'trapp', gågate: 'gågate',
};

// Vegsperringer (NVDB 607). Gjelder bare motorkjøretøy – gående/syklende kan passere.
const BARRIER_TYPE = 607;
const BARRIER_CAT = {
  locked: { label: 'Låst bom', short: 'LÅST BOM', desc: 'Krever nøkkel, bomkort eller avtale med eier.' },
  remote: { label: 'Fjernstyrt bom', short: 'BOM', desc: 'Åpnes med brikke, app eller telefon.' },
  toll: { label: 'Betalingsbom', short: 'BETALING', desc: 'Bompenger må betales (automat/app).' },
  open: { label: 'Ulåst bom', short: 'BOM', desc: 'Kan åpnes. Husk å lukke etter deg.' },
  blocked: { label: 'Fysisk sperring', short: 'STENGT', desc: 'Steinblokk, pullert e.l. – stengt for bil.' },
};
const GATE_SECONDS = 120;           // stopp for å åpne/lukke bom
const AVOID_PENALTY = { time: 3600, len: 50000 }; // låst bom brukes bare om omkjøringen er lengre enn dette
const CAR_PROFILES = new Set(['bil', 'terreng']);

// ================= Tilstand =================
const state = {
  planned: new Set(),    // dager som har en aktiv dagsplan (huskes og lages automatisk på nytt ved oppstart)
  home: null,            // basecamp for aktiv dag: {name, lat, lon}
  homes: {},             // dag-id -> basecamp (hver dag kan ha sin egen)
  points: [],            // {name, lat, lon, attrs, day, done, xp}
  segments: new Map(),   // kortform -> segment
  barriers: new Map(),   // NVDB-id -> bom
  closures: new Map(),   // NVDB-id -> vinterstengt/værutsatt veg eller planlagt vegstengning
  keys: new Set(),       // bom-id-er brukeren har nøkkel/tillatelse til
  graphs: {},
  loaded: [],
  days: [{ id: 1, name: 'Dag 1' }],
  activeDay: 1,
  plans: {},             // dag-id -> plan (ikke lagret)
  plan: null,            // plan for aktiv dag
  analysisPoint: null,
  clickMode: null,       // null | 'home' | 'add' | 'analysis'
  busy: false,
  stats: { xp: 0, samples: 0, explored: false, ach: {} },
  theme: 'light',      // lys modus er standard
};

const $ = id => document.getElementById(id);
const tick = () => new Promise(r => setTimeout(r, 0));
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// Statiske, betrodde SVG-ikoner (ingen brukerdata)
const ICONS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  tree: '<path d="m12 3-6 9h4l-4 6h12l-4-6h4z"/><path d="M12 18v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>',
};
function svgIcon(name, cls = 'ic') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', cls);
  s.innerHTML = ICONS[name] || '';
  return s;
}

const TOAST_ICON = { info: 'check', xp: 'zap', ach: 'trophy', level: 'star', warn: 'info' };
function toast(text, kind = 'info', action = null) {
  const t = el('div', `toast ${kind}`);
  t.append(svgIcon(TOAST_ICON[kind] || 'check'), el('span', null, text));
  if (action) { // f.eks. { label: 'Angre', fn }
    const b = el('button', 'toast-act', action.label);
    b.type = 'button';
    b.onclick = () => { t.remove(); action.fn(); };
    t.append(b);
  }
  $('toasts').append(t);
  const ms = action ? 8000 : 3200;
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 500);
}

function stamp(text, kind = '') {
  const s = $('stamp');
  s.textContent = text;
  s.className = kind;
  void s.offsetWidth; // start animasjonen på nytt
  s.classList.add('show');
}

// ================= Formatering og geometri =================
const nf1 = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1 });
function fmtDist(m) {
  if (m < 995) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${nf1.format(m / 1000)} km`;
}
function fmtDur(s) {
  const min = Math.round(s / 60);
  if (min < 1) return 'under 1 min';
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} t ${m} min` : `${m} min`;
}
function fmtClock(sec) {
  const m = Math.round(sec / 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function parseClock(v) {
  const [h, m] = (v || '08:00').split(':').map(Number);
  return ((h || 0) * 60 + (m || 0)) * 60;
}
function haversine(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}
function bearing(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
const COMPASS = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'];
const compass = b => COMPASS[Math.round(b / 45) % 8];
const letter = i => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));
function padBounds(b, km) {
  const dLat = km / 111.32;
  const dLon = km / (111.32 * Math.cos(b.getCenter().lat * Math.PI / 180));
  return L.latLngBounds([b.getSouth() - dLat, b.getWest() - dLon], [b.getNorth() + dLat, b.getEast() + dLon]);
}
const titleCase = s => String(s || '').toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase());

function setStatus(id, text, isError = false) {
  const e = $(id);
  e.textContent = text;
  e.classList.toggle('error', isError);
}

// Lasteindikator med prosent. Arbeidet deles i trinn (stage) med hver sin del av 0–100 %,
// og prosenten går aldri bakover. Før første prosent er kjent, vises en løpende stripe.
const progress = { a: 0, b: 100, v: 0 };
function stage(a, b, text) {
  progress.a = a; progress.b = b;
  setProgress(a, text);
}
function sub(frac, text) { setProgress(progress.a + (progress.b - progress.a) * Math.max(0, Math.min(1, frac)), text); }
function setProgress(pct, text) {
  if (text) $('busyText').textContent = text;
  progress.v = Math.max(progress.v, Math.min(100, pct));
  $('busyBar').classList.remove('indet');
  $('busyFill').style.width = `${progress.v}%`;
  $('digger').style.left = `max(30px, ${progress.v}%)`;
  $('busyPct').textContent = `${Math.round(progress.v)} %`;
}
async function withBusy(text, fn) {
  if (state.busy) return;
  state.busy = true;
  progress.v = 0; progress.a = 0; progress.b = 100;
  $('busyText').textContent = text;
  $('busyFill').style.width = '0%';
  $('digger').style.left = '30px';
  $('busyPct').textContent = '';
  $('busyBar').classList.add('indet');
  $('busy').hidden = false;
  try {
    await fn();
    if (!$('busyBar').classList.contains('indet')) { setProgress(100); await new Promise(r => setTimeout(r, 180)); }
  } finally {
    state.busy = false;
    $('busy').hidden = true;
  }
}

function download(filename, text, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Bomsymbol: et lite, avrundet firkantskilt med en bom (stolpe + arm). Farge = status. Firkantet, så det ikke
// forveksles med det runde «trolig stengt»-varselet. locked = rød (armen nede), open = gul (armen løftet),
// blocked = mørk med kryss, key = grønn med hake.
const BOM_SIGN = {
  locked: '<path d="M4.6 4.4v7.4M4.6 7h7.2"/>',
  open: '<path d="M4.6 4.4v7.4M4.6 7l6.6-3.4"/>',
  blocked: '<path d="M5.5 5.5l5 5M10.5 5.5l-5 5"/>',
  key: '<path d="M5 8.2l2 2 4-4.2"/>',
};
const bomHtml = (vis, extra = '') => `<b class="bom-ic ${vis} ${extra}"><svg viewBox="0 0 16 16" aria-hidden="true">${BOM_SIGN[vis] || BOM_SIGN.locked}</svg></b>`;
const bomEl = (vis, extra) => { const t = document.createElement('template'); t.innerHTML = bomHtml(vis, extra); return t.content.firstChild; };

// Varselmerker langs ruten: gul trekant = sjekk, rødt skilt = trolig stengt
const WARN_GLYPH = {
  check: '<svg viewBox="0 0 26 26" aria-hidden="true"><path class="wm-body" d="M13 2.5 24.5 23h-23z"/><path class="wm-sign" d="M13 10v6.2M13 19.4v.3"/></svg>',
  stop: '<svg viewBox="0 0 26 26" aria-hidden="true"><circle class="wm-body" cx="13" cy="13" r="11"/><path class="wm-sign" d="M7.5 13h11"/></svg>',
};

// ================= Kart =================
const map = L.map('map', { preferCanvas: true, zoomControl: false }).setView([60.5, 9.5], 6);
// Moderne, enkle kartknapper: tynne linjeikoner på hvite, avrundede flater
const MAP_ICONS = {
  plus: '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  layers: '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
  locate: '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5 3.5 10.6l7 2.9 2.9 7z"/></svg>',
};
L.control.zoom({ position: 'topright', zoomInText: MAP_ICONS.plus, zoomOutText: MAP_ICONS.minus }).addTo(map);
const svgRenderer = L.svg({ padding: 0.3 });
const topo = L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png',
  { maxZoom: 18, attribution: '© <a href="https://www.kartverket.no/">Kartverket</a>' }).addTo(map);
const grey = L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png',
  { maxZoom: 18, attribution: '© <a href="https://www.kartverket.no/">Kartverket</a>' });

// NGU løsmassekart (WMS 3, sammenstilt visning). Ligger rett over bakgrunnskartet, under alt annet.
const LOSMASSE_WMS = 'https://geo.ngu.no/mapserver/LosmasserWMS3';
const LOSMASSE_LAYER = 'Losmasser_temakart_sammenstilt'; // brukes bare til tegnforklaringen
// «Sammenstilt visning» tegner «Zoom inn …»-tekst i kartbildene. I stedet brukes nasjonalt nivå i oversikt
// og kartlagene uten målestokksbegrensning (beste tilgjengelige data) når man er zoomet inn.
const LOSMASSE_DETAIL_ZOOM = 10; // regionalt nivå i fullzoom-laget vises først rundt 1:500 000
const losmasseLayersFor = z => (z >= LOSMASSE_DETAIL_ZOOM ? 'Losmasser_fullzoom' : 'Losmasser_temakart_nasjonal');
map.createPane('losmassePane');
map.getPane('losmassePane').style.zIndex = 250; // over bakgrunn (200), under vektorlag (400)
const losmasser = L.tileLayer.wms(LOSMASSE_WMS, {
  layers: losmasseLayersFor(map.getZoom()), format: 'image/png', transparent: true, version: '1.3.0',
  opacity: 0.6, maxZoom: 18, pane: 'losmassePane',
  attribution: 'Løsmasser © <a href="https://www.ngu.no/">NGU</a> (NLOD)',
});
let losmasseErrors = 0;
losmasser.on('tileerror', () => { if (++losmasseErrors === 3) toast('Løsmassekartet fra NGU svarer ikke akkurat nå', 'warn'); });
losmasser.on('load', () => { losmasseErrors = 0; });
// Liten merkelapp i kartkanten: oversiktsnivå, med hint om å zoome inn
const LosmasseInfo = L.Control.extend({
  options: { position: 'bottomleft' },
  onAdd() { const d = L.DomUtil.create('div', 'losmasse-info'); d.id = 'losmasseInfo'; return d; },
});
new LosmasseInfo().addTo(map);
function syncLosmasseLevel() {
  const z = map.getZoom();
  const want = losmasseLayersFor(z);
  if (losmasser.wmsParams.layers !== want) losmasser.setParams({ layers: want });
  const info = $('losmasseInfo');
  if (!info) return;
  const show = map.hasLayer(losmasser) && z < LOSMASSE_DETAIL_ZOOM;
  info.hidden = !show;
  info.textContent = show ? 'Løsmasser: oversiktsnivå · zoom inn for detaljer' : '';
}
map.on('zoomend', syncLosmasseLevel);
map.on('layeradd layerremove', e => { if (e.layer === losmasser) syncLosmasseLevel(); });

// Bygninger fra Kartverket (åpen WMS) oppå løsmassekartet: FKB-bygninger når man er zoomet inn, N50 lenger ut
map.createPane('buildingPane');
map.getPane('buildingPane').style.zIndex = 260; // rett over løsmasser (250), under vektorlag (400)
// fkb_bygning har ingen målestokkgrense (de vanlige bygningslagene vises først fra 1:12 000), så detaljerte
// bygninger kommer allerede når man er zoomet litt ut. N50/N100-punkter fyller på lenger ute.
const buildings = L.tileLayer.wms('https://wms.geonorge.no/skwms1/wms.topo', {
  layers: 'N100Bygningspunkt,N50Bygningspunkt,fkb_bygning',
  format: 'image/png', transparent: true, version: '1.3.0', maxZoom: 18, minZoom: 12, pane: 'buildingPane',
  attribution: 'Bygninger © <a href="https://www.kartverket.no/">Kartverket</a>',
});

// 5 × 5 km rutenett i EUREF89 UTM33 (EPSG:25833) over Norge, tegnes bare for utsnittet
const gridLayer = L.layerGroup();

// Satellittbilde (Esri World Imagery) med veger og stedsnavn oppå – for å se om vegen faktisk er kjørbar
const satImg = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19, maxNativeZoom: 19,
  attribution: 'Satellittbilde © <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics',
});
const satRef = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19, maxNativeZoom: 19, opacity: 0.7,
});
const sat = L.layerGroup([satImg, satRef]);
const BASES = { topo, grey, sat };

const trailLayer = L.layerGroup(); // stier og turruter som er hentet for gangadkomst
const roadLayer = L.layerGroup();
const saLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const arrowLayer = L.layerGroup().addTo(map);
const highlightLayer = L.layerGroup().addTo(map);
const barrierLayer = L.layerGroup().addTo(map);
const pointLayer = L.layerGroup().addTo(map);
const homeLayer = L.layerGroup().addTo(map);
const analysisLayer = L.layerGroup().addTo(map);

const layerCtl = L.control.layers(
  { 'Topografisk (Kartverket)': topo, 'Gråtone (Kartverket)': grey, 'Satellittbilde (Esri)': sat },
  {
    'Vegnett NVDB (alle veger)': roadLayer, 'Rute': routeLayer, 'Kjøreretning': arrowLayer, 'Bommer': barrierLayer,
    'Rekkevidde': saLayer, 'Prøvepunkter': pointLayer, 'Basecamp': homeLayer,
    'Løsmasser (NGU)': losmasser, 'Bygninger (Kartverket)': buildings, 'Rutenett 5 × 5 km': gridLayer, 'Stier og turruter': trailLayer,
  },
  { position: 'topright' },
).addTo(map);
{
  const t = document.querySelector('.leaflet-control-layers-toggle');
  if (t) { t.innerHTML = MAP_ICONS.layers; t.title = 'Kartlag'; t.setAttribute('aria-label', 'Kartlag'); }
  // Kartlag-listen lukkes som tegnforklaringen: sveip mot høyre, eller trykk på topplinjen
  const list = document.querySelector('.leaflet-control-layers-list');
  if (list) {
    const ph = el('div', 'lg-panel-head ly-head');
    ph.append(el('b', null, 'Kartlag'));
    const hint = el('span', 'lg-swipe');
    hint.innerHTML = '<span>Sveip</span><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M2 2l4 4-4 4M9 2l4 4-4 4M16 2l4 4-4 4"/></svg>';
    ph.append(hint);
    ph.onclick = e => { e.stopPropagation(); layerCtl.collapse(); };
    list.prepend(ph);
    swipeToClose(list, () => layerCtl.collapse());
  }
}
// Felles: sveip et panel mot høyre for å lukke det. Panelet følger fingeren; slipp etter 70 px lukker.
function swipeToClose(panel, close) {
  let sw = null;
  panel.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    sw = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dx: 0 };
  });
  panel.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
      if (dx < 12 || dx < Math.abs(dy) * 1.3) return;
      sw.on = true; panel.setPointerCapture?.(e.pointerId); panel.style.transition = 'none';
    }
    sw.dx = Math.max(0, dx);
    panel.style.transform = `translateX(${sw.dx}px)`;
    panel.style.opacity = String(Math.max(0.3, 1 - sw.dx / 300));
  });
  const end = e => {
    if (!sw || e.pointerId !== sw.id) return;
    const s = sw; sw = null;
    if (!s.on) return;
    panel.style.transition = 'transform .2s ease-out, opacity .2s ease-out';
    if (s.dx > 70) {
      panel.style.transform = 'translateX(110%)'; panel.style.opacity = '0';
      setTimeout(() => { close(); panel.style.transition = panel.style.transform = panel.style.opacity = ''; }, 180);
    } else { panel.style.transform = ''; panel.style.opacity = ''; }
  };
  panel.addEventListener('pointerup', end);
  panel.addEventListener('pointercancel', end);
}
L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

// Mobil: tegnforklaringen skal slutte rett over panelet nederst, uansett hvor høyt panelet er dratt opp
function fitLegend() {
  const p = document.querySelector('.legend.open .lg-panel');
  if (!p) return;
  if (!matchMedia('(max-width: 860px)').matches) { p.style.maxHeight = ''; return; }
  const top = p.getBoundingClientRect().top;
  const floor = Math.min(innerHeight, document.getElementById('panel').getBoundingClientRect().top);
  p.style.maxHeight = `${Math.max(160, floor - top - 12)}px`;
}
addEventListener('resize', () => fitLegend());
const legend = L.control({ position: 'bottomright' });
legend.onAdd = () => {
  const div = L.DomUtil.create('div', 'legend');
  L.DomEvent.disableClickPropagation(div);
  const head = el('button', 'legend-head', 'Tegnforklaring');
  head.type = 'button';
  head.append(el('span', null, '▾'));
  // Åpen eller sammenfelt huskes; første gang er den åpen på stor skjerm og lukket på mobil
  let open = !matchMedia('(max-width: 860px)').matches;
  try { const s = localStorage.getItem('feltoppdrag-legend'); if (s) open = s === 'open'; } catch { /* privat modus */ }
  const setOpen = o => {
    div.classList.toggle('open', o);
    document.body.classList.toggle('legend-open', o);
    if (o) requestAnimationFrame(fitLegend);
    head.lastChild.textContent = o ? 'Skjul ▴' : 'Vis ▾';
    head.title = o ? 'Skjul tegnforklaringen' : 'Vis tegnforklaringen';
    head.setAttribute('aria-expanded', String(o));
  };
  head.onclick = () => {
    const o = !div.classList.contains('open');
    setOpen(o);
    try { localStorage.setItem('feltoppdrag-legend', o ? 'open' : 'closed'); } catch { /* privat modus */ }
  };
  queueMicrotask(() => setOpen(open));
  div.append(head);
  // Alle symboler tegnes i like store felt (28 × 14), gruppert under små overskrifter
  const sw = inner => `<svg class="lg-sw" viewBox="0 0 28 14" aria-hidden="true">${inner}</svg>`;
  const line = (color, extra = '') => `<path d="M2 7h24" stroke="${color}" stroke-width="4" stroke-linecap="round" ${extra}/>`;
  const section = title => div.append(el('div', 'lg-h', title));
  const row = (svgOrEl, label) => {
    const r = el('div', 'lg-row');
    const box = el('span', 'lg-box');
    if (typeof svgOrEl === 'string') box.innerHTML = svgOrEl; else box.append(svgOrEl);
    r.append(box, el('span', null, label));
    div.append(r);
    return r;
  };
  section('Prøver');
  const pinSw = (fill, inner, stroke = '#1f1d18', h = 18) => `<svg viewBox="0 0 30 40" style="height:${h}px;width:auto;overflow:visible"><path d="M15 38c0 0-12.5-11.2-12.5-22.5a12.5 12.5 0 0 1 25 0C27.5 26.8 15 38 15 38z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>${inner}</svg>`;
  row(pinSw('#ea6a1f', '<circle cx="15" cy="15.5" r="8" fill="#fff"/>'), 'Prøve i dagens plan');
  row(pinSw('#2f6b3f', '<path d="M10 15.5l3.4 3.4L20.5 12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'), 'Prøve tatt');
  row(pinSw('#bdb6a6', '<circle cx="15" cy="15.5" r="5.5" fill="#fff"/>', '#6f6858', 13), 'Ikke med i dagens plan');
  section('Kjørerute');
  row(sw(`<path d="M2 7h24" stroke="#1f1d18" stroke-width="8" stroke-linecap="round" opacity=".75"/>${line('#e6b400')}<path d="M12 4.5 15 7l-3 2.5" fill="none" stroke="#1f1d18" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4.5 15 7l-3 2.5" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`), 'Rute med kjøreretning');
  div.append(el('div', 'lg-note', 'Ruten farges etter vegtype:'));
  const roads = el('div', 'lg-grid');
  for (const { color, label } of Object.values(ROAD_CLASSES)) {
    const r = el('div', 'lg-mini');
    const dot = el('i');
    dot.style.background = color;
    r.append(dot, label);
    roads.append(r);
  }
  div.append(roads);
  section('Til fots');
  row(el('i', 'park-pin', 'P'), 'Parkering');
  row(sw(`<path d="M2 7h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M3 7h23" stroke="#2f6b3f" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0.1 6"/>`), 'Gange til prøven');
  row(sw(`<path d="M2 7h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M3 7h23" stroke="#1f1d18" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0.1 6"/>`), 'Til fots forbi låst bom');
  row(sw(`<path d="M2 7h24" stroke="#8a5a2b" stroke-width="2" stroke-dasharray="4 3"/>`), 'Sti/traktorveg (OpenStreetMap)');
  row(sw(`<path d="M2 7h24" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="7 3"/>`), 'Turrute (Kartverket)');
  section('Krever oppmerksomhet');
  const wm = lvl => { const d = el('span', `warn-mark ${lvl} lg`); d.innerHTML = WARN_GLYPH[lvl]; return d; };
  row(wm('check'), 'Sjekk: bom eller værutsatt veg');
  row(wm('stop'), 'Trolig stengt: låst bom, stengt veg');
  section('Bommer');
  for (const [cls, label] of [['locked', 'Låst bom'], ['open', 'Ulåst bom'], ['blocked', 'Stengt for bil'], ['key', 'Bom du har nøkkel til']]) row(bomEl(cls), label);
  section('Kartlag');
  row(sw(`<rect x="3" y="1.5" width="22" height="11" fill="none" stroke="#7a1fa2" stroke-width="1.2"/><path d="M14 1.5v11M3 7h22" stroke="#7a1fa2" stroke-width="1.2"/>`), 'Rutenett 5 × 5 km (UTM33)');
  // Løsmasser: enkel fargeforklaring for de viktigste typene (fargene følger NGUs kart omtrent)
  const lm = el('div', 'lg-losmasse');
  lm.id = 'losmasseLegend';
  lm.append(el('div', 'lg-note', 'Løsmasser (NGU), farge etter type:'));
  const lmGrid = el('div', 'lg-grid');
  for (const [color, label] of [['#a8d98f', 'Morene'], ['#8ecae6', 'Hav-/fjordavsetning'], ['#f4b36a', 'Breelvavsetning'],
    ['#f3e27a', 'Elveavsetning'], ['#c9a27c', 'Torv og myr'], ['#efc6e6', 'Bart fjell / tynt dekke']]) {
    const r = el('div', 'lg-mini');
    const dot = el('i', 'area');
    dot.style.background = color;
    r.append(dot, label);
    lmGrid.append(r);
  }
  lm.append(lmGrid);
  div.append(lm);
  // Alt innhold i ett panel, så det kan vises som et svevende kort på mobil
  const panel = el('div', 'lg-panel');
  while (head.nextSibling) panel.append(head.nextSibling);
  // Egen topplinje med lukkeknapp (vises på mobil, der overskriften bare er et ikon)
  const ph = el('div', 'lg-panel-head');
  ph.append(el('b', null, 'Tegnforklaring'));
  // Hint: sveip mot høyre (eller trykk på knappen til høyre) for å lukke
  const hint = el('span', 'lg-swipe');
  hint.innerHTML = '<span>Sveip</span><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M2 2l4 4-4 4M9 2l4 4-4 4M16 2l4 4-4 4"/></svg>';
  ph.append(hint);
  ph.onclick = () => head.onclick();
  panel.prepend(ph);
  {
    let sw = null;
    panel.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || !div.classList.contains('open')) return;
      sw = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dx: 0 };
    });
    panel.addEventListener('pointermove', e => {
      if (!sw || e.pointerId !== sw.id) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
        if (dx < 12 || dx < Math.abs(dy) * 1.3) return;
        sw.on = true; panel.setPointerCapture?.(e.pointerId); panel.style.transition = 'none';
      }
      sw.dx = Math.max(0, dx);
      panel.style.transform = `translateX(${sw.dx}px)`;
      panel.style.opacity = String(Math.max(0.3, 1 - sw.dx / 300));
    });
    const end = e => {
      if (!sw || e.pointerId !== sw.id) return;
      const s = sw; sw = null;
      if (!s.on) return;
      panel.style.transition = 'transform .2s ease-out, opacity .2s ease-out';
      if (s.dx > 70) {
        panel.style.transform = 'translateX(110%)'; panel.style.opacity = '0';
        setTimeout(() => { head.onclick(); panel.style.transition = panel.style.transform = panel.style.opacity = ''; }, 180);
      } else { panel.style.transform = ''; panel.style.opacity = ''; }
    };
    panel.addEventListener('pointerup', end);
    panel.addEventListener('pointercancel', end);
  }
  div.append(panel);
  L.DomEvent.disableScrollPropagation(panel);
  return div;
};
legend.addTo(map);
{
  const mq = matchMedia('(max-width: 860px)');
  const placeLegend = () => legend.setPosition(mq.matches ? 'topright' : 'bottomright');
  placeLegend();
  mq.addEventListener('change', placeLegend);
  // Kildeteksten nederst blir én kort linje på mobil; trykk for å se hele
  const attr = document.querySelector('.leaflet-control-attribution');
  if (attr) attr.addEventListener('click', e => { if (mq.matches && !attr.classList.contains('open')) { e.preventDefault(); attr.classList.add('open'); setTimeout(() => attr.classList.remove('open'), 6000); } });
}

// ================= Bakgrunnskart (valget huskes) =================
state.base = 'topo';
state.lastMapBase = 'topo';
function setBase(name) {
  if (!BASES[name]) name = 'topo';
  for (const [k, l] of Object.entries(BASES)) if (k !== name && map.hasLayer(l)) map.removeLayer(l);
  if (!map.hasLayer(BASES[name])) map.addLayer(BASES[name]);
}
map.on('baselayerchange', e => {
  const name = Object.keys(BASES).find(k => BASES[k] === e.layer);
  if (name) onBase(name);
});
function onBase(name) {
  state.base = name;
  if (name !== 'sat') state.lastMapBase = name;
  document.body.classList.toggle('sat-map', name === 'sat');
  save();
}

// ================= Rutenett 5 × 5 km (UTM33) =================
const GRID = { step: 5000, coarse: 50000, x0: -80000, x1: 1120000, y0: 6440000, y1: 7950000, minZoom: 6, fineZoom: 9, labelZoom: 12 };
const toLL = (x, y) => { const [lon, lat] = proj4('EPSG:25833', 'EPSG:4326', [x, y]); return [lat, lon]; };
const toUTM = (lat, lon) => proj4('EPSG:4326', 'EPSG:25833', [lon, lat]);
// Rutenettet ligger øverst over kartlag og ruter (under nåler og vinduer, så de fortsatt kan trykkes)
map.createPane('gridPane');
map.getPane('gridPane').style.zIndex = 590;
map.getPane('gridPane').style.pointerEvents = 'none';
const gridRenderer = L.canvas({ padding: 0.2, pane: 'gridPane' });
function drawGrid() {
  gridLayer.clearLayers();
  if (!map.hasLayer(gridLayer)) return;
  const z = map.getZoom();
  if (z < GRID.minZoom) return;
  const step = z >= GRID.fineZoom ? GRID.step : GRID.coarse;
  const b = map.getBounds().pad(0.15);
  const corners = [[b.getSouth(), b.getWest()], [b.getSouth(), b.getEast()], [b.getNorth(), b.getWest()], [b.getNorth(), b.getEast()],
    [b.getSouth(), (b.getWest() + b.getEast()) / 2], [b.getNorth(), (b.getWest() + b.getEast()) / 2]].map(([la, lo]) => toUTM(la, lo));
  const xs = corners.map(c => c[0]), ys = corners.map(c => c[1]);
  const xmin = Math.max(GRID.x0, Math.floor(Math.min(...xs) / step) * step);
  const xmax = Math.min(GRID.x1, Math.ceil(Math.max(...xs) / step) * step);
  const ymin = Math.max(GRID.y0, Math.floor(Math.min(...ys) / step) * step);
  const ymax = Math.min(GRID.y1, Math.ceil(Math.max(...ys) / step) * step);
  if (xmin >= xmax || ymin >= ymax) return;
  const seg = Math.max(step, 5000); // knekkpunkt hvert 5. km så linjene følger projeksjonen
  const lines = [];
  for (let x = xmin; x <= xmax; x += step) {
    const l = [];
    for (let y = ymin; y <= ymax; y += seg) l.push(toLL(x, y));
    lines.push(l);
  }
  for (let y = ymin; y <= ymax; y += step) {
    const l = [];
    for (let x = xmin; x <= xmax; x += seg) l.push(toLL(x, y));
    lines.push(l);
  }
  const fine = step === GRID.step;
  // Tydelig linje: hvit kant under og kraftig lilla strek oppå, så den synes på både løsmassekart, topo og satellitt
  L.polyline(lines, { renderer: gridRenderer, pane: 'gridPane', color: '#ffffff', weight: fine ? 4 : 4.5, opacity: 0.75, interactive: false }).addTo(gridLayer);
  L.polyline(lines, { renderer: gridRenderer, pane: 'gridPane', color: '#7a1fa2', weight: fine ? 2 : 2.4, opacity: 0.95, interactive: false }).addTo(gridLayer);
}
map.on('moveend', drawGrid);
gridLayer.on('add', () => setTimeout(drawGrid));
map.on('overlayadd', e => { if (e.layer === gridLayer) drawGrid(); });
map.on('overlayremove', e => { if (e.layer === trailLayer) state.trailLayerOff = true; });
map.on('overlayadd', e => { if (e.layer === trailLayer) state.trailLayerOff = false; });
const syncLosmasseLegend = () => { const d = $('losmasseLegend'); if (d) d.hidden = !map.hasLayer(losmasser); };
map.on('layeradd layerremove', e => { if (e.layer === losmasser) syncLosmasseLegend(); });

// ================= Oppdragstype =================
// Geokjemisk kartlegging: løsmassekartet og rutenettet er på som standard (prøver tas på morene)
function applyMissionType(userChanged) {
  const geo = $('missionType').value === 'geokjemi';
  $('missionTypeHint').hidden = !geo;
  for (const layer of [losmasser, buildings, gridLayer]) {
    if (geo && !map.hasLayer(layer)) map.addLayer(layer);
    if (!geo && userChanged && map.hasLayer(layer)) map.removeLayer(layer);
  }
  if (geo) drawGrid();
  syncLosmasseLegend();
}
$('missionType').addEventListener('change', () => { applyMissionType(true); save(); });

// ================= Mobil: panel som ark nederst =================
const mobileMQ = matchMedia('(max-width: 860px)');
const isMobile = () => mobileMQ.matches;
const sheet = { state: 'half' };
function sheetSizes() {
  const panel = $('panel');
  const vh = window.visualViewport?.height || innerHeight;
  const hud = $('hud').offsetHeight;
  const padB = parseFloat(getComputedStyle(panel).paddingBottom) || 0;
  const peek = $('sheetHandle').offsetHeight + panel.querySelector('.tabs').offsetHeight + padB + 2; // nede: bare fanene
  return { peek, half: Math.max(peek + 120, Math.round(vh * 0.5)), full: Math.max(peek + 120, vh - hud - 8) };
}
function sheetHeight() { return isMobile() ? $('panel').getBoundingClientRect().height : 0; }
function applySheetHeight(h, S = sheetSizes()) {
  $('panel').style.height = `${h}px`;
  const root = document.documentElement.style;
  root.setProperty('--sheet-h', `${h}px`);
  // Feltkortet tones ut over de første ~200 px panelet dras opp, og kommer tilbake i samme takt
  const span = Math.max(80, Math.min(S.half - S.peek, 200));
  const p = Math.min(1, Math.max(0, (h - S.peek) / span));
  root.setProperty('--sheet-p', p.toFixed(3));
  document.body.classList.toggle('sheet-up', p > .5);
  document.body.classList.toggle('sheet-hidden', p >= 1);
  document.body.classList.toggle('sheet-min', h <= S.peek + 4);
  if (document.body.classList.contains('legend-open')) fitLegend();
}
function setSheet(st) {
  if (!isMobile()) {
    $('panel').style.height = '';
    document.documentElement.style.setProperty('--sheet-h', '0px');
    document.documentElement.style.setProperty('--sheet-p', '0');
    document.body.classList.remove('sheet-up', 'sheet-hidden', 'sheet-min');
    return;
  }
  sheet.state = st;
  const S = sheetSizes();
  applySheetHeight(S[st], S);
}
{
  const handle = $('sheetHandle');
  const panel = $('panel');
  let drag = null;
  const start = e => {
    if (!isMobile()) return;
    drag = { y: e.clientY, h: panel.getBoundingClientRect().height, moved: false, id: e.pointerId, el: e.currentTarget };
  };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    if (!drag.moved) { drag.moved = true; panel.classList.add('dragging'); document.body.classList.add('sheet-dragging'); drag.el.setPointerCapture?.(e.pointerId); }
    const S = sheetSizes();
    applySheetHeight(Math.min(S.full, Math.max(S.peek, drag.h - dy)), S);
    e.preventDefault();
  };
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    panel.classList.remove('dragging');
    document.body.classList.remove('sheet-dragging');
    if (!d.moved) {
      if (d.el === handle) setSheet({ peek: 'half', half: 'full', full: 'peek' }[sheet.state]);
      return;
    }
    // Snapp til nærmeste høyde, men la et raskt drag i en retning vinne
    const S = sheetSizes();
    const h = panel.getBoundingClientRect().height;
    const dir = Math.sign(d.y - e.clientY);
    let best = Object.keys(S).reduce((a, b) => Math.abs(S[a] - h) < Math.abs(S[b] - h) ? a : b);
    if (dir > 0 && S[best] < h) best = h > S.half ? 'full' : 'half';
    if (dir < 0 && S[best] > h) best = h < S.half ? 'peek' : 'half';
    setSheet(best);
  };
  for (const t of [handle, panel.querySelector('.tabs'), $('dayBar')]) {
    t.addEventListener('pointerdown', start);
    t.addEventListener('pointermove', move);
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);
  }
  // Et drag på fanene skal ikke også regnes som et trykk på fanen
  panel.querySelector('.tabs').addEventListener('click', e => { if (panel.dataset.justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  panel.addEventListener('pointerup', () => {
    if (panel.classList.contains('dragging')) { panel.dataset.justDragged = '1'; setTimeout(() => delete panel.dataset.justDragged, 50); }
  }, true);
  handle.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheet({ peek: 'half', half: 'full', full: 'peek' }[sheet.state]); }
  });
  const relayout = () => { setSheet(sheet.state); map.invalidateSize(); };
  mobileMQ.addEventListener('change', relayout);
  addEventListener('orientationchange', () => setTimeout(relayout, 300));
  window.visualViewport?.addEventListener('resize', () => { if (isMobile()) setSheet(sheet.state); });
  requestAnimationFrame(() => setSheet(sheet.state));
}

// ================= Min posisjon (følger GPS-en på telefonen) =================
const meLayer = L.layerGroup().addTo(map);
const locate = { watch: null, first: true, marker: null, circle: null };
const LocateCtl = L.Control.extend({
  options: { position: 'topright' },
  onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    const btn = L.DomUtil.create('button', 'locate-btn', wrap);
    btn.type = 'button';
    btn.title = 'Vis min posisjon';
    btn.setAttribute('aria-label', 'Vis min posisjon');
    btn.innerHTML = MAP_ICONS.locate;
    L.DomEvent.disableClickPropagation(wrap);
    btn.onclick = () => toggleLocate(btn);
    return wrap;
  },
});
new LocateCtl().addTo(map);
function toggleLocate(btn) {
  if (locate.watch != null) {
    navigator.geolocation.clearWatch(locate.watch);
    locate.watch = null;
    meLayer.clearLayers();
    locate.marker = locate.circle = null;
    state.myPos = null;
    btn.classList.remove('on', 'wait');
    renderFieldCard();
    return;
  }
  if (!navigator.geolocation) { toast('Enheten støtter ikke posisjon', 'warn'); return; }
  locate.first = true;
  btn.classList.add('on', 'wait');
  locate.watch = navigator.geolocation.watchPosition(pos => {
    btn.classList.remove('wait');
    const ll = [pos.coords.latitude, pos.coords.longitude];
    state.myPos = { lat: ll[0], lon: ll[1], acc: pos.coords.accuracy };
    locate.lost = false;
    // Kortet tegnes på nytt høyst hvert 2. sekund, og aldri mens fingeren er på det (da ville trykket gått tapt)
    if (!state.fcTouch && Date.now() - (locate.drawn || 0) > 2000) { locate.drawn = Date.now(); renderFieldCard(); }
    if (locate.follow) map.panTo(ll, { animate: true });
    if (!locate.marker) {
      locate.circle = L.circle(ll, { radius: pos.coords.accuracy, color: '#1a73e8', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(meLayer);
      locate.marker = L.marker(ll, { icon: L.divIcon({ className: 'marker-wrap', html: '<div class="me-dot"></div>', iconSize: [16, 16] }), zIndexOffset: 1000, keyboard: false })
        .bindTooltip('Du er her').addTo(meLayer);
    } else {
      locate.marker.setLatLng(ll);
      locate.circle.setLatLng(ll).setRadius(pos.coords.accuracy);
    }
    if (locate.first) { locate.first = false; flyMap(ll, Math.max(map.getZoom(), 14)); }
  }, err => {
    if (err.code !== 1) {
      // Svakt signal (skog, dal): fortsett å lytte, og si fra én gang
      btn.classList.add('wait');
      if (!locate.lost) { locate.lost = true; toast('Svakt GPS-signal – leter videre', 'warn'); }
      return;
    }
    toast('Posisjon er ikke tillatt – sjekk innstillingene for nettleseren', 'warn');
    toggleLocate(btn);
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}

// ================= Feltmodus på mobil =================
// Et kort nederst med neste prøve: avstand, «Kjør hit», «Gå hit» (åpner kartappen) og «Tatt».
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function navUrl(lat, lon, mode) {
  if (isIOS) return `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=${mode === 'walking' ? 'w' : 'd'}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${mode}`;
}
function fillPill(next) {
  let pill = $('fcPill');
  if (!pill) {
    pill = el('button', 'fc-pill');
    pill.id = 'fcPill'; pill.type = 'button';
    bindPillDrag(pill);
    document.body.append(pill);
  }
  pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  pill.append(next ? `${stopLabel(next)} · ${next.ref.name}` : 'Alle prøver tatt');
  return pill;
}
for (const [ev, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) {
  addEventListener(ev, e => {
    if (on) state.fcTouch = !!e.target.closest?.('#fieldCard'); else setTimeout(() => { state.fcTouch = false; }, 350);
  }, true);
}
function renderFieldCard() {
  const card = $('fieldCard');
  if (!card) return;
  const plan = state.plan;
  const want = isMobile() && !!plan && state.hlLeg == null;
  const show = want && !state.fcHidden;
  card.hidden = !show;
  document.body.classList.toggle('has-fieldcard', show);
  const pts = want ? planPoints() : [];
  const done = pts.filter(p => p.done).length;
  const next = want ? nextTarget() : null;
  // Skjult kort: en liten fane over panelet som henter det fram igjen
  const pill = fillPill(next);
  pill.hidden = !(want && state.fcHidden);
  if (!show) return;
  card.replaceChildren();
  if (!next) {
    const fin = el('div', 'fc-done');
    fin.append(el('b', null, 'Alle prøver tatt'), el('span', null, `${done} av ${pts.length} · god tur hjem`));
    card.append(fin);
    if (state.home) {
      const home = el('a', 'btn primary', 'Kjør til basecamp');
      home.href = navUrl(state.home.lat, state.home.lon, 'driving');
      home.target = '_blank'; home.rel = 'noopener';
      card.append(home);
    }
    if (plan.legs.length > 1) card.append(swipeHint('Sveip for å se etappene'));
    return;
  }
  const p = next.ref;
  const g = plan.g;
  const head = el('div', 'fc-head');
  const badge = el('span', 'fc-badge', stopLabel(next));
  const txt = el('div', 'fc-txt');
  txt.append(el('b', null, p.name), el('span', null, `Neste prøve · ${done + 1} av ${pts.length}`));
  const zoom = el('button', 'fc-icon', '');
  zoom.type = 'button';
  zoom.title = 'Vis i kartet';
  zoom.innerHTML = '<svg class="mc-ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
  zoom.onclick = () => flyMap([p.lat, p.lon], Math.max(map.getZoom(), 15));
  head.append(badge, txt, zoom);

  const facts = el('div', 'fc-facts');
  if (state.myPos) {
    const d = haversine(state.myPos.lat, state.myPos.lon, p.lat, p.lon);
    facts.append(el('span', 'fc-dist', `${fmtDist(d)} unna`));
  }
  const wi = next.snapDist >= 30 ? walkInfo(next) : null;
  if (wi) facts.append(el('span', null, `Gå ${fmtDist(wi.len)} fra P (${Math.max(1, Math.round(wi.time / 60))} min)`));
  else facts.append(el('span', null, 'Ved vegen'));

  card.append(head, facts);
  // Bom på vei inn til neste prøve: kort varsel om at grunneier kanskje må varsles
  const legIdx = plan.order.indexOf(plan.stops.indexOf(next)) - 1;
  const nb = legIdx >= 0 ? landownerNotice(plan.legs[legIdx], plan.stops[plan.order[legIdx]], next, true) : null;
  if (nb) card.append(nb);
  const acts = el('div', 'fc-acts');
  const park = wi ? [g.lat[next.node], g.lon[next.node]] : [p.lat, p.lon];
  const drive = el('a', 'btn ghost', 'Kjør hit');
  drive.href = navUrl(park[0], park[1], 'driving');
  const walk = el('a', 'btn ghost', 'Gå hit');
  walk.href = navUrl(p.lat, p.lon, 'walking');
  for (const a of [drive, walk]) { a.target = '_blank'; a.rel = 'noopener'; }
  const ok = el('button', 'btn primary', '✓ Tatt');
  ok.type = 'button';
  ok.onclick = () => {
    setDone(p, true);
    const n = nextTarget();
    if (n) flyMap([n.ref.lat, n.ref.lon], Math.max(map.getZoom(), 13));
  };
  acts.append(drive, walk, ok);
  card.append(acts);
  window.fieldCardExtra?.(card, next); // live avstand og tid til neste stopp (field.js)
  if (plan.legs.length > 1) card.append(swipeHint('Sveip for å se etappene'));
}

// ================= Installer som app og offline =================
// Ny versjon: appen sjekker jevnlig om en ny versjon er lagt ut. Da vises et kort med «Oppdater nå» eller «Senere».
// «Senere» betyr at den nye versjonen tas i bruk neste gang appen startes.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  let userAskedReload = false;
  // Last appen på nytt og hent app-filene ferskt fra serveren (ikke fra nettleserens mellomlager)
  const hardReload = async () => {
    try { await Promise.all(['./', 'index.html', 'app.js', 'field.js', 'styles.css'].map(u => fetch(u, { cache: 'reload' }))); } catch { /* uten nett */ }
    location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (userAskedReload) hardReload(); });
  const askVersion = w => new Promise(res => {
    const ch = new MessageChannel();
    ch.port1.onmessage = e => res(String(e.data || '').replace(/^v/, ''));
    w.postMessage('version', [ch.port2]);
    setTimeout(() => res(''), 1500);
  });
  // «Hva er nytt»: les versjonshistorikken i den nye app.js og ta med alt som er nyere enn versjonen man kjører
  const vnum = s => { const [a = 0, b = 0, c = 0] = String(s).split('.').map(Number); return (a * 1000 + b) * 1000 + c; };
  const strs = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
  const releaseNotes = async () => {
    try {
      const txt = await fetch(`app.js?notes=${Date.now()}`, { cache: 'no-store' }).then(r => r.text());
      const vers = [];
      for (const m of txt.matchAll(/\{ v: '([\d.]+)', date: '[^']*', items: \[(.*?)\] \}/g)) {
        if (vnum(m[1]) > vnum(APP_VERSION)) vers.push({ v: m[1], items: strs(m[2]) });
      }
      const newest = vers[0];
      const detBlock = newest && txt.match(new RegExp(`'${newest.v.replace('.', '\\.')}': \\[([\\s\\S]*?)\\n  \\]`));
      const details = detBlock ? strs(detBlock[1]) : [];
      const majBlock = txt.match(/const MAJOR_RELEASES = \{([\s\S]*?)\n\};/);
      const majors = [];
      if (majBlock) for (const m of majBlock[1].matchAll(/'([\d.]+)': '((?:[^'\\]|\\.)*)'/g)) {
        if (vnum(m[1]) > vnum(APP_VERSION) && (!newest || m[1] !== newest.v)) majors.push(`${m[1]}: ${m[2]}`);
      }
      const earlier = vers.slice(1).flatMap(r => r.items);
      return { newest, details, majors, earlier };
    } catch { return null; }
  };
  const offerUpdate = async w => {
    if (!w || document.getElementById('updateCard')) return;
    const v = await askVersion(w);
    if (v && v === APP_VERSION) { w.postMessage('skip-waiting'); return; } // koden er allerede den nye
    $('toolsDot') && ($('toolsDot').hidden = false); // prikk på Verktøy: ny versjon finnes
    const card = el('div', 'update-card');
    card.id = 'updateCard';
    card.setAttribute('role', 'status');
    const txt = el('div', 'uc-text');
    txt.append(el('b', null, v ? `Ny versjon ${v} er klar` : 'Ny versjon er klar'));
    const rn = await releaseNotes();
    if (rn?.newest) {
      const box = el('div', 'uc-notes');
      const ul = el('ul');
      for (const n of rn.newest.items) ul.append(el('li', null, n));
      box.append(ul);
      if (rn.details.length) {
        const more = el('details', 'uc-more-box');
        more.append(el('summary', null, 'Les mer'));
        for (const d of rn.details) more.append(el('p', 'uc-detail', d));
        box.append(more);
      }
      // Kort om viktige ting i versjoner man har hoppet over
      if (rn.majors.length || rn.earlier.length) {
        const prev = el('div', 'uc-prev');
        prev.append(el('b', null, 'Også nytt siden sist:'));
        const pl = el('ul');
        const lines = rn.majors.length ? rn.majors : rn.earlier.slice(0, 3);
        for (const n of lines.slice(0, 4)) pl.append(el('li', null, n));
        const more = rn.earlier.length - Math.min(3, lines.length);
        if (!rn.majors.length && more > 0) pl.append(el('li', 'uc-more', `+ ${more} mindre forbedringer – se versjonshistorikken`));
        prev.append(pl);
        box.append(prev);
      }
      txt.append(box);
    }

    const later = el('button', 'btn ghost sm', 'Senere');
    const now = el('button', 'btn primary sm', 'Oppdater nå');
    later.type = now.type = 'button';
    later.onclick = () => { card.classList.add('out'); setTimeout(() => card.remove(), 250); toast('Den nye versjonen tas i bruk neste gang appen startes', 'info'); };
    now.onclick = () => {
      userAskedReload = true; now.disabled = true; now.textContent = 'Oppdaterer …';
      w.postMessage('skip-waiting');
      setTimeout(hardReload, 2500); // reserve hvis nettleseren ikke melder at ny versjon har tatt over
    };
    const acts = el('div', 'uc-acts');
    acts.append(later, now);
    const foot = el('div', 'uc-foot');
    foot.append(el('span', null, 'Oppdater nå, eller vent til neste gang appen startes.'), acts);
    card.classList.add('stack');
    card.append(txt, foot);
    document.body.append(card);
  };
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      // Ved oppstart er nettversjonen av appen allerede lastet: en ventende versjon tas da i bruk i stillhet
      if (reg.waiting && navigator.serviceWorker.controller) reg.waiting.postMessage('skip-waiting');
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w); });
      });
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      // Manuell sjekk fra Verktøy: viser kortet hvis noe nytt finnes, ellers «Du har nyeste versjon»
      $('checkUpdateBtn').onclick = async () => {
        const btn = $('checkUpdateBtn');
        btn.textContent = 'Sjekker …';
        try {
          await reg.update();
          await new Promise(r => setTimeout(r, 1200));
          const w = reg.waiting || reg.installing;
          if (w) {
            if (w.state !== 'installed') await new Promise(r => w.addEventListener('statechange', () => w.state === 'installed' && r(), { once: false }));
            const v = await askVersion(w);
            if (v && v !== APP_VERSION) offerUpdate(w); else { w.postMessage('skip-waiting'); toast(`Du har nyeste versjon (${APP_VERSION})`, 'info'); }
          } else {
            // Ingen ny service worker: sjekk også selve app.js mot nettet (siden kan ha stått åpen lenge)
            const txt = await fetch(`app.js?check=${Date.now()}`, { cache: 'no-store' }).then(r => r.text());
            const v = txt.match(/APP_VERSION = '([^']+)'/)?.[1];
            if (v && v !== APP_VERSION) {
              if (confirm(`Versjon ${v} er klar (du har ${APP_VERSION}). Oppdatere nå?`)) hardReload();
            } else toast(`Du har nyeste versjon (${APP_VERSION})`, 'info');
          }
        } catch { toast('Fikk ikke sjekket – er du på nett?', 'warn'); }
        btn.textContent = 'Se etter oppdatering';
      };
      setInterval(check, 15 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    } catch { /* ingen service worker */ }
  });
}
let installPrompt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function updateInstallUi() {
  const btn = $('installBtn'), hint = $('installHint');
  if (!btn) return;
  if (isStandalone()) { btn.hidden = true; hint.hidden = false; hint.textContent = 'Kjører som installert app.'; return; }
  if (installPrompt) { btn.hidden = false; hint.hidden = true; return; }
  btn.hidden = true;
  hint.hidden = false;
  hint.textContent = isIOS
    ? 'iPhone/iPad: trykk Del-knappen i Safari og velg «Legg til på Hjem-skjerm».'
    : 'Android: åpne nettlesermenyen (⋮) og velg «Installer app» eller «Legg til på startskjermen». PC: bruk installer-ikonet i adressefeltet.';
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; updateInstallUi(); });
addEventListener('appinstalled', () => { installPrompt = null; updateInstallUi(); toast('Feltoppdrag er installert', 'info'); });
$('installBtn').onclick = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice.catch(() => {});
  installPrompt = null;
  updateInstallUi();
};
function updateNetState() {
  const off = !navigator.onLine;
  document.body.classList.toggle('offline', off);
  const t = $('netState');
  if (t) t.textContent = off ? 'Du er uten nett. Kart og data du har lastet ned, brukes.' : 'Appen fungerer uten nett for områder du har lastet ned.';
}
addEventListener('online', () => { updateNetState(); toast('Tilkoblet igjen', 'info'); });
addEventListener('offline', () => { updateNetState(); toast('Uten nett – bruker nedlastede kart og data', 'warn'); });
updateNetState();
setTimeout(updateInstallUi);

// Last ned kartfliser (bakgrunn + løsmasser) for området rundt dagens plan, zoom 9–15, og 16 rundt prøvene
function tileRange(bounds, z) {
  const n = 2 ** z;
  const x = lon => Math.floor((lon + 180) / 360 * n);
  const y = lat => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n); };
  return { x0: x(bounds.getWest()), x1: x(bounds.getEast()), y0: y(bounds.getNorth()), y1: y(bounds.getSouth()) };
}
function tileUrlFor(layer, x, y, z) {
  if (layer instanceof L.TileLayer.WMS) { const c = L.point(x, y); c.z = z; return layer.getTileUrl(c); }
  return L.Util.template(layer._url, L.Util.extend({ s: 'a', r: '', x, y, z }, layer.options));
}
function offlineTileUrls() {
  const pts = state.plan ? state.plan.stops.map(s => [s.ref.lat, s.ref.lon]) : state.points.filter(p => p.day === state.activeDay).map(p => [p.lat, p.lon]);
  if (state.plan) state.plan.legs.forEach(l => { if (l.arcs.length) pts.push(...arcsToCoords(state.plan.g, l.arcs).filter((_, i) => i % 20 === 0)); });
  if (!pts.length) return null;
  const area = L.latLngBounds(pts).pad(0.15);
  const layers = [];
  // Esri-satellitt lastes ikke ned (vilkårene tillater ikke systematisk nedlasting); da brukes topokartet
  const base = map.hasLayer(grey) ? grey : topo;
  layers.push(base);
  if (map.hasLayer(losmasser)) layers.push(losmasser);
  if (map.hasLayer(buildings)) layers.push(buildings);
  const urls = new Set();
  const add = (bounds, z) => {
    const r = tileRange(bounds, z);
    for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) {
      for (const l of layers) { try { urls.add(tileUrlFor(l, x, y, z)); } catch { /* lag uten flis-URL */ } }
    }
  };
  for (let z = 9; z <= 15; z++) add(area, z);
  for (const s of (state.plan?.stops || [])) if (s.kind === 'point') add(L.latLng(s.ref.lat, s.ref.lon).toBounds(1200), 16);
  return [...urls];
}
$('offlineBtn').onclick = async () => {
  const status = $('offlineStatus');
  if (!navigator.onLine) { status.textContent = 'Du må ha nett for å laste ned.'; return; }
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) {
    status.textContent = 'Offline-lagring er ikke klar ennå. Last siden på nytt og prøv igjen (krever at appen åpnes via https, f.eks. GitHub Pages).';
    return;
  }
  const urls = offlineTileUrls();
  if (!urls) { status.textContent = 'Legg inn prøvepunkter eller lag en dagsplan først.'; return; }
  if (urls.length > 9000 && !confirm(`Området krever ${urls.length} kartfliser (ca. ${Math.round(urls.length * 18 / 1024)} MB). Fortsette?`)) return;
  const btn = $('offlineBtn');
  btn.disabled = true;
  $('offlineBar').hidden = false;
  let done = 0, failed = 0;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift();
      try { await fetch(u, { mode: 'no-cors' }); } catch { failed++; }
      done++;
      if (done % 10 === 0 || done === urls.length) {
        $('offlineFill').style.width = `${(done / urls.length) * 100}%`;
        status.textContent = `Laster ned kart … ${done} av ${urls.length}`;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  // Vegnett, stier og bommer for planen er allerede lagret når planen ble laget
  btn.disabled = false;
  $('offlineBar').hidden = true;
  status.textContent = `Ferdig: ${urls.length - failed} kartfliser lagret${failed ? ` (${failed} feilet)` : ''}. Dagsplanen kan åpnes uten nett.`;
  state.offlineAt = Date.now();
  save();
  toast('Området er lastet ned for offline bruk', 'info');
};

// Lite hint med symbol om at kortet kan sveipes
function swipeHint(text) {
  const d = el('div', 'swipe-hint');
  d.innerHTML = '<svg viewBox="0 0 32 16" aria-hidden="true"><path class="sh-arr" d="M3 8h26M7 4.5 3 8l4 3.5M25 4.5 29 8l-4 3.5"/><circle class="sh-dot" cx="16" cy="8" r="3"/></svg>';
  d.append(el('span', null, text));
  return d;
}

// «Suges inn» – rask variant: bare én transform på selve kortet (ingen kopier, ingen lerret), så det går
// i 60 fps også på enkle telefoner. Kortet flates først ut (høyden synker raskt), smalner så inn og glir ned i
// fanen «A · P8». Innholdet blekner bort inne i kortet, men selve kortet er tett hele veien og ender med
// nøyaktig samme form og plass som fanen – der byttes det til fanen.
function makeGenie(card) {
  const pill = fillPill(nextTarget());
  pill.hidden = false; pill.style.visibility = 'hidden'; pill.style.animation = 'none';
  card.style.transform = ''; card.style.opacity = '';
  const r = card.getBoundingClientRect(), pr = pill.getBoundingClientRect();
  const dx = (pr.left + pr.width / 2) - (r.left + r.width / 2);
  const dy = (pr.top + pr.height / 2) - (r.top + r.height / 2);
  const sx = pr.width / r.width, sy = pr.height / r.height;
  const R0 = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 16, R1 = pr.height / 2;
  const kids = [...card.children];
  card.classList.add('morphing');
  card.style.transformOrigin = '50% 50%';
  // Fanens utseende (ramme, tekst) ligger midt i kortet og skaleres motsatt vei, så den alltid har riktig
  // størrelse på skjermen og tones inn når kortet har krympet til fanens form
  const ghost = pill.cloneNode(true);
  ghost.removeAttribute('id'); ghost.hidden = false;
  ghost.className = 'fc-pill morph-ghost';
  ghost.style.cssText = 'visibility:visible';
  card.append(ghost);
  const clamp = v => Math.min(1, Math.max(0, v));
  const set = p => {
    const ty = clamp(p / 0.6), tx = clamp((p - 0.2) / 0.8);    // høyden først, så bredden
    const ey = 1 - (1 - ty) ** 2, ex = tx * tx * (3 - 2 * tx);
    const mv = p * p * (3 - 2 * p);
    const k = Math.sin(Math.PI * clamp(p)) * 0.05;            // liten «væske»-bule underveis
    const scx = (1 + (sx - 1) * ex) * (1 + k), scy = (1 + (sy - 1) * ey) * (1 - k);
    card.style.transform = `translate(${dx * mv}px, ${dy * mv}px) scale(${scx}, ${scy})`;
    // Hjørnene holdes runde på skjermen (ikke flate ellipser), og går fra kort-hjørner til helt runde ender
    const rad = Math.min(R0 + (R1 - R0) * ey, (r.height * scy) / 2, (r.width * scx) / 2);
    card.style.borderRadius = `${rad / scx}px / ${rad / scy}px`;
    const o = String(clamp(1 - p * 2.6));
    for (const c of kids) c.style.opacity = o;
    // Fanens ramme og tekst følger kortets omriss hele veien (samme størrelse og hjørner på skjermen),
    // så det aldri blir «en fane inni en bredere boks» – den tones bare inn mens formen endres
    const gw = r.width * scx, gh = r.height * scy;
    Object.assign(ghost.style, { width: `${gw}px`, height: `${gh}px`, margin: `${-gh / 2}px 0 0 ${-gw / 2}px`, borderRadius: `${rad}px`,
      opacity: String(clamp((p - 0.3) / 0.4)), transform: `scale(${1 / scx}, ${1 / scy})` });
  };
  const destroy = inside => {
    ghost.remove();
    card.classList.remove('morphing');
    card.style.transform = ''; card.style.transformOrigin = ''; card.style.borderRadius = '';
    for (const c of kids) c.style.opacity = '';
    pill.style.visibility = ''; pill.style.animation = inside ? 'none' : '';
    if (inside) { state.fcHidden = true; renderFieldCard(); } else pill.hidden = true;
    if (inside) requestAnimationFrame(() => { pill.style.animation = ''; });
  };
  set(0);
  return { set, destroy, dist: Math.max(120, pr.top - r.top) };
}
// Spill resten av bevegelsen ferdig: inn i fanen eller tilbake på plass
function settleGenie(g, from, inward) {
  const to = inward ? 1 : 0;
  const dur = (inward ? 300 : 260) * Math.abs(to - from) + 40;
  const t0 = performance.now();
  const step = now => {
    const x = Math.min(1, (now - t0) / dur);
    const e = inward ? x * x * (3 - 2 * x) : 1 - (1 - x) ** 3;
    g.set(from + (to - from) * e);
    if (x < 1) requestAnimationFrame(step); else g.destroy(inward);
  };
  requestAnimationFrame(step);
}
const noMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function suckIntoPill(card) {
  if (noMotion()) { state.fcHidden = true; renderFieldCard(); return; }
  settleGenie(makeGenie(card), 0, true);
}
function growFromPill() {
  state.fcHidden = false;
  renderFieldCard();
  const card = $('fieldCard');
  if (card.hidden || noMotion()) return;
  const g = makeGenie(card);
  g.set(1);
  settleGenie(g, 1, false);
}

// Sveip på feltkortet: sidelengs = bla mellom etapper, ned = suges inn i fanen (følger fingeren)
{
  const card = $('fieldCard');
  let sw = null;
  card.addEventListener('pointerdown', e => {
    if (e.target.closest('button, a, input')) return;
    sw = { x: e.clientX, y: e.clientY, id: e.pointerId, axis: null, anim: null, hist: [] };
  });
  card.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.axis && Math.hypot(dx, dy) > 8) {
      sw.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (sw.axis === 'y' && !noMotion()) { sw.anim = makeGenie(card); sw.p = 0; card.setPointerCapture?.(e.pointerId); }
    }
    if (sw.axis === 'x') {
      card.style.transform = `translateX(${dx * 0.5}px)`;
      card.style.opacity = String(Math.max(0.5, 1 - Math.abs(dx) / 320));
    } else if (sw.axis === 'y' && sw.anim) {
      sw.p = Math.min(0.97, Math.max(0, dy / sw.anim.dist));
      sw.anim.set(sw.p);
      sw.hist.push([performance.now(), dy]); if (sw.hist.length > 5) sw.hist.shift();
    }
  });
  const end = e => {
    if (!sw || e.pointerId !== sw.id) return;
    const s = sw; sw = null;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (s.axis === 'y') {
      if (!s.anim) { if (dy > 60) suckIntoPill(card); return; }
      const [t0, y0] = s.hist[0] || [0, 0];
      const v = (dy - y0) / Math.max(1, performance.now() - t0); // px/ms
      settleGenie(s.anim, s.p, e.type !== 'pointercancel' && (s.p > 0.3 || v > 0.5));
      return;
    }
    card.style.transform = ''; card.style.opacity = '';
    if (s.axis !== 'x' || Math.abs(dx) < 50) return;
    stepRoute(dx < 0 ? 1 : -1);
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

// Fanen: dra opp for å trekke kortet ut av «hullet» (følger fingeren), eller bare trykk
function bindPillDrag(pill) {
  let sw = null;
  pill.addEventListener('pointerdown', e => {
    sw = { y: e.clientY, id: e.pointerId, anim: null, moved: false, hist: [] };
    pill.setPointerCapture?.(e.pointerId);
  });
  pill.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dy = sw.y - e.clientY; // oppover er positivt
    if (!sw.moved && dy > 8 && !noMotion()) {
      sw.moved = true;
      state.fcHidden = false;
      renderFieldCard();
      sw.anim = makeGenie($('fieldCard'));
      sw.p = 1; sw.anim.set(1);
    }
    if (sw.anim) {
      sw.p = 1 - Math.min(1, Math.max(0, dy / sw.anim.dist)) * 0.97;
      sw.anim.set(sw.p);
      sw.hist.push([performance.now(), dy]); if (sw.hist.length > 5) sw.hist.shift();
    }
  });
  const end = e => {
    if (!sw || e.pointerId !== sw.id) return;
    const s = sw; sw = null;
    if (!s.moved) { if (e.type === 'pointerup') growFromPill(); return; }
    const dy = s.y - e.clientY;
    const [t0, y0] = s.hist[0] || [0, 0];
    const v = (dy - y0) / Math.max(1, performance.now() - t0);
    settleGenie(s.anim, s.p, !(1 - s.p > 0.3 || v > 0.5));
  };
  pill.addEventListener('pointerup', end);
  pill.addEventListener('pointercancel', end);
}

// Skjermen holdes våken mens et oppdrag er aktivt på mobil
let wakeLock = null;
async function keepAwake() {
  const want = isMobile() && !!state.plan && document.visibilityState === 'visible';
  try {
    if (want && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', keepAwake);

const HINTS = {
  home: 'Klikk der du overnatter  ·  Esc avbryter',
  add: 'Klikk for å plassere prøvepunkter  ·  Esc avslutter',
  analysis: 'Klikk for å plassere analysepunkt  ·  Esc avbryter',
};
function setClickMode(mode) {
  state.clickMode = state.clickMode === mode ? null : mode;
  if (state.clickMode && isMobile()) setSheet('peek');
  $('homePickBtn').classList.toggle('active', state.clickMode === 'home');
  $('addModeBtn').classList.toggle('active', state.clickMode === 'add');
  $('saPickBtn').classList.toggle('active', state.clickMode === 'analysis');
  map.getContainer().style.cursor = state.clickMode ? 'crosshair' : '';
  $('mapHint').hidden = !state.clickMode;
  $('mapHint').textContent = HINTS[state.clickMode] || '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.clickMode) setClickMode(state.clickMode); });

map.on('click', e => {
  const { lat, lng } = e.latlng;
  if (state.moving) { finishMove(state.moving, lat, lng); return; }
  if (!state.clickMode && state.hlLeg != null) { selectLeg(null); return; }
  if (state.clickMode === 'home') {
    setClickMode(null);
    setHome(lat, lng, 'Hjem');
  } else if (state.clickMode === 'add') {
    if (!askUnlockAdd()) { setClickMode('add'); return; }
    state.points.push({ name: `P${state.points.length + 1}`, lat, lon: lng, attrs: {}, day: state.activeDay });
    invalidatePlan();
  } else if (state.clickMode === 'analysis') {
    setClickMode(null);
    setAnalysisPoint(lat, lng);
    runServiceArea();
  }
});

// ================= Lagring =================
const SETTINGS = ['missionType', 'profileSelect', 'startTime', 'sampleMin', 'criterionSelect', 'optimizeCheck', 'returnHome',
  'colorByType', 'bufferInput', 'crsSelect', 'saMode', 'saUnit', 'saLimit', 'saAutoLoad', 'barrierMode', 'dayHours', 'bomDisplay'];

let saveFailed = false;
// Be nettleseren om å ikke slette lagrede prøver og kart når det blir lite plass
let persistAsked = false;
function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  navigator.storage?.persist?.().catch(() => {});
}
function save() {
  const settings = {};
  for (const id of SETTINGS) settings[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value;
  const json = JSON.stringify({
      home: state.home,
      homes: state.homes,
      points: state.points.map(({ name, lat, lon, attrs, day, done, xp, sample, site }) => ({ name, lat, lon, attrs, day, done, xp, sample, site })),
      days: state.days,
      activeDay: state.activeDay,
      keys: [...state.keys],
      settings,
      stats: state.stats,
      theme: state.theme,
      base: state.base,
      seenVersion: APP_VERSION,
      planned: [...state.planned],
    });
  try { localStorage.setItem(STORE_KEY, json); saveFailed = false; } catch {
    // Fullt lager: gangveiene kan hentes på nytt, prøvene kan ikke – gi plass og prøv igjen
    try { localStorage.removeItem(WALK_CACHE_KEY); localStorage.setItem(STORE_KEY, json); saveFailed = false; } catch {
      if (!saveFailed) toast('Lagringen er full – eksporter prøvene nå (Verktøy → Felt), ellers kan de gå tapt', 'warn');
      saveFailed = true;
    }
  }
}

function restore() {
  let data;
  try { data = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { data = null; }
  if (!data) return;
  for (const [id, v] of Object.entries(data.settings || {})) {
    const e = $(id);
    if (!e) continue;
    if (e.type === 'checkbox') e.checked = !!v; else e.value = v;
  }
  if (Array.isArray(data.days) && data.days.length) {
    state.days = data.days.map(d => ({ id: Number(d.id), name: String(d.name) }));
  }
  state.activeDay = state.days.some(d => d.id === data.activeDay) ? data.activeDay : state.days[0].id;
  // Basecamp per dag. Eldre lagring hadde én felles basecamp – den gjelder da for alle dagene.
  const okHome = h => h && Number.isFinite(h.lat) && Number.isFinite(h.lon);
  if (data.homes && typeof data.homes === 'object') {
    for (const [k, h] of Object.entries(data.homes)) state.homes[k] = okHome(h) ? h : null;
  } else if (okHome(data.home)) {
    for (const d of state.days) state.homes[d.id] = { ...data.home };
  }
  state.home = state.homes[state.activeDay] || null;
  state.points = (data.points || []).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon))
    .map(p => ({
      name: String(p.name), lat: p.lat, lon: p.lon, attrs: p.attrs || {},
      // eldre lagring brukte «today» i stedet for dag-id
      day: p.day !== undefined ? p.day : (p.today !== false ? 1 : null),
      done: !!p.done, xp: Number(p.xp) || 0,
      sample: p.sample || null, site: p.site || null, // prøveregistrering og stedssjekk (field.js)
    }));
  state.keys = new Set((data.keys || []).map(String));
  if (data.stats) state.stats = { xp: 0, samples: 0, explored: false, ach: {}, ...data.stats };
  state.theme = data.theme === 'dark' ? 'dark' : 'light';
  state.seenVersion = data.seenVersion;
  state.planned = new Set((data.planned || []).map(Number).filter(id => state.days.some(d => d.id === id)));
  if (data.base && BASES[data.base]) { setBase(data.base); state.base = data.base; if (data.base !== 'sat') state.lastMapBase = data.base; }
}

// ================= Hjem =================
function setHome(lat, lon, name) {
  state.home = { name: name || 'Hjem', lat, lon };
  state.homes[state.activeDay] = state.home; // gjelder bare dagen som er valgt
  $('homeResults').replaceChildren();
  $('homeSearch').value = '';
  renderHome();
  invalidatePlan();
  toast(`Basecamp satt: ${state.home.name}`);
  checkAchievements();
}

function renderHome() {
  homeLayer.clearLayers();
  const h = state.home;
  const ht = $('homeTitle');
  if (ht) ht.textContent = state.days.length > 1 ? `Basecamp · ${dayName(state.activeDay)}` : 'Basecamp';
  $('homeEmpty').hidden = !!h;
  $('homeInfo').hidden = !h;
  if (!h) return;
  $('homeName').value = h.name;
  const icon = L.divIcon({ className: 'marker-wrap', html: `<div class="home-mark"><svg class="ic" viewBox="0 0 24 24">${ICONS.home}</svg></div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
  const m = L.marker([h.lat, h.lon], { icon, draggable: !state.plan, zIndexOffset: 1000 }).addTo(homeLayer);
  m.bindTooltip(() => el('span', null, `Basecamp: ${h.name}`), { direction: 'top', offset: [0, -40] });
  m.on('dragend', () => {
    const ll = m.getLatLng();
    h.lat = ll.lat; h.lon = ll.lng;
    invalidatePlan();
  });
}

$('homeName').addEventListener('input', () => {
  if (!state.home) return;
  state.home.name = $('homeName').value.trim() || 'Hjem';
  if (state.plan) renderPlan();
  renderOrigins();
  save();
});
$('homeClearBtn').onclick = () => { state.home = null; state.homes[state.activeDay] = null; renderHome(); invalidatePlan(); };
$('homeZoomBtn').onclick = () => state.home && flyMap([state.home.lat, state.home.lon], 15);
$('homePickBtn').onclick = () => setClickMode('home');
$('homeGeoBtn').onclick = () => {
  if (!navigator.geolocation) { setStatus('planStatus', 'Nettleseren støtter ikke posisjon.', true); return; }
  navigator.geolocation.getCurrentPosition(
    pos => { setHome(pos.coords.latitude, pos.coords.longitude, 'Min posisjon'); flyMap([pos.coords.latitude, pos.coords.longitude], 14); },
    err => setStatus('planStatus', `Fant ikke posisjon: ${err.message}`, true),
  );
};

async function searchPlaces(q) {
  const enc = encodeURIComponent(q);
  const [adr, sted] = await Promise.allSettled([
    fetch(`https://ws.geonorge.no/adresser/v1/sok?sok=${enc}&treffPerSide=5&utkoordsys=4258`).then(r => r.json()),
    fetch(`https://api.kartverket.no/stedsnavn/v1/navn?sok=${enc}&fuzzy=true&treffPerSide=5&utkoordsys=4258`).then(r => r.json()),
  ]);
  const out = [];
  if (adr.status === 'fulfilled') {
    for (const a of adr.value.adresser || []) {
      const p = a.representasjonspunkt;
      if (p) out.push({ name: `${a.adressetekst}, ${titleCase(a.poststed)}`, sub: `Adresse · ${titleCase(a.kommunenavn)}`, lat: p.lat, lon: p.lon });
    }
  }
  if (sted.status === 'fulfilled') {
    for (const n of sted.value.navn || []) {
      const p = n.representasjonspunkt;
      if (p) out.push({ name: n['skrivemåte'], sub: `${n.navneobjekttype} · ${n.kommuner?.[0]?.kommunenavn ?? ''}`, lat: p.nord, lon: p['øst'] });
    }
  }
  return out.filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lon));
}

async function doHomeSearch() {
  const q = $('homeSearch').value.trim();
  const ul = $('homeResults');
  if (q.length < 2) return;
  ul.replaceChildren(el('li', null, 'Søker …'));
  const res = await searchPlaces(q);
  ul.replaceChildren();
  if (!res.length) { ul.append(el('li', null, 'Ingen treff.')); return; }
  for (const r of res.slice(0, 8)) {
    const li = el('li', null, r.name);
    li.append(el('small', null, r.sub));
    li.onclick = () => { setHome(r.lat, r.lon, r.name); flyMap([r.lat, r.lon], 14); };
    ul.append(li);
  }
}
$('homeSearchBtn').onclick = doHomeSearch;
$('homeSearch').addEventListener('keydown', e => { if (e.key === 'Enter') doHomeSearch(); });

// ================= Prøvepunkter =================
// «Start oppdraget» blir «Fortsett oppdraget» når det allerede er tatt prøver denne dagen
function updateMakePlanLabel() {
  const lbl = $('makePlanLabel');
  if (!lbl) return;
  const today = state.points.filter(p => p.day === state.activeDay);
  const done = today.filter(p => p.done).length;
  const paused = !state.plan && state.planned.has(state.activeDay); // oppdraget er lagret, men ikke lastet inn
  const started = done > 0 || paused;
  lbl.textContent = started ? 'Fortsett oppdraget' : 'Start oppdraget';
  $('makePlanBtn').title = started ? `${done} av ${today.length} prøver er tatt i ${dayName(state.activeDay).toLowerCase()}` : '';
  // Tellere i fanelinjen: antall prøver i dag (Oppdrag) og framdrift (Dagsplan)
  const cm = $('tabCountMission'), cp = $('tabCountPlan');
  if (cm) { cm.hidden = !today.length; cm.textContent = String(today.length); }
  if (cp) {
    const show = today.length && (state.plan || state.planned.has(state.activeDay));
    cp.hidden = !show;
    cp.textContent = `${done}/${today.length}`;
    cp.classList.toggle('all', !!show && done === today.length);
  }
  // Lagret, men ikke lastet oppdrag: en tydelig knapp nederst på kartet, så man slipper å lete i Dagsplan
  let chip = $('resumeChip');
  if (!chip) {
    chip = el('button', 'fc-pill resume-chip');
    chip.id = 'resumeChip'; chip.type = 'button';
    chip.onclick = () => { chip.hidden = true; restoreActivePlan(); };
    document.body.append(chip);
  }
  chip.hidden = !paused;
  if (paused) {
    chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor" stroke="none"/></svg>';
    chip.append(`Fortsett oppdraget · ${done}/${today.length}`);
  }
}

// Kartnåler for prøvene (samme form som nåla i logoen). Spissen står på prøvepunktet.
const PIN_PATH = 'M15 38c0 0-12.5-11.2-12.5-22.5a12.5 12.5 0 0 1 25 0C27.5 26.8 15 38 15 38z';
function pinIcon(cls, letterText) {
  const inner = letterText
    ? `<circle class="hole" cx="15" cy="15.5" r="8"/><text class="lt" x="15" y="16">${letterText}</text>`
    : '<path class="chk" d="M10 15.5l3.4 3.4L20.5 12"/>';
  return L.divIcon({
    className: 'marker-wrap',
    html: `<div class="fpin ${cls}">${cls === 'next' ? '<span class="next-tag">Neste stopp</span>' : ''}<svg viewBox="0 0 30 40"><path class="body" d="${PIN_PATH}"/>${inner}</svg></div>`,
    iconSize: [30, 40], iconAnchor: [15, 39], popupAnchor: [0, -36], tooltipAnchor: [0, -30],
  });
}
function miniPinIcon(cls, day, done) {
  return L.divIcon({
    className: 'marker-wrap',
    html: `<div class="mpin ${cls}"><svg viewBox="0 0 30 40"><path class="body" d="${PIN_PATH}"/><circle class="hole" cx="15" cy="15.5" r="5.5"/></svg>${day ? `<span class="mpin-day${done ? ' done' : ''}">${day}</span>` : ''}</div>`,
    iconSize: [16, 21], iconAnchor: [8, 20], popupAnchor: [0, -18], tooltipAnchor: [0, -12],
  });
}

function renderPoints() {
  updateMakePlanLabel();
  setTimeout(renderStepper);
  setTimeout(() => { renderFieldCard(); keepAwake(); });
  pointLayer.clearLayers();
  const list = $('pointList');
  list.replaceChildren();
  const letters = state.plan?.letterOf || new Map();
  const nextRef = nextTarget()?.ref;

  state.points.forEach((p, i) => {
    const lt = letters.get(p);
    const inDay = p.day === state.activeDay;
    let icon;
    if (inDay && lt) {
      const cls = p.done ? 'done' : (p === nextRef ? 'next' : '');
      icon = pinIcon(cls, p.done ? null : lt);
    } else if (p.day != null && !inDay) {
      icon = miniPinIcon(p.done ? 'done' : 'off', dayShort(p.day), p.done);
    } else {
      icon = miniPinIcon(p.day == null ? 'off' : (p.done ? 'done' : ''));
    }
    const marker = L.marker([p.lat, p.lon], { icon, draggable: !state.plan || state.moving === p, // låst mens oppdraget pågår, med mindre man har valgt «Flytt»
      zIndexOffset: p === nextRef ? 500 : 0 }).addTo(pointLayer);
    // Navnet står til høyre for nålen (ikke over), så det ikke dekker «Neste stopp», ruten eller nabopunkter
    const big = icon.options.iconSize[0] >= 30;
    marker.bindTooltip(() => el('span', null, p.day != null && !inDay ? `${p.name} (${dayName(p.day)})` : p.name),
      { direction: 'right', offset: big ? [p === nextRef ? 20 : 14, 6] : [8, 0], className: 'pt-tip' });
    if (state.moving === p) setTimeout(() => marker.getElement()?.classList.add('moving'));
    marker.on('dragend', () => {
      const ll = marker.getLatLng();
      finishMove(p, ll.lat, ll.lng);
    });
    marker.bindPopup(() => pointPopup(p, i), { maxWidth: 260, minWidth: 228, className: 'pp-wrap' });

    const li = el('li', [inDay ? '' : 'off', p.done ? 'done' : ''].join(' ').trim());
    const cb = el('input');
    cb.type = 'checkbox';
    cb.checked = inDay;
    cb.title = `Med i ${dayName(state.activeDay)}`;
    cb.onchange = () => assignDay(p, cb.checked ? state.activeDay : null);
    const badge = el('span', `badge small${p.done ? ' done' : (lt ? '' : ' none')}`, p.done ? '' : (lt || '–'));
    if (p.done) badge.append(svgIcon('check'));
    const name = el('span', 'name', p.name);
    name.title = 'Vis i kartet';
    name.onclick = () => flyMap([p.lat, p.lon], Math.max(map.getZoom(), 14));
    const dayTag = p.day != null && !inDay ? el('span', 'day-tag', dayShort(p.day)) : null;
    if (dayTag) dayTag.title = `Planlagt ${dayName(p.day)}`;
    const actions = el('span', 'actions');
    const up = el('button', null, '▲'); up.title = 'Flytt opp';
    up.disabled = i === 0;
    up.onclick = () => { [state.points[i - 1], state.points[i]] = [state.points[i], state.points[i - 1]]; invalidatePlan(); };
    const down = el('button', null, '▼'); down.title = 'Flytt ned';
    down.disabled = i === state.points.length - 1;
    down.onclick = () => { [state.points[i + 1], state.points[i]] = [state.points[i], state.points[i + 1]]; invalidatePlan(); };
    const del = el('button', null, '✕'); del.title = 'Slett';
    del.onclick = () => removePoint(i);
    actions.append(up, down, del);
    li.append(cb, badge, name);
    if (dayTag) li.append(dayTag);
    li.append(actions);
    list.append(li);
  });

  const nToday = state.points.filter(p => p.day === state.activeDay).length;
  $('pointCount').textContent = state.points.length
    ? `${nToday} i ${dayName(state.activeDay)} · ${state.points.length} totalt` : 'Ingen punkter ennå';
  renderOrigins();
  renderDayBar();
  updateHud();
}

// Punktvindu: kompakt, med symboler og kort tekst under. Brukes på både PC og mobil.
const PI = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  minus: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>',
  plus: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3.5 16h17M7 19.5v-3.5M17 19.5v-3.5"/><circle cx="8" cy="13" r=".6"/><circle cx="16" cy="13" r=".6"/>',
  walk: '<circle cx="13.5" cy="4.2" r="2.1"/><path d="M12.6 8.4 11 14.6M11 14.6 9.2 18l-2.4 2.8M11 14.6l2.7 2.6.6 4M12.3 9.6l2.7 2.6 2.6.6M12.3 9.6 9.6 10.8 8 13.4"/>',
  nav: '<path d="M20.5 3.5 3.5 10.6l7 2.9 2.9 7z"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  map: '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  bike: '<circle cx="5.5" cy="17" r="3.5" stroke-width="1.6"/><circle cx="18.5" cy="17" r="3.5" stroke-width="1.6"/><path stroke-width="1.6" d="M5.5 17 9.4 10h6.2M5.5 17H12l3.6-7 2.9 7M12 17 9.4 10M7.9 7.6h2.9M9.4 10 9 7.6M15.6 10l-.7-2.6h2.3"/>',
  move: '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
};
const piSvg = k => `<svg class="pi" viewBox="0 0 24 24" aria-hidden="true">${PI[k]}</svg>`;
function pa(icon, label, cls = '') {
  const b = el('button', `pa ${cls}`);
  b.type = 'button';
  b.innerHTML = `${piSvg(icon)}<span>${label}</span>`;
  return b;
}
function pointPopup(p, i) {
  const div = el('div', 'ppop');
  const nameInput = el('input', 'pp-name');
  nameInput.value = p.name;
  nameInput.setAttribute('aria-label', 'Navn på punktet');
  nameInput.onchange = () => { p.name = nameInput.value.trim() || p.name; renderPoints(); if (state.plan) renderPlan(); save(); };
  div.append(nameInput);
  const attrs = Object.entries(p.attrs || {});
  if (attrs.length) div.append(el('div', 'pp-attrs', attrs.map(([k, v]) => `${k}: ${v}`).join(' · ')));
  const row = el('div', 'pp-row');
  if (state.plan?.letterOf.has(p)) {
    const done = pa(p.done ? 'undo' : 'check', p.done ? 'Angre' : 'Tatt', p.done ? '' : 'ok');
    done.onclick = () => { map.closePopup(); setDone(p, !p.done); };
    row.append(done);
  }
  const inDay = p.day === state.activeDay;
  const toggle = pa(inDay ? 'minus' : 'plus', inDay ? 'Ta ut' : 'Legg til');
  toggle.title = inDay ? `Fjern fra ${dayName(state.activeDay)}` : `Legg til i ${dayName(state.activeDay)}`;
  toggle.onclick = () => { map.closePopup(); assignDay(p, inDay ? null : state.activeDay); };
  const move = pa('move', 'Flytt');
  move.title = 'Dra punktet eller trykk i kartet der det skal stå';
  move.onclick = () => { map.closePopup(); startMove(p); };
  const del = pa('trash', 'Slett', 'danger');
  del.onclick = () => { map.closePopup(); removePoint(i); };
  row.append(toggle, move, del);
  div.append(row);
  // Posisjon kan skrives inn direkte (desimalgrader, «breddegrad, lengdegrad»)
  const pos = el('label', 'pp-pos');
  pos.append(el('span', null, 'Posisjon'));
  const posIn = el('input');
  posIn.inputMode = 'decimal';
  posIn.value = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;
  posIn.setAttribute('aria-label', 'Posisjon i desimalgrader');
  posIn.onchange = () => {
    const m = posIn.value.replace(/\s+/g, ' ').match(/(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)/);
    const lat = m && Number(m[1].replace(',', '.')), lon = m && Number(m[2].replace(',', '.'));
    if (!m || !(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) { posIn.classList.add('bad'); toast('Skriv posisjonen som «62.07123, 9.12345»', 'warn'); return; }
    map.closePopup();
    finishMove(p, lat, lon);
  };
  pos.append(posIn);
  div.append(pos);
  div.append(propertyBlock(p.lat, p.lon));
  const sc = window.siteCheckBlock?.(p); if (sc) div.append(sc);
  div.append(navChooser(p));
  return div;
}

// Flytt et punkt: dra det, eller trykk i kartet der det skal stå. I et pågående oppdrag lages ruten på nytt automatisk.
function startMove(p) {
  state.moving = p;
  renderPoints();
  map.getContainer().classList.add('picking');
  toast(`Dra ${p.name} eller trykk i kartet der det skal stå`, 'info');
}
function finishMove(p, lat, lon) {
  state.moving = null;
  map.getContainer().classList.remove('picking');
  if (Math.abs(p.lat - lat) < 1e-7 && Math.abs(p.lon - lon) < 1e-7) { renderPoints(); return; }
  const old = [p.lat, p.lon];
  p.lat = lat; p.lon = lon;
  refreshAfterEdit([p], `${p.name} er flyttet`);
  toast(`Flyttet ${fmtDist(haversine(old[0], old[1], lat, lon))}`, 'info', { label: 'Angre', fn: () => { [p.lat, p.lon] = old; refreshAfterEdit([p], `${p.name} er flyttet tilbake`); } });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.moving) { state.moving = null; map.getContainer().classList.remove('picking'); renderPoints(); }
});

// Velg navigasjon til punktet i Google Maps eller Apple Maps: bil, sykkel, til fots – eller bil til parkering
// kombinert med sykkel eller gange det siste stykket (to steg, ett for hver del av turen).
const NAV_MODES = {
  car: { label: 'Bil (og gå det siste stykket)', icons: ['car'] },
  carBike: { label: 'Bil + sykkel', icons: ['car', 'bike'] },
  bike: { label: 'Sykkel', icons: ['bike'] },
  walk: { label: 'Til fots', icons: ['walk'] },
};
const BIKE_KMH = 12;
// from = [lat, lon] for startpunkt (f.eks. parkeringen); uten from starter appen fra der du er nå
function appNavUrl(app, lat, lon, mode, from) {
  if (app === 'apple') {
    if (mode === 'bicycling') return `https://maps.apple.com/directions?${from ? `source=${from[0]},${from[1]}&` : ''}destination=${lat},${lon}&mode=cycling`;
    return `https://maps.apple.com/?${from ? `saddr=${from[0]},${from[1]}&` : ''}daddr=${lat},${lon}&dirflg=${mode === 'walking' ? 'w' : 'd'}`;
  }
  return `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from[0]},${from[1]}` : ''}&destination=${lat},${lon}&travelmode=${mode}`;
}
let lastNavMode = 'car';
function navChooser(p) {
  const stop = state.plan?.stops.find(s => s.ref === p);
  // Samme grense som kartet bruker for å tegne P og gangsti (15 m)
  const walk = stop && stop.kind === 'point' && stop.snapDist >= 15 ? walkInfo(stop) : null;
  const park = walk ? [state.plan.g.lat[stop.node], state.plan.g.lon[stop.node]] : null;
  let mode = lastNavMode === 'carBike' && !park ? 'car' : lastNavMode;
  const box = el('div', 'pp-nav');
  const head = el('div', 'pp-navhead');
  head.innerHTML = `${piSvg('nav')}<b>Naviger</b>`;
  const seg = el('div', 'pp-seg');
  const btns = {};
  for (const [k, m] of Object.entries(NAV_MODES)) {
    const b = el('button');
    // Alle punkter får de samme valgene; bil + sykkel er gråtonet når punktet ligger rett ved vegen
    if (k === 'carBike' && !park) { b.disabled = true; b.classList.add('na'); }
    b.type = 'button';
    b.innerHTML = m.icons.map(piSvg).join(m.icons.length > 1 ? '<i>+</i>' : '');
    b.title = b.disabled ? 'Punktet ligger ved vegen – kjør helt fram' : m.label; b.setAttribute('aria-label', m.label);
    if (m.icons.length > 1) b.classList.add('combo');
    b.onclick = () => { mode = k; lastNavMode = k; update(); };
    btns[k] = b;
    seg.append(b);
  }
  head.append(seg);
  const body = el('div', 'pp-navbody');
  const appRow = (lat, lon, m, from) => {
    const apps = el('div', 'pp-apps');
    const google = el('a', 'pp-app google'), apple = el('a', 'pp-app apple');
    google.innerHTML = `${piSvg('pin')}<span>Google Maps</span>`;
    apple.innerHTML = `${piSvg('map')}<span>Apple Maps</span>`;
    for (const a of [google, apple]) { a.target = '_blank'; a.rel = 'noopener'; }
    google.href = appNavUrl('google', lat, lon, m, from);
    apple.href = appNavUrl('apple', lat, lon, m, from);
    apps.append(google, apple);
    return apps;
  };
  const step = (n, icon, text) => {
    const d = el('div', 'pp-step');
    d.innerHTML = `<span class="pp-stepno">${n}</span>${piSvg(icon)}`;
    d.append(el('span', null, text));
    return d;
  };
  const update = () => {
    for (const [k, b] of Object.entries(btns)) b.classList.toggle('on', k === mode);
    body.replaceChildren();
    if (mode === 'carBike') {
      const mins = Math.max(1, Math.round(walk.len / (BIKE_KMH / 3.6) / 60));
      body.append(step(1, 'car', 'Kjør til parkering'), appRow(park[0], park[1], 'driving'),
        step(2, 'bike', `Sykle ${fmtDist(walk.len)} (ca. ${mins} min) fra parkering`), appRow(p.lat, p.lon, 'bicycling', park));
    } else if (mode === 'car' && park) {
      const mins = Math.max(1, Math.round(walk.time / 60));
      body.append(step(1, 'car', 'Kjør til parkering'), appRow(park[0], park[1], 'driving'),
        step(2, 'walk', `Gå ${fmtDist(walk.len)} (ca. ${mins} min) fra parkering`), appRow(p.lat, p.lon, 'walking', park));
    } else if (mode === 'car') {
      body.append(appRow(p.lat, p.lon, 'driving'), el('div', 'pp-note', stop ? 'Helt fram – punktet ligger ved vegen' : 'Helt fram'));
    } else if (mode === 'bike') {
      body.append(appRow(p.lat, p.lon, 'bicycling'), el('div', 'pp-note', 'Sykkel helt fram'));
    } else {
      body.append(appRow(p.lat, p.lon, 'walking'), el('div', 'pp-note', 'Til fots helt fram'));
    }
  };
  update();
  box.append(head, body);
  return box;
}

// Når oppdraget er startet, er dagens punkter låst. Flere punkter krever et bevisst valg.
function missionLocked() { return !!state.plan && !state.unlockAdd; }
function askUnlockAdd() {
  if (!missionLocked()) return true;
  if (!confirm('Oppdraget er startet, og dagens punkter er låst.\n\nVil du likevel legge til flere punkter? Dagsplanen må da lages på nytt.')) return false;
  state.unlockAdd = true;
  updateAddBtn();
  return true;
}
function updateAddBtn() {
  const btn = $('addModeBtn');
  const locked = missionLocked();
  btn.classList.toggle('locked', locked);
  btn.title = locked ? 'Oppdraget er startet – klikk for å velge å legge til flere punkter' : '';
}
$('addModeBtn').onclick = () => {
  if (state.clickMode !== 'add' && !askUnlockAdd()) return;
  setClickMode('add');
};
$('selectAllBtn').onclick = () => {
  // «Alle» tar bare med punkter som ikke er tatt og ikke ligger i en annen dag
  state.points.forEach(p => { if (p.day == null && !p.done) p.day = state.activeDay; });
  invalidatePlan();
};
$('selectNoneBtn').onclick = () => {
  state.points.forEach(p => { if (p.day === state.activeDay) p.day = null; });
  invalidatePlan();
};
$('clearPointsBtn').onclick = () => {
  const nReg = state.points.filter(p => p.sample).length;
  if (state.points.length && !confirm(`Slette alle prøvepunkter?${nReg ? `\n\n${nReg} har registrerte prøver. Eksporter dem først under Verktøy → Felt.` : ''}`)) return;
  state.points = [];
  invalidatePlan();
};

function splitCsvLine(line, d) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
    } else if (c === '"') q = true;
    else if (c === d) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim());
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error('CSV-filen har ingen datarader.');
  const head = lines[0];
  const delim = [';', '\t', ','].reduce((best, d) => (head.split(d).length > head.split(best).length ? d : best), ';');
  const cols = splitCsvLine(head, delim);
  const norm = cols.map(c => c.toLowerCase().replace(/[^a-z0-9æøå]/g, ''));
  const find = names => norm.findIndex(c => names.includes(c));

  const iName = find(['id', 'navn', 'name', 'prøve', 'prove', 'prøvenr', 'provenr', 'sample', 'sampleid', 'punkt', 'stasjon']);
  const iLat = find(['lat', 'latitude', 'breddegrad']);
  const iLon = find(['lon', 'lng', 'long', 'longitude', 'lengdegrad']);
  const iE = find(['øst', 'ost', 'east', 'easting', 'x', 'e', 'utmøst', 'utmost']);
  const iN = find(['nord', 'north', 'northing', 'y', 'n', 'utmnord']);
  const num = s => parseFloat(String(s).replace(',', '.'));
  const crs = $('crsSelect').value;

  const pts = [];
  for (let r = 1; r < lines.length; r++) {
    const v = splitCsvLine(lines[r], delim);
    let lat, lon;
    if (iLat >= 0 && iLon >= 0) {
      lat = num(v[iLat]); lon = num(v[iLon]);
    } else if (iE >= 0 && iN >= 0) {
      const e = num(v[iE]), n = num(v[iN]);
      if (Math.abs(e) <= 180 && Math.abs(n) <= 90) { lon = e; lat = n; } else {
        [lon, lat] = proj4(`EPSG:${crs === 'auto' ? '25833' : crs}`, 'EPSG:4326', [e, n]);
      }
    } else {
      throw new Error('Fant ikke koordinatkolonner (lat/lon eller øst/nord).');
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const attrs = {};
    cols.forEach((c, k) => { if (![iName, iLat, iLon, iE, iN].includes(k) && v[k]) attrs[c] = v[k]; });
    pts.push({ name: iName >= 0 && v[iName] ? v[iName] : `P${pts.length + 1}`, lat, lon, attrs, day: state.activeDay });
  }
  return pts;
}

function parseGeojson(text) {
  const gj = JSON.parse(text);
  const feats = gj.type === 'FeatureCollection' ? gj.features : [gj];
  return feats
    .filter(f => f?.geometry?.type === 'Point')
    .map((f, i) => {
      const props = { ...(f.properties || {}) };
      const nameKey = ['navn', 'name', 'id', 'prøve', 'sample'].find(k => props[k] != null);
      const name = nameKey ? String(props[nameKey]) : `P${i + 1}`;
      if (nameKey) delete props[nameKey];
      return { name, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], attrs: props, day: state.activeDay };
    });
}

// ================= Shapefil (punktlag) =================
// Leses enten som .zip eller som valgte enkeltfiler (.shp + .dbf, gjerne .prj og .cpg). Bare punkter tas med.
async function unzipFiles(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Zip-filen kunne ikke leses.');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = {};
  for (let k = 0; k < count; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (!/\.(shp|dbf|prj|cpg)$/i.test(name) || name.includes('__MACOSX')) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const data = buf.subarray(start, start + csize);
    let bytes;
    if (method === 0) bytes = data;
    else if (method === 8) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Nettleseren kan ikke pakke ut zip – velg filene .shp, .dbf og .prj direkte.');
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    } else continue;
    out[name] = bytes;
  }
  return out;
}

function readShpPoints(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const shapeType = dv.getInt32(32, true);
  if (![1, 11, 21, 8, 18, 28].includes(shapeType)) throw new Error('Shapefilen er ikke et punktlag (fant linje- eller flatelag).');
  const recs = [];
  let o = 100;
  while (o + 12 <= bytes.byteLength) {
    const len = dv.getInt32(o + 4, false) * 2;
    const t = dv.getInt32(o + 8, true);
    const c = o + 12;
    if (t === 0) recs.push([]);
    else if (t === 1 || t === 11 || t === 21) recs.push([[dv.getFloat64(c, true), dv.getFloat64(c + 8, true)]]);
    else if (t === 8 || t === 18 || t === 28) {
      const n = dv.getInt32(c + 32, true);
      const pts = [];
      for (let i = 0; i < n; i++) pts.push([dv.getFloat64(c + 36 + i * 16, true), dv.getFloat64(c + 44 + i * 16, true)]);
      recs.push(pts);
    } else recs.push([]);
    o += 8 + len;
  }
  return recs;
}

function readDbf(bytes, cpg) {
  if (!bytes) return [];
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = dv.getUint32(4, true), headLen = dv.getUint16(8, true), recLen = dv.getUint16(10, true);
  const fields = [];
  for (let o = 32; o < headLen - 1 && bytes[o] !== 0x0d; o += 32) {
    let name = '';
    for (let i = 0; i < 11 && bytes[o + i]; i++) name += String.fromCharCode(bytes[o + i]);
    fields.push({ name, type: String.fromCharCode(bytes[o + 11]), len: bytes[o + 16] });
  }
  const enc = /utf-?8/i.test(cpg || '') ? 'utf-8' : (cpg ? 'windows-1252' : null);
  const decode = b => {
    if (enc) return new TextDecoder(enc).decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
  };
  const rows = [];
  for (let r = 0; r < n; r++) {
    let o = headLen + r * recLen + 1;
    const row = {};
    for (const f of fields) {
      const raw = decode(bytes.subarray(o, o + f.len)).trim();
      o += f.len;
      if (raw === '') continue;
      row[f.name] = (f.type === 'N' || f.type === 'F') && raw !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
    }
    rows.push(row);
  }
  return rows;
}

function shpProjection(prj, sample) {
  if (prj) {
    const m = prj.match(/UTM[_ ]?zone[_ ]?(\d{2})/i) || prj.match(/UTM\s*(\d{2})N/i);
    if (m && /ETRS|EUREF|GRS[_ ]?1980|WGS[_ ]?1984/i.test(prj)) return { from: `+proj=utm +zone=${m[1]} +ellps=GRS80 +units=m +no_defs`, label: `UTM ${m[1]}` };
    if (/^GEOGCS/i.test(prj.trim())) return { from: null, label: 'grader' };
    try { proj4(prj, 'EPSG:4326', [0, 0]); return { from: prj, label: 'fra .prj' }; } catch { /* faller tilbake under */ }
  }
  const [x, y] = sample || [0, 0];
  if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return { from: null, label: 'grader (antatt)' };
  return { from: 'EPSG:25833', label: 'UTM 33 (antatt – .prj manglet)', guessed: true };
}

async function parseShapefile(files) {
  const by = ext => Object.keys(files).find(k => k.toLowerCase().endsWith(ext));
  const shpKey = by('.shp');
  if (!shpKey) throw new Error('Fant ingen .shp-fil. Velg .shp sammen med .dbf og .prj, eller en .zip.');
  const base = shpKey.slice(0, -4).toLowerCase();
  const pick = ext => files[Object.keys(files).find(k => k.toLowerCase() === base + ext)] || files[by(ext)];
  const text = b => (b ? new TextDecoder().decode(b) : '');
  const recs = readShpPoints(pick('.shp'));
  const rows = readDbf(pick('.dbf'), text(pick('.cpg')));
  const firstPt = recs.find(r => r.length)?.[0];
  const proj = shpProjection(text(pick('.prj')), firstPt);
  const pts = [];
  recs.forEach((coords, i) => {
    coords.forEach((c, j) => {
      const [lon, lat] = proj.from ? proj4(proj.from, 'EPSG:4326', c) : c;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const props = { ...(rows[i] || {}) };
      const nameKey = Object.keys(props).find(k => ['navn', 'name', 'id', 'prove', 'prøve', 'provenr', 'prøvenr', 'sample', 'stasjon'].includes(k.toLowerCase()));
      let name = nameKey ? String(props[nameKey]) : `P${state.points.length + pts.length + 1}`;
      if (nameKey) delete props[nameKey];
      if (coords.length > 1) name += `-${j + 1}`;
      pts.push({ name, lat, lon, attrs: props, day: state.activeDay });
    });
  });
  return { pts, proj };
}

$('fileInput').addEventListener('change', async e => {
  const list = [...e.target.files];
  e.target.value = '';
  if (!list.length) return;
  if (!askUnlockAdd()) return;
  try {
    let pts, note = '';
    const shpLike = list.filter(f => /\.(zip|shp|dbf|prj|cpg|shx)$/i.test(f.name));
    if (shpLike.length) {
      let files = {};
      for (const f of shpLike) {
        if (/\.zip$/i.test(f.name)) Object.assign(files, await unzipFiles(f));
        else files[f.name] = new Uint8Array(await f.arrayBuffer());
      }
      const res = await parseShapefile(files);
      pts = res.pts;
      note = ` (koordinater: ${res.proj.label})`;
      if (res.proj.guessed) toast('Fant ingen .prj-fil – antok EUREF89 UTM 33. Sjekk at punktene havner riktig.', 'warn');
    } else {
      const file = list[0];
      const text = await file.text();
      pts = /\.(geo)?json$/i.test(file.name) ? parseGeojson(text) : parseCsv(text);
    }
    if (!pts.length) throw new Error('Ingen gyldige punkter funnet.');
    state.points.push(...pts);
    invalidatePlan();
    fitAll();
    setStatus('planStatus', `${pts.length} prøvepunkter importert${note}.`);
    toast(`${pts.length} prøvepunkter importert`);
  } catch (err) {
    setStatus('planStatus', `Import feilet: ${err.message}`, true);
  }
});

function fitAll() {
  const ll = state.points.map(p => [p.lat, p.lon]);
  if (state.home) ll.push([state.home.lat, state.home.lon]);
  if (ll.length) fitMap(L.latLngBounds(ll), { maxZoom: 15 });
}

// ================= NVDB-vegnett =================
function onewayDir(felt) {
  if (!Array.isArray(felt) || !felt.length) return 0;
  const nums = felt.map(f => parseInt(f, 10)).filter(n => !Number.isNaN(n));
  if (!nums.length) return 0;
  if (nums.every(n => n % 2 === 1)) return 1;   // kun odde felt: med metreringsretning
  if (nums.every(n => n % 2 === 0)) return -1;  // kun like felt: mot metreringsretning
  return 0;
}

function parseSegment(o) {
  const wkt = o.geometri?.wkt;
  const m = wkt && wkt.match(/\(([^()]+)\)/);
  if (!m) return null;
  // NVDB returnerer WKT i EPSG:4326 med akserekkefølge lat lon
  const coords = m[1].split(',').map(p => {
    const [lat, lon] = p.trim().split(/\s+/).map(Number);
    return [lat, lon];
  });
  if (coords.length < 2) return null;
  const vs = o.vegsystemreferanse?.vegsystem || {};
  return {
    id: o.kortform,
    start: String(o.startnode),
    end: String(o.sluttnode),
    coords,
    typeVeg: o.typeVeg_sosi || 'annet',
    kat: vs.vegkategori || '',
    nummer: vs.nummer ?? '',
    navn: o.adresse?.navn || '',
    oneway: onewayDir(o.feltoversikt),
    vls: o.veglenkesekvensid,
    p0: o.startposisjon,
    p1: o.sluttposisjon,
  };
}

function barrierCat(fn, type) {
  if (fn === 'Låst sperring' || (!fn && type === 'Låst bom')) return 'locked';
  if (fn === 'Fjernstyrt sperring') return 'remote';
  if (fn === 'Betalingssperre') return 'toll';
  if (fn === 'Ulåst Sperring') return 'open';
  return 'blocked'; // trafikkavviser, bussluse og ukjent
}

function parseBarrier(o) {
  const m = o.geometri?.wkt?.match(/\(([^()]+)\)/);
  if (!m) return null;
  const [lat, lon] = m[1].trim().split(/\s+/).map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const prop = name => o.egenskaper?.find(e => e.navn === name)?.verdi;
  const fn = prop('Funksjon') || '', type = prop('Type') || '';
  const st = o.lokasjon?.stedfestinger?.[0];
  return {
    id: String(o.id), lat, lon, type, fn, cat: barrierCat(fn, type),
    note: prop('Merknad') || '', owner: prop('Eier') || '', closedDays: prop('Stengt ukedag') || '',
    vls: st?.veglenkesekvensid, pos: st?.relativPosisjon,
    road: o.lokasjon?.vegsystemreferanser?.[0]?.kortform || '', addr: o.lokasjon?.adresser?.[0]?.navn || '',
  };
}

// NVDB svarer av og til med midlertidige feil (500/502/503/429) eller tidsavbrudd.
// Da prøves samme side på nytt opptil 3 ganger med økende pause før vi gir opp.
async function nvdbFetch(url, what) {
  const waits = [800, 2000, 4500];
  let lastErr;
  for (let attempt = 0; attempt <= waits.length; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'X-Client': X_CLIENT, Accept: 'application/json' } });
      if (res.ok) return res;
      lastErr = new Error(`NVDB svarte ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`);
      if (![429, 500, 502, 503, 504].includes(res.status)) throw lastErr;
    } catch (err) {
      lastErr = err;
      if (err.message?.startsWith('NVDB svarte 4') && !err.message.includes('429')) throw err;
    }
    if (attempt < waits.length) {
      $('busyText').textContent = `NVDB svarer tregt – prøver igjen (${attempt + 1}/${waits.length}) …`;
      await new Promise(r => setTimeout(r, waits[attempt]));
    }
  }
  throw new Error(`Fikk ikke hentet ${what} fra Statens vegvesen (NVDB). Tjenesten har trolig en midlertidig feil – prøv igjen om litt. (${lastErr?.message || 'ukjent feil'})`);
}

async function fetchBarriers(bounds) {
  const params = new URLSearchParams({
    kartutsnitt: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].map(v => v.toFixed(6)).join(','),
    srid: '4326',
    inkluder: 'egenskaper,lokasjon,geometri',
    antall: String(PAGE_SIZE),
  });
  let totalB = 0, fetchedB = 0;
  for (;;) {
    sub(fetchedB / (totalB || 1), `Henter bommer fra NVDB … (${state.barriers.size})`);
    const res = await nvdbFetch(`${NVDB_OBJ_URL}/${BARRIER_TYPE}?${params}`, 'bommer');
    const json = await res.json();
    for (const o of json.objekter || []) {
      const b = parseBarrier(o);
      if (b) state.barriers.set(b.id, b);
    }
    const meta = json.metadata || {};
    totalB = totalB || meta.antall || 0;
    fetchedB += meta.returnert ?? (json.objekter || []).length;
    if (!meta.neste || (meta.returnert ?? 0) < PAGE_SIZE) break;
    params.set('start', meta.neste.start);
  }
}

// ===== Mulige stengte veger (NVDB): værutsatt/vinterstengt veg (107) og periodevis vegstengning (485) =====
const CLOSURE_TYPES = [107, 485];
const mmdd = d => (d.getMonth() + 1) * 100 + d.getDate();
const parseMmdd = v => { const m = String(v || '').match(/(\d{1,2})-(\d{1,2})$/); return m ? +m[1] * 100 + +m[2] : null; };
const fmtMmdd = n => `${n % 100}.${Math.floor(n / 100)}.`;
const inSeason = (today, a, b) => (a <= b ? today >= a && today <= b : today >= a || today <= b);
function parseClosure(o, type) {
  const prop = name => o.egenskaper?.find(e => e.navn === name)?.verdi;
  const stretches = (o.lokasjon?.stedfestinger || [])
    .filter(s => s.veglenkesekvensid != null && s.startposisjon != null)
    .map(s => ({ vls: s.veglenkesekvensid, a: Math.min(s.startposisjon, s.sluttposisjon), b: Math.max(s.startposisjon, s.sluttposisjon) }));
  if (!stretches.length) return null;
  const now = new Date(), today = mmdd(now);
  const c = { id: String(o.id), type, stretches, name: '', level: null, title: '', text: '' };
  if (type === 107) {
    c.name = prop('Navn') || [prop('Sted, fra'), prop('Sted, til')].filter(Boolean).join(' – ') || 'Værutsatt veg';
    const from = parseMmdd(prop('Vinterstengt, fra dato')), to = parseMmdd(prop('Vinterstengt, til dato'));
    if (from && to && inSeason(today, from, to)) {
      c.level = 'stop'; c.title = 'Vinterstengt';
      c.text = `${c.name} er normalt vinterstengt fra ${fmtMmdd(from)} til ${fmtMmdd(to)} – sjekk om vegen er åpnet.`;
    } else if (from && to) {
      const doy = m => Math.round((new Date(2026, Math.floor(m / 100) - 1, m % 100) - new Date(2026, 0, 1)) / 864e5);
      if ((doy(from) - doy(today) + 365) % 365 <= 30) {
        c.level = 'check'; c.title = 'Stenges snart';
        c.text = `${c.name} vinterstenges normalt fra ${fmtMmdd(from)} – sjekk at vegen er åpen.`;
      }
    } else if (today >= 1015 || today <= 515) {
      c.level = 'check'; c.title = 'Værutsatt';
      c.text = `${c.name} er værutsatt og kan stenges eller ha kolonnekjøring ved uvær. Sjekk vegmeldinger før avreise.`;
    }
  } else {
    c.name = prop('Stedsangivelse') || 'Vegstrekning';
    const d0 = prop('Stengt fra dato'), d1 = prop('Stengt til dato');
    const t0 = prop('Stengt fra klokkeslett'), t1 = prop('Stengt til klokkeslett');
    const iso = now.toISOString().slice(0, 10);
    const soon = new Date(now); soon.setDate(soon.getDate() + 30);
    const clock = v => (v == null ? '' : `${String(Math.floor(v / 100)).padStart(2, '0')}:${String(v % 100).padStart(2, '0')}`);
    const hours = t0 != null && t1 != null ? ` (kl. ${clock(t0)}–${clock(t1)})` : '';
    if (d1 && d1 < iso) return null; // gammel stengning
    if (!d0 || d0 <= iso) {
      c.level = 'stop'; c.title = 'Stengt';
      c.text = `${c.name}: periodevis stengt${d1 ? ` til ${d1.split('-').reverse().join('.')}` : ''}${hours}${prop('Skredtype') ? ` – skredfare (${String(prop('Skredtype')).toLowerCase()})` : ''}.`;
    } else if (d0 <= soon.toISOString().slice(0, 10)) {
      c.level = 'check'; c.title = 'Stenges';
      c.text = `${c.name} stenges fra ${d0.split('-').reverse().join('.')}${hours}.`;
    }
  }
  return c.level ? c : null;
}
async function fetchClosures(bounds) {
  for (const type of CLOSURE_TYPES) {
    const params = new URLSearchParams({
      kartutsnitt: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].map(v => v.toFixed(6)).join(','),
      srid: '4326', inkluder: 'egenskaper,lokasjon', antall: String(PAGE_SIZE),
    });
    for (let guard = 0; guard < 20; guard++) {
      const res = await nvdbFetch(`${NVDB_OBJ_URL}/${type}?${params}`, 'stengte veger');
      const json = await res.json();
      for (const o of json.objekter || []) {
        const c = parseClosure(o, type);
        if (c) state.closures.set(c.id, c);
      }
      const meta = json.metadata || {};
      if (!meta.neste || (meta.returnert ?? 0) < PAGE_SIZE) break;
      params.set('start', meta.neste.start);
    }
  }
  closureIndex = null;
}
let closureIndex = null; // veglenkesekvens -> stengninger
function closuresOnVls(vls) {
  if (!closureIndex) {
    closureIndex = new Map();
    for (const c of state.closures.values()) for (const s of c.stretches) {
      if (!closureIndex.has(s.vls)) closureIndex.set(s.vls, []);
      closureIndex.get(s.vls).push({ c, a: s.a, b: s.b });
    }
  }
  return closureIndex.get(vls) || [];
}

// Alt langs en etappe som krever oppmerksomhet: bommer og mulige stengte veger.
// level: 'stop' (trolig stengt) eller 'check' (sjekk før du kjører). i0–i1 er den berørte delen av ruten (indekser i koordinatene).
function legAlerts(plan, k) {
  const leg = plan.legs[k];
  if (!leg?.arcs?.length) return [];
  const { g } = plan;
  const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
  const n = leg.arcs.length;
  const out = [];
  const idxAt = at => { let acc = 0, i = 0; while (i < n && acc + 0.01 < at) acc += g.wLen[leg.arcs[i++]]; return i; };
  for (const x of leg.barriers || []) {
    const b = x.b;
    let level = null;
    if (x.status === 'avoid') level = 'stop';
    else if (x.status === 'pass' && b.cat !== 'toll' && !state.keys.has(b.id)) level = 'check';
    if (!level) continue;
    const adv = barrierAdvice(leg, x, from, to);
    const i = idxAt(x.at);
    out.push({
      kind: 'barrier', level, b, x, at: x.at, lat: b.lat, lon: b.lon,
      i0: adv.inbound ? i : 0, i1: adv.inbound ? n : i,
      title: level === 'stop' ? 'Låst bom' : 'Bom',
      text: level === 'stop' ? adv.text : `${BARRIER_CAT[b.cat].label}${b.addr ? ` ved ${b.addr}` : ''}. Grunneier må muligens varsles.`,
    });
  }
  if (state.closures.size) {
    const hit = new Map();
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const a = leg.arcs[i];
      const seg = g.segs[g.segIdx[a]];
      if (seg?.vls != null) {
        const lo = Math.min(seg.p0 ?? 0, seg.p1 ?? 1), hi = Math.max(seg.p0 ?? 0, seg.p1 ?? 1);
        for (const s of closuresOnVls(seg.vls)) {
          if (Math.max(lo, s.a) >= Math.min(hi, s.b)) continue;
          const h = hit.get(s.c.id);
          if (h) h.i1 = i + 1; else hit.set(s.c.id, { c: s.c, i0: i, i1: i + 1, at: acc });
        }
      }
      acc += g.wLen[a];
    }
    for (const h of hit.values()) {
      const [lat, lon] = [g.lat[g.src[leg.arcs[h.i0]]], g.lon[g.src[leg.arcs[h.i0]]]];
      out.push({ kind: 'closure', level: h.c.level, c: h.c, at: h.at, lat, lon, i0: h.i0, i1: h.i1, title: h.c.title, text: h.c.text });
    }
  }
  return out.sort((p, q) => p.at - q.at);
}
const planAlerts = plan => (plan?.legs || []).flatMap((_, k) => legAlerts(plan, k).map(a => ({ ...a, k })));

function roadClass(s) {
  if (FERRY_TYPES.has(s.typeVeg)) return 'FERJE';
  if (GS_TYPES.has(s.typeVeg)) return 'GS';
  if (s.typeVeg === 'traktorveg' || s.typeVeg === 'sti') return 'STI';
  return ROAD_CLASSES[s.kat] ? s.kat : 'X';
}

async function fetchNetwork(bounds) {
  const w = bounds.getWest(), s = bounds.getSouth(), e = bounds.getEast(), n = bounds.getNorth();
  const areaKm2 = (haversine(s, w, s, e) / 1000) * (haversine(s, w, n, w) / 1000);
  if (areaKm2 > MAX_AREA_KM2 && !confirm(`Området er ca. ${Math.round(areaKm2)} km². Det kan ta lang tid å hente vegnettet. Fortsette?`)) return false;

  const params = new URLSearchParams({
    kartutsnitt: [w, s, e, n].map(v => v.toFixed(6)).join(','),
    srid: '4326',
    detaljniva: 'VT,VTKB',
    antall: String(PAGE_SIZE),
  });
  let added = 0, page = 0, total = 0, fetched = 0;
  stage(2, 45);
  for (;;) {
    page++;
    sub(total ? fetched / total : 1 - Math.exp(-page / 6), `Henter vegnett fra NVDB … (${added.toLocaleString('nb-NO')} vegbiter)`);
    const res = await nvdbFetch(`${NVDB_URL}?${params}`, 'vegnettet');
    const json = await res.json();
    for (const o of json.objekter || []) {
      const seg = parseSegment(o);
      if (seg && !state.segments.has(seg.id)) { state.segments.set(seg.id, seg); added++; }
    }
    const meta = json.metadata || {};
    total = total || meta.antall || 0;
    fetched += meta.returnert ?? (json.objekter || []).length;
    if (!meta.neste || (meta.returnert ?? 0) < PAGE_SIZE) break;
    params.set('start', meta.neste.start);
  }
  stage(45, 55);
  bounds.noBarriers = false;
  try {
    await fetchBarriers(bounds);
  } catch (err) {
    bounds.noBarriers = true; // prøves på nytt neste gang, og dagsplanen varsler
    toast(`Fant ikke bomdata: ${err.message}`, 'warn');
  }
  try {
    sub(0.9, 'Sjekker stengte og værutsatte veger …');
    await fetchClosures(bounds);
  } catch { /* stengningsdata er en bonus – planen virker uten */ }
  state.loaded.push(bounds);
  state.graphs = {};
  drawNetwork();
  drawBarriers();
  setStatus('netStatus', `${state.segments.size.toLocaleString('nb-NO')} vegsegmenter og ${state.barriers.size} bommer lastet (${added.toLocaleString('nb-NO')} nye vegbiter).`);
  return true;
}

const hasBarrierData = bounds => state.loaded.some(lb => !lb.noBarriers && lb.contains(bounds));
async function ensureNetwork(bounds) {
  if (hasBarrierData(bounds)) return;
  await fetchNetwork(bounds);
}

function loadArea(bounds) {
  return withBusy('Henter vegnett fra NVDB …', async () => {
    try { await fetchNetwork(bounds); } catch (err) { setStatus('netStatus', `Feil ved henting: ${err.message}`, true); }
  });
}
$('loadViewBtn').onclick = () => loadArea(map.getBounds());
$('loadPointsBtn').onclick = () => {
  const ll = state.points.map(p => [p.lat, p.lon]);
  if (state.home) ll.push([state.home.lat, state.home.lon]);
  if (!ll.length) { setStatus('netStatus', 'Legg inn Hjem eller prøvepunkter først.', true); return; }
  loadArea(padBounds(L.latLngBounds(ll), Math.max(0, Number($('bufferInput').value) || 0)));
};

function drawNetwork() {
  roadLayer.clearLayers();
  const profile = PROFILES[$('profileSelect').value];
  const groups = {};
  for (const s of state.segments.values()) {
    const key = profile.allow(s) ? roadClass(s) : 'OFF';
    (groups[key] ||= []).push(s.coords);
  }
  for (const [key, lines] of Object.entries(groups)) {
    const off = key === 'OFF';
    L.polyline(lines, {
      color: off ? '#9aa5b1' : ROAD_CLASSES[key].color, weight: off ? 1 : 2, opacity: off ? 0.5 : 0.8, interactive: false,
    }).addTo(roadLayer);
  }
}

// ================= Graf og algoritmer =================
function getGraph(key) {
  return (state.graphs[key] ||= buildGraph([...state.segments.values()], PROFILES[key]));
}

function buildGraph(segments, profile) {
  const nodeIndex = new Map();
  const lat = [], lon = [];
  const addNode = (la, lo) => { lat.push(la); lon.push(lo); return lat.length - 1; };
  const endNode = (id, la, lo) => {
    let i = nodeIndex.get(id);
    if (i === undefined) { i = addNode(la, lo); nodeIndex.set(id, i); }
    return i;
  };
  const aFrom = [], aTo = [], aLen = [], aTime = [], aSeg = [];
  const push = (u, v, d, t, si) => { aFrom.push(u); aTo.push(v); aLen.push(d); aTime.push(t); aSeg.push(si); };

  segments.forEach((s, si) => {
    if (!profile.allow(s)) return;
    const c = s.coords, n = c.length;
    const ids = new Array(n);
    ids[0] = endNode(s.start, c[0][0], c[0][1]);
    ids[n - 1] = endNode(s.end, c[n - 1][0], c[n - 1][1]);
    for (let k = 1; k < n - 1; k++) ids[k] = addNode(c[k][0], c[k][1]);
    const v = profile.speed(s) / 3.6;
    const dir = profile.oneway ? s.oneway : 0;
    for (let k = 0; k < n - 1; k++) {
      const d = haversine(c[k][0], c[k][1], c[k + 1][0], c[k + 1][1]);
      if (dir >= 0) push(ids[k], ids[k + 1], d, d / v, si);
      if (dir <= 0) push(ids[k + 1], ids[k], d, d / v, si);
    }
  });

  const N = lat.length, M = aFrom.length;
  const off = new Int32Array(N + 1);
  for (let a = 0; a < M; a++) off[aFrom[a] + 1]++;
  for (let i = 0; i < N; i++) off[i + 1] += off[i];
  const fill = off.slice(0, N);
  const src = new Int32Array(M), tgt = new Int32Array(M), segIdx = new Int32Array(M);
  const wLen = new Float64Array(M), wTime = new Float64Array(M);
  for (let a = 0; a < M; a++) {
    const p = fill[aFrom[a]]++;
    src[p] = aFrom[a]; tgt[p] = aTo[a]; wLen[p] = aLen[a]; wTime[p] = aTime[a]; segIdx[p] = aSeg[a];
  }

  // Største sammenhengende delnett (urettet) via union-find
  const parent = new Int32Array(N).map((_, i) => i);
  const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (let a = 0; a < M; a++) { const r1 = find(src[a]), r2 = find(tgt[a]); if (r1 !== r2) parent[r1] = r2; }
  const comp = new Int32Array(N), size = new Map();
  for (let i = 0; i < N; i++) { comp[i] = find(i); size.set(comp[i], (size.get(comp[i]) || 0) + 1); }
  let mainComp = -1, best = 0;
  for (const [c, n] of size) if (n > best) { best = n; mainComp = c; }

  // Knytt hver bom til nærmeste lenke på samme veglenkesekvens (begge kjøreretninger)
  const barrierList = [...state.barriers.values()];
  const barrierArc = new Int32Array(M).fill(-1);
  if (barrierList.length) {
    const segByVls = new Map();
    segments.forEach((s, si) => {
      if (s.vls == null) return;
      if (!segByVls.has(s.vls)) segByVls.set(s.vls, []);
      segByVls.get(s.vls).push(si);
    });
    const want = new Map();
    barrierList.forEach((b, bi) => {
      for (const si of segByVls.get(b.vls) || []) {
        const s = segments[si];
        if (b.pos >= Math.min(s.p0, s.p1) - 1e-9 && b.pos <= Math.max(s.p0, s.p1) + 1e-9) {
          if (!want.has(si)) want.set(si, []);
          want.get(si).push(bi);
        }
      }
    });
    const bestD = new Float64Array(barrierList.length).fill(Infinity);
    const bestArc = new Int32Array(barrierList.length).fill(-1);
    for (let a = 0; a < M; a++) {
      const list = want.get(segIdx[a]);
      if (!list) continue;
      for (const bi of list) {
        const b = barrierList[bi];
        const d = pointSegDist(b.lat, b.lon, lat[src[a]], lon[src[a]], lat[tgt[a]], lon[tgt[a]]);
        if (d < bestD[bi]) { bestD[bi] = d; bestArc[bi] = a; }
      }
    }
    bestArc.forEach((a, bi) => {
      if (a < 0) return;
      barrierArc[a] = bi;
      for (let r = off[tgt[a]]; r < off[tgt[a] + 1]; r++) {
        if (tgt[r] === src[a] && segIdx[r] === segIdx[a]) barrierArc[r] = bi;
      }
    });
  }

  return {
    N, M, lat: Float64Array.from(lat), lon: Float64Array.from(lon),
    off, src, tgt, wLen, wTime, segIdx, segs: segments, comp, mainComp, barrierArc, barrierList,
  };
}

function pointSegDist(pla, plo, ala, alo, bla, blo) {
  const kx = Math.cos(pla * Math.PI / 180) * 111320, ky = 110540;
  const ax = (alo - plo) * kx, ay = (ala - pla) * ky, bx = (blo - plo) * kx, by = (bla - pla) * ky;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Status for en bom sett fra bil: pass | avoid | closed
function barrierStatus(b) {
  if (b.cat !== 'blocked' && window.ownerRefused?.(b)) return 'avoid'; // grunneier har sagt nei (field.js)
  if (state.keys.has(b.id)) return 'pass';
  if (b.cat === 'blocked') return 'closed';
  if (b.cat === 'locked' || b.cat === 'remote') return $('barrierMode').value === 'key' ? 'pass' : 'avoid';
  return 'pass';
}

// budget=true: låste bommer regnes som passerbare (for tidsbudsjett ved fordeling på dager)
function costWeights(g, profileKey, criterion, budget = false) {
  const base = criterion === 'len' ? g.wLen : g.wTime;
  if (!CAR_PROFILES.has(profileKey) || !g.barrierList.length) return base;
  const w = Float64Array.from(base);
  for (let a = 0; a < g.M; a++) {
    const bi = g.barrierArc[a];
    if (bi < 0) continue;
    let st = barrierStatus(g.barrierList[bi]);
    if (budget && st === 'avoid') st = 'pass';
    if (st === 'closed') w[a] = Infinity;
    else if (st === 'avoid') w[a] += AVOID_PENALTY[criterion];
    else if (criterion === 'time') w[a] += GATE_SECONDS;
  }
  return w;
}

function legBarriers(g, arcs, profileKey) {
  const out = [];
  let acc = 0;
  for (const a of arcs) {
    const bi = g.barrierArc[a];
    if (bi >= 0 && !out.some(x => x.b === g.barrierList[bi])) {
      const b = g.barrierList[bi];
      out.push({ b, at: acc, status: CAR_PROFILES.has(profileKey) ? barrierStatus(b) : 'walk' });
    }
    acc += g.wLen[a];
  }
  return out;
}

function nearestNode(g, la, lo) {
  const kx = Math.cos(la * Math.PI / 180);
  let best = -1, bestD = Infinity;
  for (let i = 0; i < g.N; i++) {
    if (g.comp[i] !== g.mainComp) continue;
    const dy = g.lat[i] - la, dx = (g.lon[i] - lo) * kx;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

class MinHeap {
  constructor() { this.k = []; this.v = []; this.lastKey = 0; }
  get size() { return this.k.length; }
  push(node, key) {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key); v.push(node);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = node;
  }
  pop() {
    const k = this.k, v = this.v;
    const topK = k[0], topV = v[0];
    const lk = k.pop(), lv = v.pop();
    const n = k.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && k[r] < k[l] ? r : l;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    this.lastKey = topK;
    return topV;
  }
}

function dijkstra(g, source, w, { targets = null, maxCost = Infinity, wantPrev = false } = {}) {
  const dist = new Float64Array(g.N).fill(Infinity);
  const prev = wantPrev ? new Int32Array(g.N).fill(-1) : null;
  const remaining = targets ? new Set(targets) : null;
  const heap = new MinHeap();
  dist[source] = 0;
  heap.push(source, 0);
  while (heap.size) {
    const u = heap.pop(), du = heap.lastKey;
    if (du > dist[u]) continue;
    if (du > maxCost) break;
    if (remaining) { remaining.delete(u); if (!remaining.size) break; }
    for (let a = g.off[u]; a < g.off[u + 1]; a++) {
      const v = g.tgt[a], nd = du + w[a];
      if (nd < dist[v]) { dist[v] = nd; if (prev) prev[v] = a; heap.push(v, nd); }
    }
  }
  return { dist, prev };
}

function tracePath(g, prev, target) {
  const arcs = [];
  for (let v = target, a = prev[v]; a !== -1; v = g.src[a], a = prev[v]) arcs.push(a);
  return arcs.reverse();
}

function tourCost(seq, D, round) {
  let c = 0;
  for (let k = 0; k < seq.length - 1; k++) c += D[seq[k]][seq[k + 1]];
  if (round) c += D[seq[seq.length - 1]][seq[0]];
  return c;
}

function reverse(a, i, j) {
  while (i < j) { [a[i], a[j]] = [a[j], a[i]]; i++; j--; }
}

// Nærmeste nabo + 2-opt + or-opt. Start i indeks 0.
function solveTour(D, round) {
  const n = D.length;
  const free = new Set([...Array(n).keys()].slice(1));
  const seq = [0];
  while (free.size) {
    const last = seq[seq.length - 1];
    let best = -1;
    for (const j of free) if (best < 0 || D[last][j] < D[last][best]) best = j;
    seq.push(best);
    free.delete(best);
  }
  const lo = 1, hi = seq.length - 1;
  let cost = tourCost(seq, D, round);
  let improved = true, iter = 0;
  while (improved && iter++ < 200) {
    improved = false;
    for (let i = lo; i < hi; i++) {
      for (let j = i + 1; j <= hi; j++) {
        reverse(seq, i, j);
        const c = tourCost(seq, D, round);
        if (c < cost - 1e-9) { cost = c; improved = true; } else reverse(seq, i, j);
      }
    }
    for (let i = lo; i <= hi; i++) {
      const [x] = seq.splice(i, 1);
      let bestPos = i, bestC = cost;
      for (let p = lo; p <= hi; p++) {
        seq.splice(p, 0, x);
        const c = tourCost(seq, D, round);
        if (c < bestC - 1e-9) { bestC = c; bestPos = p; }
        seq.splice(p, 1);
      }
      seq.splice(bestPos, 0, x);
      if (bestPos !== i) { cost = bestC; improved = true; }
    }
  }
  return seq;
}

// ================= Veibeskrivelse =================
function roadShort(s) {
  const n = s.nummer;
  switch (roadClass(s)) {
    case 'E': return `E${n}`;
    case 'R': return `Rv. ${n}`;
    case 'F': return `Fv. ${n}`;
    default: return s.navn || '';
  }
}

function roadLabel(s) {
  const cls = roadClass(s);
  const short = roadShort(s);
  switch (cls) {
    case 'E': case 'R': case 'F': return s.navn ? `${short} (${s.navn})` : short;
    case 'K': return s.navn || 'kommunal veg';
    case 'P': return s.navn ? `${s.navn} (privat veg)` : 'privat veg';
    case 'S': return s.navn ? `${s.navn} (skogsbilveg)` : 'skogsbilveg';
    case 'GS': return s.navn ? `gang- og sykkelvegen ved ${s.navn}` : 'gang- og sykkelvegen';
    case 'STI': return s.typeVeg === 'sti' ? 'stien' : 'traktorvegen';
    case 'FERJE': return 'ferjen';
    default: return s.navn || 'vegen';
  }
}

function stepKey(s) {
  if (s.typeVeg === 'rundkjøring') return 'RUNDKJ';
  if (s.typeVeg === 'rampe') return `RAMPE|${s.kat}${s.nummer}`;
  const cls = roadClass(s);
  if (cls === 'E' || cls === 'R' || cls === 'F') return `${cls}${s.nummer}`;
  return `${cls}|${s.navn || s.nummer}`;
}

function headingAtStart(g, arcs, dist = 30) {
  const u = g.src[arcs[0]];
  let v = g.tgt[arcs[0]], acc = 0;
  for (const a of arcs) { acc += g.wLen[a]; v = g.tgt[a]; if (acc >= dist) break; }
  return bearing(g.lat[u], g.lon[u], g.lat[v], g.lon[v]);
}

function headingAtEnd(g, arcs, dist = 30) {
  const v = g.tgt[arcs[arcs.length - 1]];
  let u = g.src[arcs[arcs.length - 1]], acc = 0;
  for (let i = arcs.length - 1; i >= 0; i--) { acc += g.wLen[arcs[i]]; u = g.src[arcs[i]]; if (acc >= dist) break; }
  return bearing(g.lat[u], g.lon[u], g.lat[v], g.lon[v]);
}

function turnInfo(inB, outB) {
  const d = ((outB - inB + 540) % 360) - 180;
  const side = d > 0 ? 'høyre' : 'venstre', ad = Math.abs(d);
  if (ad < 25) return { icon: '↑', text: 'Fortsett rett frem', straight: true };
  if (ad < 60) return { icon: d > 0 ? '↗' : '↖', text: `Hold til ${side}` };
  if (ad < 140) return { icon: d > 0 ? '↱' : '↰', text: `Ta til ${side}` };
  if (ad < 170) return { icon: d > 0 ? '↱' : '↰', text: `Ta skarpt til ${side}` };
  return { icon: '↶', text: 'Snu' };
}

function mergeSteps(steps) {
  const absorb = (a, b) => {
    a.arcs.push(...b.arcs); a.len += b.len; a.time += b.time; a.rb = (a.rb || 0) + (b.rb || 0);
  };
  for (let i = 1; i < steps.length;) {
    const prev = steps[i - 1], st = steps[i], next = steps[i + 1];
    if (st.key === 'RUNDKJ' && next && next.key === prev.key) {
      // Rundkjøring der man blir på samme veg: én instruksjon i stedet for tre
      absorb(prev, st); absorb(prev, next); prev.rb += 1;
      steps.splice(i, 2);
    } else if (prev.key === st.key || (st.len < 25 && st.key !== 'RUNDKJ' && next && next.key === prev.key)) {
      absorb(prev, st);
      steps.splice(i, 1);
    } else i++;
  }
}

function buildSteps(g, arcs, profile) {
  const steps = [];
  for (const a of arcs) {
    const s = g.segs[g.segIdx[a]];
    const key = stepKey(s);
    let cur = steps[steps.length - 1];
    if (!cur || cur.key !== key) {
      cur = { key, seg: s, cls: roadClass(s), arcs: [], len: 0, time: 0 };
      steps.push(cur);
    }
    cur.arcs.push(a); cur.len += g.wLen[a]; cur.time += g.wTime[a];
  }
  mergeSteps(steps);
  // Korte koblingsbiter (< 15 m) slås inn i neste steg
  for (let i = steps.length - 2; i >= 0; i--) {
    const st = steps[i];
    if (st.len < 15 && st.key !== 'RUNDKJ') {
      const nx = steps[i + 1];
      nx.arcs.unshift(...st.arcs); nx.len += st.len; nx.time += st.time;
      steps.splice(i, 1);
    }
  }
  mergeSteps(steps);

  steps.forEach((st, i) => {
    const prev = steps[i - 1], next = steps[i + 1];
    const name = roadLabel(st.seg);
    if (i === 0) {
      st.icon = '●';
      st.text = `${profile.verb} mot ${compass(headingAtStart(g, st.arcs))} på ${name}`;
    } else if (st.key === 'RUNDKJ') {
      st.icon = '⟲';
      st.text = `I rundkjøringen: ta av mot ${next ? roadLabel(next.seg) : 'målet'}`;
    } else if (st.cls === 'FERJE') {
      st.icon = '≈';
      st.text = `Ta ferjen (${fmtDist(st.len)})`;
    } else if (prev.key === 'RUNDKJ') {
      st.icon = '↑';
      st.text = `Fortsett på ${name}`;
    } else {
      const t = turnInfo(headingAtEnd(g, prev.arcs), headingAtStart(g, st.arcs));
      st.icon = t.icon;
      if (st.seg.typeVeg === 'rampe') {
        st.text = `${t.straight ? 'Følg' : `${t.text} og følg`} rampen mot ${next ? roadLabel(next.seg) : name}`;
      } else {
        st.text = t.straight ? `Fortsett rett frem på ${name}` : `${t.text} inn på ${name}`;
      }
    }
    const note = TYPE_NOTE[st.seg.typeVeg];
    const rb = st.rb ? ` · gjennom ${st.rb} rundkjøring${st.rb > 1 ? 'er' : ''}` : '';
    st.sub = `${ROAD_CLASSES[st.cls].label}${note ? ` (${note})` : ''} · ${fmtDist(st.len)}${st.time >= 60 ? ` · ${fmtDur(st.time)}` : ''}${rb}`;
  });
  return steps;
}

function classBreakdown(g, arcs) {
  const m = new Map();
  for (const a of arcs) {
    const c = roadClass(g.segs[g.segIdx[a]]);
    m.set(c, (m.get(c) || 0) + g.wLen[a]);
  }
  return m;
}

// Deler en rute i delstrekninger med samme vegklasse (for farging i kartet)
function classRuns(g, arcs) {
  const runs = [];
  for (const a of arcs) {
    const c = roadClass(g.segs[g.segIdx[a]]);
    let r = runs[runs.length - 1];
    if (!r || r.cls !== c) {
      r = { cls: c, coords: [[g.lat[g.src[a]], g.lon[g.src[a]]]] };
      runs.push(r);
    }
    r.coords.push([g.lat[g.tgt[a]], g.lon[g.tgt[a]]]);
  }
  return runs;
}

const arcsToCoords = (g, arcs) => arcs.length
  ? [[g.lat[g.src[arcs[0]]], g.lon[g.src[arcs[0]]]], ...arcs.map(a => [g.lat[g.tgt[a]], g.lon[g.tgt[a]]])]
  : [];

// ================= Dagsplan =================
function invalidatePlan() {
  state.plan = null;
  state.hlLeg = null;
  setTimeout(() => renderLegCard());
  setTimeout(updateAddBtn);
  delete state.plans[state.activeDay];
  state.planned.delete(state.activeDay);
  routeLayer.clearLayers();
  highlightLayer.clearLayers();
  arrowLayer.clearLayers();
  renderPlan();
  renderPoints();
  renderHome();
  drawBarriers();
  save();
}

$('makePlanBtn').onclick = () => withBusy($('makePlanLabel').textContent === 'Fortsett oppdraget' ? 'Henter oppdraget …' : 'Lager dagsplan …', async () => {
  try {
    await makePlan();
  } catch (err) {
    setStatus('planStatus', `Noe gikk galt: ${err.message}`, true);
  }
});

async function makePlan(opts = {}) {
  const today = state.points.filter(p => p.day === state.activeDay);
  const home = state.home;
  if (!today.length) { setStatus('planStatus', `Velg minst ett prøvepunkt for ${dayName(state.activeDay)} (steg 2).`, true); return; }
  if (!home && today.length < 2) { setStatus('planStatus', 'Legg inn Hjem (steg 1) eller velg minst to prøvepunkter.', true); return; }

  const stops = [
    ...(home ? [{ kind: 'home', ref: home }] : []),
    ...today.map(p => ({ kind: 'point', ref: p })),
  ];
  const profileKey = $('profileSelect').value;
  const profile = PROFILES[profileKey];
  const buffer = Math.max(1, Number($('bufferInput').value) || 3);
  const area = padBounds(L.latLngBounds(stops.map(s => [s.ref.lat, s.ref.lon])), buffer);
  await ensureNetwork(area);

  stage(56, 60, 'Bygger vegnettverk …');
  await tick();
  const g = getGraph(profileKey);
  if (!g.N) { setStatus('planStatus', 'Fant ingen veger for valgt transportmiddel i området.', true); return; }

  stage(60, 80);
  for (const s of stops) {
    s.node = nearestNode(g, s.ref.lat, s.ref.lon);
    s.snapDist = haversine(s.ref.lat, s.ref.lon, g.lat[s.node], g.lon[s.node]);
  }
  const walkNetPromise = profileKey !== 'gange' ? prefetchWalkNetwork(g, stops) : null;
  const w = costWeights(g, profileKey, $('criterionSelect').value === 'len' ? 'len' : 'time');
  const n = stops.length;
  const round = !!home && $('returnHome').checked;

  let order = [...Array(n).keys()];
  if ($('optimizeCheck').checked && n > 2) {
    const nodes = stops.map(s => s.node);
    const D = [];
    for (let i = 0; i < n; i++) {
      sub(i / n, `Beregner avstander mellom punktene (${i + 1}/${n}) …`);
      await tick();
      const { dist } = dijkstra(g, nodes[i], w, { targets: nodes });
      D.push(nodes.map(t => (Number.isFinite(dist[t]) ? dist[t] : 1e12)));
    }
    stage(80, 84, 'Finner beste rekkefølge …');
    await tick();
    order = solveTour(D, round);
  }
  if (round) order.push(0);

  const legs = [];
  stage(84, 92);
  for (let k = 0; k < order.length - 1; k++) {
    sub(k / (order.length - 1), `Lager veibeskrivelse (${k + 1}/${order.length - 1}) …`);
    await tick();
    const from = stops[order[k]], to = stops[order[k + 1]];
    if (from.node === to.node) { legs.push({ arcs: [], len: 0, time: 0, steps: [], classes: new Map() }); continue; }
    const { dist, prev } = dijkstra(g, from.node, w, { targets: [to.node], wantPrev: true });
    if (!Number.isFinite(dist[to.node])) { legs.push({ unreachable: true, arcs: [], len: 0, time: 0, steps: [], classes: new Map() }); continue; }
    const arcs = tracePath(g, prev, to.node);
    let len = 0, time = 0;
    for (const a of arcs) { len += g.wLen[a]; time += g.wTime[a]; }
    const barriers = legBarriers(g, arcs, profileKey);
    if (CAR_PROFILES.has(profileKey)) time += GATE_SECONDS * barriers.length;
    legs.push({ arcs, len, time, barriers, steps: buildSteps(g, arcs, profile), classes: classBreakdown(g, arcs) });
  }

  const letterOf = new Map();
  for (const si of order) {
    const s = stops[si];
    if (s.kind === 'point' && !letterOf.has(s.ref)) letterOf.set(s.ref, letter(letterOf.size));
  }
  if (profileKey !== 'gange') {
    stage(92, 99, 'Finner gangvei fra vegen til prøvene …');
    await tick();
    await computeWalkAccess(g, stops, walkNetPromise);
  }
  state.plan = { g, profileKey, stops, order, legs, letterOf, noBarriers: CAR_PROFILES.has(profileKey) && !hasBarrierData(area) };
  askPersist();
  document.querySelector('.resume-card')?.remove(); // ruten er lastet: spørsmålet er besvart
  state.hlLeg = null;
  state.unlockAdd = false;
  if (state.clickMode === 'add') setClickMode('add');
  updateAddBtn();
  state.plans[state.activeDay] = state.plan;
  state.planned.add(state.activeDay);
  save();
  setStatus('planStatus', '');
  renderHome();
  renderPoints();
  renderPlan();
  drawPlan(true);
  { const pl = state.plan; setTimeout(() => window.afterPlan?.(pl)); } // terreng, stedssjekk (field.js)
  drawBarriers();
  if (isMobile()) setSheet('peek');
  if (opts.silent) return;
  if (!isMobile()) switchTab('plan');
  const locked = legs.reduce((s, l) => s + (l.barriers || []).filter(x => x.status === 'avoid').length, 0);
  toast(`${dayName(state.activeDay)} klar: ${letterOf.size} mål, ${fmtDist(legs.reduce((s, l) => s + l.len, 0))}`, 'info');
  if (locked) setTimeout(() => toast(`${locked} låst${locked > 1 ? 'e' : ''} bom på ruten – se varsler`, 'warn'), 600);
  checkAchievements();
}

// Gangadkomst fra parkering til prøven: følger stier, traktorveger, gang-/sykkelveger og veger
// i NVDB der det er raskere enn å gå rett i terrenget. Siste bit fra stien til prøven er luftlinje.
// Resultat på stoppet: s.walk = { coords, len, net, off, time } (én veg, sekunder)
const ROAD_WALK_FOR_ACCESS_KMH = 4.5;
// Gangnett fra flere åpne kilder, slått sammen til ett nett:
//  • OpenStreetMap (Overpass): stier, traktorveger, gangveger og veger
//  • Kartverkets Turrutebasen (WFS): merkede fotruter og andre turruter
// NVDB-nettet brukes i tillegg direkte i bestWalk.
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const TURRUTE_WFS = 'https://wfs.geonorge.no/skwms1/wfs.turogfriluftsruter';
const OSM_PATHS = new Set(['path', 'track', 'footway', 'bridleway', 'steps', 'cycleway']);
const walkNetCache = new Map();
state.walkSources = [];

async function fetchWithTimeout(url, opts = {}, ms = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new Error(`${res.status}`);
    return res;
  } finally { clearTimeout(timer); }
}

const OVERPASS_MIRRORS = [OVERPASS_URL, 'https://overpass.kumi.systems/api/interpreter'];
async function osmWalkLines(boxes) {
  // Bare veger og stier man kan gå på – mindre svar enn «alle veger»
  const hw = '^(path|track|footway|bridleway|steps|cycleway|service|unclassified|residential|living_street|tertiary|secondary|primary)$';
  const parts = boxes.map(([s, w, n, e]) => `way["highway"~"${hw}"](${s},${w},${n},${e});`).join('');
  const q = `[out:json][timeout:15];(${parts});out body qt;>;out skel qt;`;
  let json = null, lastErr;
  for (const url of OVERPASS_MIRRORS) {
    try { json = await (await fetchWithTimeout(`${url}?${new URLSearchParams({ data: q })}`, {}, 9000)).json(); break; } catch (err) { lastErr = err; }
  }
  if (!json) throw lastErr || new Error('Overpass svarte ikke');
  const nodes = new Map();
  for (const el of json.elements) if (el.type === 'node') nodes.set(el.id, [el.lat, el.lon]);
  const lines = [];
  for (const el of json.elements) {
    if (el.type !== 'way' || !el.nodes) continue;
    const coords = el.nodes.map(id => nodes.get(id)).filter(Boolean);
    if (coords.length > 1) lines.push({ coords, path: OSM_PATHS.has(el.tags?.highway), src: 'osm' });
  }
  return lines;
}

async function turruteLines(boxes) {
  // Én forespørsel per rutetype for hele dagens område (i stedet for én per prøve), sendt samtidig
  const S = Math.min(...boxes.map(b => b[0])), W = Math.min(...boxes.map(b => b[1]));
  const N = Math.max(...boxes.map(b => b[2])), E = Math.max(...boxes.map(b => b[3]));
  const one = async type => {
    const params = new URLSearchParams({
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: type, count: '5000',
      srsName: 'urn:ogc:def:crs:EPSG::25833', bbox: `${S},${W},${N},${E},urn:ogc:def:crs:EPSG::4326`,
    });
    const xml = await (await fetchWithTimeout(`${TURRUTE_WFS}?${params}`, {}, 9000)).text();
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const out = [];
    for (const pl of doc.getElementsByTagNameNS('*', 'posList')) {
      const v = pl.textContent.trim().split(/\s+/).map(Number);
      const coords = [];
      for (let i = 0; i + 1 < v.length; i += 2) {
        const [lon, lat] = proj4('EPSG:25833', 'EPSG:4326', [v[i], v[i + 1]]);
        coords.push([lat, lon]);
      }
      // Bare ruter som går gjennom minst ett av prøveområdene
      if (coords.length > 1 && coords.some(([la, lo]) => boxes.some(([s, w, n, e]) => la >= s && la <= n && lo >= w && lo <= e))) {
        out.push({ coords, path: true, src: 'turrute' });
      }
    }
    return out;
  };
  const res = await Promise.allSettled([one('app:Fotrute'), one('app:AnnenRute')]);
  return res.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
}

// Slår sammen linjer fra alle kilder til ett gangnett. Felles punkter (±1 m) blir samme node,
// og endepunkter kobles til nærmeste node i en annen linje innen 20 m, så kildene henger sammen.
function buildWalkNet(lines) {
  const idx = new Map(), lat = [], lon = [];
  const nodeOf = ([la, lo]) => {
    const k = `${la.toFixed(5)},${lo.toFixed(5)}`;
    let i = idx.get(k);
    if (i == null) { i = lat.length; idx.set(k, i); lat.push(la); lon.push(lo); }
    return i;
  };
  const E = []; // [u, v, len, path]
  const lineOf = [];
  lines.forEach((ln, li) => {
    let prev = nodeOf(ln.coords[0]);
    lineOf[prev] ??= li;
    for (let i = 1; i < ln.coords.length; i++) {
      const cur = nodeOf(ln.coords[i]);
      lineOf[cur] ??= li;
      if (cur !== prev) E.push([prev, cur, haversine(lat[prev], lon[prev], lat[cur], lon[cur]), ln.path]);
      prev = cur;
    }
  });
  // Rutenett for raske nabosøk (ca. 20 m celler)
  const cell = 0.0002, grid = new Map();
  const key = (la, lo) => `${Math.floor(la / cell)},${Math.floor(lo / (cell * 2))}`;
  for (let i = 0; i < lat.length; i++) { const k = key(lat[i], lon[i]); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  for (const ln of lines) {
    for (const end of [ln.coords[0], ln.coords[ln.coords.length - 1]]) {
      const u = nodeOf(end);
      const cy = Math.floor(lat[u] / cell), cx = Math.floor(lon[u] / (cell * 2));
      let best = -1, bd = 20;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        for (const v of grid.get(`${cy + dy},${cx + dx}`) || []) {
          if (v === u || lineOf[v] === lineOf[u]) continue;
          const d = haversine(lat[u], lon[u], lat[v], lon[v]);
          if (d < bd) { bd = d; best = v; }
        }
      }
      if (best >= 0) E.push([u, best, bd * 1.5, false]); // kort kobling, regnet som terreng
    }
  }
  const N = lat.length, M = E.length * 2;
  const off = new Int32Array(N + 1);
  for (const [u, v] of E) { off[u + 1]++; off[v + 1]++; }
  for (let i = 0; i < N; i++) off[i + 1] += off[i];
  const fill = Int32Array.from(off);
  const src = new Int32Array(M), tgt = new Int32Array(M), wLen = new Float64Array(M), isPath = new Uint8Array(M);
  for (const [u, v, d, p] of E) {
    for (const [a, b] of [[u, v], [v, u]]) {
      const k = fill[a]++;
      src[k] = a; tgt[k] = b; wLen[k] = d; isPath[k] = p ? 1 : 0;
    }
  }
  return { N, M, lat, lon, off, src, tgt, wLen, isPath, comp: new Int32Array(N), mainComp: 0 };
}

async function fetchWalkNetwork(boxes) {
  const key = boxes.map(b => b.map(v => v.toFixed(3)).join(',')).join('|');
  if (walkNetCache.has(key)) return walkNetCache.get(key);
  const results = await Promise.allSettled([osmWalkLines(boxes), turruteLines(boxes)]);
  const names = ['OpenStreetMap', 'Turrutebasen (Kartverket)'];
  const lines = [];
  state.walkSources = [];
  results.forEach((r, i) => { if (r.status === 'fulfilled' && r.value.length) { lines.push(...r.value); state.walkSources.push(names[i]); } });
  if (!lines.length) throw new Error('Ingen stidata');
  const net = buildWalkNet(lines);
  net.lines = lines;
  walkNetCache.set(key, net);
  return net;
}

// Finn raskeste gangvei fra parkering til prøven i et gangnett (sti/veg + luftlinje til slutt)
function bestWalk(gw, isPathArc, parkLat, parkLon, s, limit) {
  if (!gw?.N) return null;
  const offSpeed = OFFROAD_KMH / 3.6, netSpeed = ROAD_WALK_FOR_ACCESS_KMH / 3.6;
  const start = nearestNode(gw, parkLat, parkLon);
  const startGap = haversine(parkLat, parkLon, gw.lat[start], gw.lon[start]);
  if (startGap > 60) return null;
  const w = gw._wWalk || (gw._wWalk = Float64Array.from(gw.wLen, l => l / netSpeed));
  const { dist, prev } = dijkstra(gw, start, w, { maxCost: limit, wantPrev: true });
  let best = -1, bestT = limit;
  for (let v = 0; v < gw.N; v++) {
    const dv = dist[v];
    if (!(dv < bestT)) continue;
    const t = dv + startGap / offSpeed + haversine(gw.lat[v], gw.lon[v], s.ref.lat, s.ref.lon) / offSpeed;
    if (t < bestT) { bestT = t; best = v; }
  }
  if (best < 0 || best === start) return null;
  const arcs = tracePath(gw, prev, best);
  const net = arcs.reduce((sum, a) => sum + gw.wLen[a], 0);
  const off = haversine(gw.lat[best], gw.lon[best], s.ref.lat, s.ref.lon);
  return {
    coords: [[parkLat, parkLon], ...arcsToCoords(gw, arcs), [s.ref.lat, s.ref.lon]],
    len: net + off + startGap, net, off, time: bestT, viaSti: arcs.some(isPathArc),
  };
}

// Gangnettet hentes mens resten av ruten beregnes (startes rett etter at punktene er koblet til vegnettet)
function walkBoxes(g, stops) {
  return stops.filter(s => s.kind === 'point' && s.snapDist >= 30).map(s => {
    const la = [g.lat[s.node], s.ref.lat], lo = [g.lon[s.node], s.ref.lon];
    const pad = Math.max(0.004, 0.4 * Math.abs(la[0] - la[1]) + 0.4 * Math.abs(lo[0] - lo[1]));
    return [Math.min(...la) - pad, Math.min(...lo) - pad * 2, Math.max(...la) + pad, Math.max(...lo) + pad * 2];
  });
}
function prefetchWalkNetwork(g, stops) {
  const todo = stops.filter(s => s.kind === 'point' && s.snapDist >= 30);
  if (!todo.length || todo.every(s => walkCacheGet(g, s))) return Promise.resolve(null);
  return fetchWalkNetwork(walkBoxes(g, stops)).catch(() => null);
}

// Ferdige gangveier huskes mellom økter, så en dagsplan som hentes på nytt slipper å vente på stidata
const WALK_CACHE_KEY = 'feltoppdrag-gangveier';
let walkCache = null;
const walkKey = (g, s) => [g.lat[s.node], g.lon[s.node], s.ref.lat, s.ref.lon].map(v => v.toFixed(5)).join(',');
function walkCacheGet(g, s) {
  if (!walkCache) { try { walkCache = JSON.parse(localStorage.getItem(WALK_CACHE_KEY) || '{}'); } catch { walkCache = {}; } }
  return walkCache[walkKey(g, s)] || null;
}
function walkCachePut(g, s, w) {
  walkCacheGet(g, s);
  const round = c => [+c[0].toFixed(6), +c[1].toFixed(6)];
  walkCache[walkKey(g, s)] = { ...w, coords: w.coords.map(round), at: Date.now() };
  const keys = Object.keys(walkCache);
  if (keys.length > 300) keys.sort((a, b) => walkCache[a].at - walkCache[b].at).slice(0, keys.length - 300).forEach(k => delete walkCache[k]);
  try { localStorage.setItem(WALK_CACHE_KEY, JSON.stringify(walkCache)); } catch { /* full lagring */ }
}

async function computeWalkAccess(g, stops, netPromise) {
  const offSpeed = OFFROAD_KMH / 3.6;
  const todo = stops.filter(s => s.kind === 'point' && s.snapDist >= 30);
  for (const s of stops) delete s.walk;
  if (!todo.length) return;
  // Allerede beregnet tidligere? Da brukes svaret med en gang.
  const missing = todo.filter(s => { const c = walkCacheGet(g, s); if (c) s.walk = c; return !c; });
  if (!missing.length) {
    // Stilaget i kartet hentes i bakgrunnen, uten at noen må vente på det
    if (!state.walkNet) fetchWalkNetwork(walkBoxes(g, stops)).then(net => { state.walkNet = net; if (state.plan) drawPlan(false); }).catch(() => {});
    return;
  }
  // Vent på stidata, men aldri mer enn 10 sekunder – ellers brukes NVDB-stiene og luftlinje
  let osm = null;
  const timer = new Promise(r => setTimeout(() => r(null), 10000));
  osm = await Promise.race([netPromise || prefetchWalkNetwork(g, stops), timer]);
  if (osm) {
    state.walkNet = osm;
    if (state.walkSources.includes('OpenStreetMap')) map.attributionControl.addAttribution('Stier © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>');
    if (state.walkSources.includes('Turrutebasen (Kartverket)')) map.attributionControl.addAttribution('Turruter © <a href="https://www.kartverket.no/">Kartverket</a>');
  }
  let nv = null;
  try { nv = getGraph('gange'); } catch { nv = null; }
  for (const s of missing) {
    const parkLat = g.lat[s.node], parkLon = g.lon[s.node];
    const direct = { coords: [[parkLat, parkLon], [s.ref.lat, s.ref.lon]], len: s.snapDist, net: 0, off: s.snapDist, time: s.snapDist / offSpeed };
    const limit = direct.time * 0.92; // må være tydelig bedre enn å gå rett
    const cands = [
      osm && bestWalk(osm, a => osm.isPath[a] === 1, parkLat, parkLon, s, limit),
      nv && bestWalk(nv, a => ['sti', 'traktorveg'].includes(nv.segs[nv.segIdx[a]]?.typeVeg), parkLat, parkLon, s, limit),
    ].filter(Boolean);
    s.walk = cands.sort((x, y) => x.time - y.time)[0] || direct;
    if (osm) walkCachePut(g, s, s.walk); // lagres bare når alle kildene var med
    await tick();
  }
}
const walkInfo = s => s.walk || { len: s.snapDist, net: 0, off: s.snapDist, time: s.snapDist / (OFFROAD_KMH / 3.6) };

function stopLabel(stop) {
  return stop.kind === 'home' ? 'H' : state.plan.letterOf.get(stop.ref);
}

// Råd ved låst bom: ligger den nærmest målet (inn) eller starten (ut)?
function barrierAdvice(leg, x, from, to) {
  const toEnd = leg.len - x.at + (to.kind === 'point' ? to.snapDist : 0);
  const fromStart = x.at + (from.kind === 'point' ? from.snapDist : 0);
  if (toEnd <= fromStart) {
    return { inbound: true, text: `Uten nøkkel: parker ved bommen og gå ${fmtDist(toEnd)} (ca. ${fmtDur(toEnd / (ROAD_WALK_KMH / 3.6))}) til ${stopLabel(to)}.` };
  }
  return { inbound: false, text: `Bommen ligger ${fmtDist(fromStart)} fra ${stopLabel(from)}. Uten nøkkel står bilen her – gå tilbake hit først.` };
}

function computeTimes(plan) {
  const sample = Math.max(0, Number($('sampleMin').value) || 0) * 60;
  let t = parseClock($('startTime').value);
  return plan.order.map((si, k) => {
    const stop = plan.stops[si];
    const v = { stop, arrive: t, walk: 0, sample: 0 };
    if (stop.kind === 'point') {
      // tRound: tur/retur med stigning fra terrengmodellen (field.js), ellers flat gangtid begge veier
      v.walk = stop.snapDist >= 30 ? (walkInfo(stop).tRound || 2 * walkInfo(stop).time) : 0;
      v.sample = sample;
    }
    v.depart = t + v.walk + v.sample;
    t = v.depart + (plan.legs[k]?.time || 0);
    return v;
  });
}

function classBar(container, classes, total) {
  container.replaceChildren();
  const sorted = [...classes].sort((a, b) => b[1] - a[1]);
  for (const [c, len] of sorted) {
    const s = el('span');
    s.style.width = `${(len / total) * 100}%`;
    s.style.background = ROAD_CLASSES[c].color;
    s.title = `${ROAD_CLASSES[c].label}: ${fmtDist(len)}`;
    container.append(s);
  }
  return sorted;
}

function renderPlan() {
  const plan = state.plan;
  $('planSection').hidden = !plan;
  $('planEmpty').hidden = !!plan;
  $('planDot').hidden = !plan;
  updateHud();
  if (!plan) return;
  const profile = PROFILES[plan.profileKey];
  const visits = computeTimes(plan);
  const totLen = plan.legs.reduce((s, l) => s + l.len, 0);
  const totTime = plan.legs.reduce((s, l) => s + l.time, 0);
  const totWalk = visits.reduce((s, v) => s + v.walk, 0);
  const nPoints = plan.letterOf.size;
  const last = visits[visits.length - 1];
  const endTime = last.stop.kind === 'home' ? last.arrive : last.depart;

  renderMissionCard(plan);

  // Nøkkeltall
  const cards = $('planCards');
  cards.replaceChildren();
  for (const [v, l] of [
    [fmtDist(totLen), `${profile.noun} totalt`],
    [fmtDur(totTime), `Estimert ${profile.noun.toLowerCase()}stid`],
    [`${nPoints}`, `Mål · ${fmtDur(totWalk)} i terrenget`],
    [fmtClock(endTime), last.stop.kind === 'home' ? 'Tilbake på basecamp' : 'Ferdig ca.'],
  ]) {
    const c = el('div', 'card');
    c.append(el('div', 'v', v), el('div', 'l', l));
    cards.append(c);
  }

  // Vegtyper for hele dagen
  const allClasses = new Map();
  for (const leg of plan.legs) for (const [c, len] of leg.classes) allClasses.set(c, (allClasses.get(c) || 0) + len);
  const sorted = classBar($('planBar'), allClasses, totLen || 1);
  const lg = $('planBarLegend');
  lg.replaceChildren();
  for (const [c, len] of sorted) {
    const s = el('span');
    const i = el('i');
    i.style.background = ROAD_CLASSES[c].color;
    s.append(i, `${ROAD_CLASSES[c].label} ${fmtDist(len)}`);
    lg.append(s);
  }

  const warns = $('planWarnings');
  warns.replaceChildren();
  if (plan.legs.some(l => l.unreachable)) {
    warns.append(el('div', 'warn err', 'En eller flere etapper kunne ikke beregnes (manglende vegforbindelse eller enveiskjøring). Se tidslinjen.'));
  }
  if (plan.noBarriers) {
    const w = el('div', 'warn err warn-col');
    const again = el('button', 'btn sm ghost', 'Hent bomdata på nytt');
    again.type = 'button';
    again.onclick = () => replanActiveDay('Dagsplanen er oppdatert');
    w.append(el('span', null, 'Bomdata mangler: ruten kan gå gjennom låste bommer uten at det vises.'), again);
    warns.append(w);
  }
  for (const [c, len] of sorted) {
    if (ROAD_CLASSES[c].warn) warns.append(el('div', 'warn', `${ROAD_CLASSES[c].warn} (${fmtDist(len)} totalt i dag)`));
  }
  if (endTime - parseClock($('startTime').value) > 10 * 3600) {
    warns.append(el('div', 'warn', 'Dagen blir lengre enn 10 timer. Vurder å fjerne noen punkter eller bruke «Fordel på dager».'));
  }
  window.extraPlanWarnings?.(plan, endTime, warns); // dagslys, prøvesteder (field.js)

  // Bommer på ruten (vises der bommen ligger på vei inn til et mål)
  plan.legs.forEach((leg, k) => {
    const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
    for (const x of leg.barriers || []) {
      if (x.status !== 'avoid') continue;
      const adv = barrierAdvice(leg, x, from, to);
      if (!adv.inbound) continue;
      const w = el('div', 'warn err bom-warn');
      w.append(el('b', 'bom locked'), el('span', null,
        `Låst bom på vei til ${stopLabel(to)} – ${to.ref.name}${x.b.addr ? ` (${x.b.addr})` : ''}. Ingen annen kjørbar vei. ${adv.text}`));
      w.style.cursor = 'pointer';
      w.onclick = () => flyMap([x.b.lat, x.b.lon], 16);
      warns.append(w);
    }
  });
  // Samlet linje: alt som bør sjekkes før avreise – trykk for å gå til hvert punkt etter tur
  const alerts = planAlerts(plan);
  if (alerts.length) {
    const nStop = alerts.filter(a => a.level === 'stop').length;
    const w = el('button', `alert-sum${nStop ? ' stop' : ''}`);
    w.type = 'button';
    w.innerHTML = WARN_GLYPH[nStop ? 'stop' : 'check'];
    const txt = el('span', null, `${alerts.length} ${alerts.length === 1 ? 'ting' : 'ting'} å sjekke før avreise`);
    const sub = el('small', null, alerts.map(a => a.title.toLowerCase()).filter((v, i, s) => s.indexOf(v) === i).join(' · '));
    const go = el('span', 'as-go', 'Vis ›');
    txt.append(sub);
    w.append(txt, go);
    let i = -1;
    w.onclick = () => {
      i = (i + 1) % alerts.length;
      const a = alerts[i];
      go.textContent = `${i + 1}/${alerts.length} ›`;
      selectLeg(a.k, { force: true, open: false });
      flyMap([a.lat, a.lon], 16);
    };
    warns.prepend(w);
  }
  const passed = plan.legs.flatMap(l => (l.barriers || []).filter(x => x.status === 'pass'));
  if (passed.length) {
    const w = el('div', 'warn bom-warn');
    w.append(el('b', 'bom open'), el('span', null,
      `Ruten passerer ${passed.length} bom${passed.length > 1 ? 'mer' : ''} du kan åpne (nøkkel, ulåst eller betaling). Beregnet ${GATE_SECONDS / 60} min stopp per bom.`));
    warns.append(w);
  }

  // Tidslinje
  const tl = $('timeline');
  tl.replaceChildren();
  visits.forEach((v, k) => {
    tl.append(stopItem(v, k, visits.length));
    if (k < plan.legs.length) tl.append(legItem(plan.legs[k], k, plan.stops[plan.order[k]], plan.stops[plan.order[k + 1]], profile));
  });
}

function stopItem(v, k, count) {
  const { stop } = v;
  const isPoint = stop.kind === 'point';
  const done = isPoint && stop.ref.done;
  const isNext = isPoint && nextTarget()?.ref === stop.ref;
  const li = el('li', `tl-stop${done ? ' done' : ''}${isNext ? ' next' : ''}`);
  const badge = el('span', `badge${stop.kind === 'home' ? ' home' : ''}${done ? ' done' : ''}`, done ? '' : stopLabel(stop));
  if (done) badge.append(svgIcon('check'));
  badge.title = 'Vis i kartet';
  badge.onclick = () => flyMap([stop.ref.lat, stop.ref.lon], 16);
  const body = el('div', 'tl-body');
  const title = el('div', 'tl-title');
  let timeText;
  if (k === 0) timeText = `Avreise ${fmtClock(v.depart)}`;
  else if (k === count - 1 && stop.kind === 'home') timeText = `Ankomst ${fmtClock(v.arrive)}`;
  else timeText = `${fmtClock(v.arrive)}–${fmtClock(v.depart)}`;
  title.append(el('span', null, stop.kind === 'home' ? `Basecamp – ${stop.ref.name}` : stop.ref.name), el('span', 'tl-time', timeText));
  body.append(title);

  if (stop.kind === 'point') {
    const parts = [`Prøvetaking ${fmtDur(v.sample)}`];
    if (stop.snapDist >= 30) {
      const wi = walkInfo(stop);
      parts.push(`ca. ${fmtDist(wi.len)} gange fra vegen hver vei${wi.net > 0 ? ` (${fmtDist(wi.net)} på sti/veg)` : ''} (${fmtDur(v.walk / 2)})`);
    } else {
      parts.push('ligger ved vegen');
    }
    body.append(el('div', 'tl-sub', parts.join(' · ')));
    const attrs = Object.entries(stop.ref.attrs || {});
    if (attrs.length) body.append(el('div', 'tl-sub', attrs.map(([a, b]) => `${a}: ${b}`).join(' · ')));
    const act = el('div', 'tl-actions');
    const btn = el('button', `btn sm ${done ? 'ghost' : 'success'}`);
    btn.append(svgIcon('check'), done ? 'Tatt – angre' : 'Prøve tatt');
    btn.onclick = () => setDone(stop.ref, !done);
    act.append(btn);
    body.append(act);
  } else if (stop.snapDist >= 100) {
    body.append(el('div', 'tl-sub', `Nærmeste veg i NVDB ligger ca. ${fmtDist(stop.snapDist)} unna.`));
  }
  li.append(badge, body);
  return li;
}

function legItem(leg, k, from, to, profile) {
  const li = el('li', 'tl-leg');
  li.dataset.leg = String(k);
  if (leg.unreachable) {
    li.append(el('div', 'warn err', `Fant ingen ${profile.label.toLowerCase()}-rute fra ${stopLabel(from)} til ${stopLabel(to)}.`));
    return li;
  }
  if (!leg.arcs.length) {
    li.append(el('div', 'tl-sub', 'Samme sted – ingen forflytning.'));
    return li;
  }
  const g = state.plan.g;
  const det = el('details');
  const sum = el('summary');
  const head = el('div', 'leg-title');
  head.append(el('span', 'leg-no', String(k + 1)), el('span', null, `Etappe ${k + 1}: ${stopLabel(from)} → ${stopLabel(to)}`));
  const nLocked = (leg.barriers || []).filter(x => x.status === 'avoid').length;
  const nGates = (leg.barriers || []).filter(x => x.status === 'pass').length;
  const la = legAlerts(state.plan, k);
  const nStop = la.filter(a => a.level === 'stop').length;
  if (la.length) {
    const f = el('span', `leg-flag${nStop ? ' err' : ''}`);
    f.innerHTML = WARN_GLYPH[nStop ? 'stop' : 'check'];
    f.append(nStop && nLocked && la.length === 1 ? 'LÅST BOM' : `${la.length} ${la.length === 1 ? la[0].title.toUpperCase() : 'VARSLER'}`);
    f.title = la.map(a => a.title).join(', ');
    head.append(f);
  } else if (nGates) head.append(el('span', 'leg-flag', nGates > 1 ? `${nGates} BOMMER` : 'BOM'));
  const main = el('div', 'leg-main');
  main.append(el('span', null, `${fmtDist(leg.len)} · ${fmtDur(leg.time)}`), el('span', 'more', `${leg.steps.length} steg ▾`));

  // "via" – de lengste navngitte vegene på etappen
  const byRoad = new Map();
  for (const st of leg.steps) {
    const name = roadShort(st.seg) || ROAD_CLASSES[st.cls].label.toLowerCase();
    byRoad.set(name, (byRoad.get(name) || 0) + st.len);
  }
  const via = [...byRoad].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
  const bar = el('div', 'bar');
  classBar(bar, leg.classes, leg.len);
  sum.append(head, main, el('div', 'leg-via', `via ${via.join(', ')}`), bar);
  det.append(sum);

  const body = el('div', 'leg-body');
  const ol = el('ol', 'steps');
  const addStep = (icon, text, sub, arcs, color) => {
    const s = el('li');
    const ic = el('span', 'step-icon', icon);
    const tx = el('div', 'step-text', text);
    if (sub) {
      const sb = el('div', 'step-sub');
      if (color) { const i = el('i'); i.style.background = color; sb.append(i); }
      sb.append(sub);
      tx.append(sb);
    }
    s.append(ic, tx);
    s.onclick = () => {
      ol.querySelectorAll('li.active').forEach(x => x.classList.remove('active'));
      s.classList.add('active');
      if (arcs) highlight(arcsToCoords(g, arcs), true);
    };
    ol.append(s);
  };

  const addBarrierStep = x => {
    const { b, status } = x;
    const cat = BARRIER_CAT[b.cat];
    const s = el('li', `bom-step ${status}`);
    const ic = el('span', 'step-icon bom-icon');
    ic.append(bomEl(status === 'avoid' ? 'locked' : (state.keys.has(b.id) ? 'key' : 'open')));
    const where = b.addr || b.road;
    const tx = el('div', 'step-text', `${cat.label}${where ? ` – ${where}` : ''}`);
    let sub;
    if (status === 'avoid') sub = `Ingen annen kjørbar vei. ${barrierAdvice(leg, x, from, to).text}`;
    else if (status === 'walk') sub = 'Bom for kjøretøy – gående og syklende kan passere.';
    else if (state.keys.has(b.id) || b.cat === 'locked' || b.cat === 'remote') sub = `Du har nøkkel/tillatelse. Lås opp og lukk etter deg (+${GATE_SECONDS / 60} min).`;
    else sub = `${cat.desc} (+${GATE_SECONDS / 60} min)`;
    tx.append(el('div', 'step-sub', sub));
    s.append(ic, tx);
    s.onclick = () => flyMap([b.lat, b.lon], 16);
    ol.append(s);
  };

  if (from.snapDist >= 30) {
    const b = bearing(from.ref.lat, from.ref.lon, g.lat[from.node], g.lon[from.node]);
    addStep('⋯', from.kind === 'home'
      ? `Fra ${from.ref.name}: ca. ${fmtDist(from.snapDist)} mot ${compass(b)} til nærmeste veg`
      : `Gå tilbake ca. ${fmtDist(from.snapDist)} mot ${compass(b)} til vegen`, null, null);
  }
  const shown = new Set();
  for (const st of leg.steps) {
    addStep(st.icon, st.text, st.sub, st.arcs, ROAD_CLASSES[st.cls].color);
    for (const a of st.arcs) {
      const bi = g.barrierArc[a];
      if (bi < 0 || shown.has(bi)) continue;
      shown.add(bi);
      const x = (leg.barriers || []).find(y => y.b === g.barrierList[bi]);
      if (x) addBarrierStep(x);
    }
  }
  const lastNode = to.node;
  if (to.kind === 'point' && to.snapDist >= 30) {
    const b = bearing(g.lat[lastNode], g.lon[lastNode], to.ref.lat, to.ref.lon);
    const wi = walkInfo(to);
    if (wi.net > 0) {
      addStep('⚑', `Parker. Gå ${fmtDist(wi.net)} langs ${wi.viaSti ? 'sti/traktorveg' : 'gangveg/veg'}, deretter ca. ${fmtDist(wi.off)} i terrenget til ${stopLabel(to)} – ${to.ref.name}`,
        `Ca. ${fmtDur(wi.time)} til fots (se grønn sti i kartet)`, null);
    } else {
      addStep('⚑', `Stopp ved vegen. Gå ca. ${fmtDist(to.snapDist)} mot ${compass(b)} i terrenget til ${stopLabel(to)} – ${to.ref.name}`,
        `Luftlinje, ca. ${fmtDur(to.snapDist / (OFFROAD_KMH / 3.6))} i ${OFFROAD_KMH} km/t`, null);
    }
  } else {
    addStep('⚑', to.kind === 'home' ? `Ankomst basecamp – ${to.ref.name}` : `Ankomst ${stopLabel(to)} – ${to.ref.name}`, null, null);
  }
  body.append(ol);

  // Forklaring av vegtypene på etappen
  const rt = el('div', 'road-types');
  rt.append(el('h4', null, 'Vegtyper på etappen'));
  for (const [c, len] of [...leg.classes].sort((a, b) => b[1] - a[1])) {
    const row = el('div', 'rt-row');
    const i = el('i');
    i.style.background = ROAD_CLASSES[c].color;
    row.append(i, el('b', null, ROAD_CLASSES[c].label), el('span', null, `${fmtDist(len)} (${Math.round((len / leg.len) * 100)} %)`));
    row.append(el('div', 'd', ROAD_CLASSES[c].desc));
    rt.append(row);
  }
  for (const c of leg.classes.keys()) if (ROAD_CLASSES[c].warn) rt.append(el('div', 'warn', ROAD_CLASSES[c].warn));
  body.append(rt);
  det.append(body);
  det.addEventListener('toggle', () => {
    if (det.open) { if (state.hlLeg !== k) selectLeg(k, { force: true, fit: true, open: false }); }
    else if (state.hlLeg === k) selectLeg(null);
  });
  li.append(det);
  return li;
}

// Fremhev et utsnitt (f.eks. ett steg i veibeskrivelsen) med omriss, ikke en fylt flate
function highlight(coords, fit) {
  highlightLayer.clearLayers();
  if (coords.length < 2) return;
  const o = { renderer: svgRenderer, interactive: false, lineJoin: 'round', fill: false };
  const pl = L.polyline(coords, { ...o, color: '#1f1d18', weight: 18, opacity: 0.9 }).addTo(highlightLayer);
  L.polyline(coords, { ...o, color: '#ffffff', weight: 13, opacity: 0.55 }).addTo(highlightLayer);
  pl.bringToBack();
  if (fit) fitMap(pl.getBounds(), { maxZoom: 16 });
}

// Velg en etappe (klikk på ruten, etappenummeret eller i dagsplanen). Klikk igjen for å fjerne.
function selectLeg(k, opts = {}) {
  const plan = state.plan;
  if (!plan) return;
  state.hlLeg = (k != null && (opts.force || state.hlLeg !== k)) ? k : null;
  if (isMobile() && sheet.state === 'full') setSheet('half');
  highlightLayer.clearLayers();
  drawPlan(false);
  renderLegCard(opts.dir);
  if (state.hlLeg != null && opts.fit) {
    const leg = plan.legs[state.hlLeg];
    if (leg.arcs.length) fitMap(L.latLngBounds(arcsToCoords(plan.g, leg.arcs)), { maxZoom: 16 });
  }
  if (state.hlLeg != null && opts.open !== false) {
    // På mobil holdes kartet synlig: arket heves ikke hvis det er nede, kortet viser etappen
    if (isMobile() && sheet.state === 'peek') return;
    switchTab('plan');
    openLeg(state.hlLeg);
  }
}

// ----- Kort for valgt etappe: sveip (eller pil/tast) til neste eller forrige prøve -----
function gotoLeg(k, dir) {
  const plan = state.plan;
  if (!plan || k < 0 || k >= plan.legs.length) return;
  selectLeg(k, { force: true, fit: true, open: !isMobile(), dir });
}
$('stepPrev').onclick = () => stepRoute(-1);
$('stepNext').onclick = () => stepRoute(1);
$('stepLabel').onclick = () => { if (state.hlLeg != null) selectLeg(null); else stepRoute(1); };
// Bommer langs en etappe (ikke betalingsbommer): grunneier må muligens varsles før man kjører
const landownerBarriers = leg => (leg?.barriers || []).filter(x => x.b.cat !== 'toll');
function landownerNotice(leg, from, to, compact = false) {
  const list = landownerBarriers(leg);
  if (!list.length) return null;
  const box = el('div', 'owner-notice');
  const n = list.length;
  const locked = list.filter(x => x.status === 'avoid');
  const head = el('div', 'on-head');
  head.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/></svg>';
  head.append(el('b', null, `${n} bom${n > 1 ? 'mer' : ''} langs etappen`));
  box.append(head, el('p', null, 'Grunneier må muligens varsles før du kjører inn. Sjekk om du har tillatelse eller nøkkel.'));
  if (!compact) {
    const ul = el('ul');
    for (const x of list) {
      const st = x.status === 'avoid' ? 'låst – gå forbi' : x.status === 'walk' ? 'passeres til fots' : state.keys.has(x.b.id) ? 'du har nøkkel' : 'åpnes underveis';
      const li = el('li', null, `${BARRIER_CAT[x.b.cat].label} etter ${fmtDist(x.at)} (${st})`);
      li.onclick = () => flyMap([x.b.lat, x.b.lon], 16);
      ul.append(li);
    }
    box.append(ul);
  }
  if (locked.length) box.append(el('div', 'on-locked', `Låst: ${barrierAdvice(leg, locked[0], from, to).text}`));
  return box;
}

// Pilene øverst i kartet: bla fram og tilbake gjennom etappene for å se hvordan dagen blir
function stepRoute(dir) {
  const plan = state.plan;
  if (!plan?.legs.length) return;
  const n = plan.legs.length;
  const k = state.hlLeg == null ? (dir > 0 ? 0 : n - 1) : state.hlLeg + dir;
  if (k < 0 || k >= n) return;
  gotoLeg(k, dir);
}
function renderStepper() {
  const box = $('routeStepper');
  if (!box) return;
  const plan = state.plan;
  box.hidden = !plan?.legs.length;
  if (box.hidden) return;
  const n = plan.legs.length, k = state.hlLeg;
  $('stepPrev').disabled = k === 0;
  $('stepNext').disabled = k === n - 1;
  const label = $('stepLabel');
  if (k == null) label.textContent = `Følg ruten · ${n} etapper`;
  else {
    const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
    label.textContent = `${k + 1}/${n} · ${stopLabel(from)} → ${stopLabel(to)}${landownerBarriers(plan.legs[k]).length ? '  ⚠ bom' : ''}`;
  }
}

function renderLegCard(dir) {
  const card = $('legCard');
  const plan = state.plan;
  const k = state.hlLeg;
  document.body.classList.toggle('has-legcard', !!plan && k != null);
  renderStepper();
  setTimeout(renderFieldCard);
  if (!plan || k == null || !plan.legs[k]) { card.hidden = true; return; }
  const leg = plan.legs[k];
  const n = plan.legs.length;
  const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
  const visits = computeTimes(plan);
  card.hidden = false;
  card.replaceChildren();
  const inner = el('div', 'lc-inner');
  if (dir) inner.classList.add(dir > 0 ? 'in-next' : 'in-prev');

  const head = el('div', 'lc-head');
  head.append(el('span', 'lc-count', `Etappe ${k + 1} av ${n}`));
  const close = el('button', 'lc-x', '×');
  close.type = 'button';
  close.title = 'Lukk';
  close.onclick = () => selectLeg(null);
  head.append(close);

  const route = el('div', 'lc-route');
  const badge = stop => el('span', `badge${stop.kind === 'home' ? ' home' : ''}`, stopLabel(stop));
  const toName = to.kind === 'home' ? 'Basecamp' : to.ref.name;
  route.append(badge(from), el('span', 'lc-arrow', '→'), badge(to), el('b', 'lc-name', toName));

  const facts = el('div', 'lc-facts');
  const arrive = visits[k + 1]?.arrive;
  facts.append(el('span', null, fmtDist(leg.len)), el('span', null, fmtDur(leg.time)));
  if (arrive != null) facts.append(el('span', null, `fram ${fmtClock(arrive)}`));

  inner.append(head, route, facts);
  const notice = landownerNotice(leg, from, to);
  if (notice) inner.append(notice);
  for (const al of legAlerts(plan, k).filter(a => a.kind === 'closure')) {
    const box = el('div', `owner-notice closure ${al.level}`);
    const h = el('div', 'on-head');
    h.innerHTML = WARN_GLYPH[al.level];
    h.append(el('b', null, al.title));
    box.append(h, el('p', null, al.text));
    box.onclick = () => flyMap([al.lat, al.lon], 15);
    inner.append(box);
  }

  const nav = el('div', 'lc-nav');
  const prev = el('button', 'btn ghost sm', '‹ Forrige');
  const next = el('button', 'btn ghost sm', 'Neste ›');
  prev.type = next.type = 'button';
  prev.disabled = k === 0;
  next.disabled = k === n - 1;
  prev.onclick = () => gotoLeg(k - 1, -1);
  next.onclick = () => gotoLeg(k + 1, 1);
  const dots = el('div', 'lc-dots');
  for (let i = 0; i < n; i++) {
    const d = el('i', i === k ? 'on' : '');
    dots.append(d);
  }
  nav.append(prev, dots, next);
  inner.append(nav);
  if (n > 1) inner.append(swipeHint(k === n - 1 ? 'Sveip til høyre for forrige' : k === 0 ? 'Sveip til venstre for neste' : 'Sveip for neste eller forrige'));
  card.append(inner);
}
{
  // Sveip på kortet: til venstre = neste, til høyre = forrige
  const card = $('legCard');
  let sw = null;
  card.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    sw = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  card.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sw.y)) {
      card.firstChild?.style.setProperty('transform', `translateX(${dx * 0.6}px)`);
      card.firstChild?.style.setProperty('opacity', String(Math.max(0.4, 1 - Math.abs(dx) / 300)));
    }
  });
  const end = e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    const inner = card.firstChild;
    if (inner) { inner.style.transform = ''; inner.style.opacity = ''; }
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    gotoLeg(state.hlLeg + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  L.DomEvent.disableClickPropagation(card);
  L.DomEvent.disableScrollPropagation(card);
  // Piltaster på tastatur
  document.addEventListener('keydown', e => {
    if (!state.plan || state.clickMode) return;
    if (state.hlLeg == null) {
      if (e.target.closest('input, select, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepRoute(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepRoute(-1); }
      return;
    }
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); gotoLeg(state.hlLeg + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); gotoLeg(state.hlLeg - 1, -1); }
    else if (e.key === 'Escape' && !state.clickMode) selectLeg(null);
  });
}

// Hvor mye av kartet som er dekket av knapper, kort, piler og panel. Ruten legges i det frie feltet.
function freeMapPadding() {
  const m = map.getContainer().getBoundingClientRect();
  // (offsetParent er alltid null for faste elementer, så synlighet sjekkes via stil og størrelse)
  const vis = el => el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0;
  const gap = isMobile() ? 14 : 36;
  let top = gap, bottom = gap, left = gap, right = gap;
  // Øverst: pilene for etappene
  const stp = $('routeStepper');
  if (vis(stp)) top = Math.max(top, stp.getBoundingClientRect().bottom - m.top + gap);
  // Høyre: kartknappene
  const ctr = document.querySelector('.leaflet-top.leaflet-right');
  if (ctr) { const r = ctr.getBoundingClientRect(); if (r.width) right = Math.max(right, m.right - r.left + 8); }
  // Nederst: etappekort, feltkort og panelet på mobil
  for (const el of [$('legCard'), $('fieldCard'), isMobile() ? $('panel') : null]) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top < m.bottom && r.top > m.top + m.height * 0.25) bottom = Math.max(bottom, m.bottom - r.top + gap);
  }
  // Pass på at det alltid er minst et lite felt igjen
  const maxV = m.height * 0.8, maxH = m.width * 0.7;
  if (top + bottom > maxV) { const k = maxV / (top + bottom); top *= k; bottom *= k; }
  if (left + right > maxH) { const k = maxH / (left + right); left *= k; right *= k; }
  return { paddingTopLeft: [left, top], paddingBottomRight: [right, bottom] };
}
function fitMap(bounds, extra = {}) {
  const opts = freeMapPadding();
  const o = { ...opts, ...extra };
  if (!map._loaded) { map.fitBounds(bounds, o); return; }
  // Alltid en jevn flytur til målet, også over lange avstander – aldri hopp
  const target = map._getBoundsCenterZoom(L.latLngBounds(bounds), o);
  map.flyToBounds(bounds, { ...o, duration: flyDuration(target.center, target.zoom) });
}

// Varighet for flyturen etter hvor langt kartet skal flytte seg (0,6–2,4 s)
function flyDuration(center, zoom) {
  const km = map.getCenter().distanceTo(center) / 1000;
  const dz = Math.abs((zoom ?? map.getZoom()) - map.getZoom());
  return Math.min(2.4, Math.max(0.6, 0.6 + Math.log10(1 + km) * 0.55 + dz * 0.05));
}
function flyMap(latlng, zoom) {
  const ll = L.latLng(latlng);
  if (!map._loaded) { map.setView(ll, zoom); return; }
  map.flyTo(ll, zoom, { duration: flyDuration(ll, zoom) });
}

// ----- Rutegeometri med sideforskyvning der samme veg kjøres flere ganger -----
// Der ruten går fram og tilbake på samme veg, tegnes hver kjøreretning på sin høyre side
// (som høyrekjøring), slik at tur og retur ligger side om side i stedet for oppå hverandre.
const ROUTE_OFFSET_PX = 7;
function sharedEdgeCounts(plan) {
  const { g } = plan;
  const cnt = new Map();
  for (const leg of plan.legs) for (const a of leg.arcs) {
    const u = g.src[a], v = g.tgt[a];
    const k = u < v ? `${u}-${v}` : `${v}-${u}`;
    cnt.set(k, (cnt.get(k) || 0) + 1);
  }
  return cnt;
}
// Gir etappens koordinater (latlng) forskjøvet til høyre der vegen deles, og hvilke biter som deles
function legGeometry(plan, leg, shared, z) {
  const { g } = plan;
  const n = leg.arcs.length;
  const pts = arcsToCoords(g, leg.arcs).map(ll => map.project(ll, z));
  const sh = leg.arcs.map(a => {
    const u = g.src[a], v = g.tgt[a];
    return (shared.get(u < v ? `${u}-${v}` : `${v}-${u}`) || 0) > 1;
  });
  // Forskyvningen beregnes ut fra retningen over et lite stykke av linjen (ikke hver lille vegbit),
  // ellers gir korte biter og knekk som er mindre enn en piksel «pigger» når man zoomer ut.
  const SPAN = 10; // piksler fram og tilbake som brukes til å finne retningen
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  // Mykere av/på for forskyvningen: en tur/retur-bit som er kortere enn noen få piksler får ikke eget hopp
  const offRaw = pts.map((_, i) => ((sh[i - 1] || sh[i]) ? ROUTE_OFFSET_PX : 0));
  const offAt = i => {
    let sum = 0, w = 0;
    for (let j = i; j >= 0 && cum[i] - cum[j] <= SPAN; j--) { sum += offRaw[j]; w++; }
    for (let j = i + 1; j < pts.length && cum[j] - cum[i] <= SPAN; j++) { sum += offRaw[j]; w++; }
    return w ? sum / w : offRaw[i];
  };
  const out = pts.map((p, i) => {
    const off = offAt(i);
    if (off < 0.5) return p;
    let a = i, b = i;
    while (a > 0 && cum[i] - cum[a] < SPAN) a--;
    while (b < pts.length - 1 && cum[b] - cum[i] < SPAN) b++;
    const dx = pts[b].x - pts[a].x, dy = pts[b].y - pts[a].y;
    const Ld = Math.hypot(dx, dy);
    if (Ld < 0.01) return p;
    return L.point(p.x - dy / Ld * off, p.y + dx / Ld * off);
  });
  return { coords: out.map(p => map.unproject(p, z)), px: out, shared: sh };
}

function drawPlan(fit) {
  routeLayer.clearLayers();
  highlightLayer.clearLayers();
  arrowLayer.clearLayers();
  const plan = state.plan;
  if (!plan) return;
  const { g } = plan;
  const byType = $('colorByType').checked;
  const r = svgRenderer;
  if (fit) {
    const ll = plan.stops.map(s => [s.ref.lat, s.ref.lon]);
    plan.legs.forEach(l => { if (l.arcs.length) ll.push(...arcsToCoords(g, l.arcs)); });
    fitMap(L.latLngBounds(ll));
  }
  const z = map.getZoom();
  const shared = sharedEdgeCounts(plan);
  const geo = plan.legs.map(leg => leg.arcs.length ? legGeometry(plan, leg, shared, z) : null);
  plan._geo = { z, geo };
  // Stier og turruter som gangadkomsten bygger på (eget lag, kan slås av)
  trailLayer.clearLayers();
  if (state.walkNet?.lines) {
    const tr = state.walkNet.lines.filter(l => l.path);
    const tur = tr.filter(l => l.src === 'turrute').map(l => l.coords), osmP = tr.filter(l => l.src !== 'turrute').map(l => l.coords);
    if (osmP.length) L.polyline(osmP, { renderer: r, color: '#8a5a2b', weight: 2, opacity: 0.75, dashArray: '4 4', interactive: false }).addTo(trailLayer);
    if (tur.length) L.polyline(tur, { renderer: r, color: '#c0392b', weight: 2.5, opacity: 0.8, dashArray: '8 4', interactive: false }).addTo(trailLayer);
    if (!map.hasLayer(trailLayer) && !state.trailLayerOff) trailLayer.addTo(map);
  }
  // Gange fra vegen inn til prøven: prikket «fotsti», P der bilen parkeres og en lapp med avstand og tid
  for (const s of plan.stops) {
    if (s.snapDist < 15 || s.kind !== 'point') continue;
    const road = [g.lat[s.node], g.lon[s.node]], pt = [s.ref.lat, s.ref.lon];
    const wi = walkInfo(s);
    const line = s.walk?.coords || [road, pt];
    const mins = Math.max(1, Math.round(wi.time / 60));
    const tip = wi.net > 0
      ? `Gå fra vegen til ${stopLabel(s)}: ${fmtDist(wi.net)} langs ${wi.viaSti ? 'sti/traktorveg' : 'gangveg/veg'} + ${fmtDist(wi.off)} i terrenget, ca. ${mins} min hver veg`
      : `Gå fra vegen til ${stopLabel(s)}: ca. ${fmtDist(s.snapDist)}, ${mins} min hver veg i terrenget`;
    L.polyline(line, { renderer: r, color: '#ffffff', weight: 7, opacity: 0.9, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(routeLayer);
    L.polyline(line, { renderer: r, color: '#2f6b3f', weight: 4, dashArray: '0.1 8', lineCap: 'round', lineJoin: 'round' })
      .bindTooltip(tip, { sticky: true }).addTo(routeLayer);
    L.marker(road, {
      icon: L.divIcon({ className: 'marker-wrap', html: '<div class="park-pin" title="Parker her">P</div>', iconSize: [18, 18] }),
      zIndexOffset: 250, keyboard: false,
    }).bindTooltip(`Parker her og gå til ${stopLabel(s)}`, { direction: 'top', offset: [0, -10] }).addTo(routeLayer);
    if (map.getZoom() >= 13) {
      const mid = line.length === 2 ? [(road[0] + pt[0]) / 2, (road[1] + pt[1]) / 2] : line[Math.floor((line.length - 1) / 2)];
      L.marker(mid, {
        icon: L.divIcon({ className: 'marker-wrap', html: `<div class="walk-tag"><svg class="ic" viewBox="0 0 24 24"><circle cx="13.5" cy="4.2" r="2.1"/><path d="M12.6 8.4 11 14.6M11 14.6 9.2 18l-2.4 2.8M11 14.6l2.7 2.6.6 4M12.3 9.6l2.7 2.6 2.6.6M12.3 9.6 9.6 10.8 8 13.4"/></svg>${fmtDist(wi.len)} · ${mins} min</div>`, iconSize: [0, 0] }),
        interactive: false, keyboard: false,
      }).addTo(routeLayer);
    }
  }
  // Valgt etappe (f.eks. H → A) tegnes sist med omriss; de andre dempes litt
  const sel = state.hlLeg != null && geo[state.hlLeg] ? state.hlLeg : null;
  const dim = k => sel != null && k !== sel;
  geo.forEach((G, k) => {
    if (G && k !== sel) L.polyline(G.coords, { renderer: r, color: '#1f1d18', weight: 10, opacity: dim(k) ? 0.35 : 0.75, interactive: false }).addTo(routeLayer);
  });
  const order = plan.legs.map((_, k) => k).filter(k => k !== sel);
  if (sel != null) order.push(sel);
  order.forEach(k => {
    const leg = plan.legs[k];
    const G = geo[k];
    if (!G) return;
    if (k === sel) {
      L.polyline(G.coords, { renderer: r, color: '#1f1d18', weight: 17, opacity: 1, lineJoin: 'round', interactive: false }).addTo(routeLayer);
      L.polyline(G.coords, { renderer: r, color: '#ffffff', weight: 13, opacity: 1, lineJoin: 'round', interactive: false }).addTo(routeLayer);
      L.polyline(G.coords, { renderer: r, color: '#1f1d18', weight: 10, opacity: 0.85, interactive: false }).addTo(routeLayer);
    }
    const op = dim(k) ? 0.4 : 1;
    const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
    const tip = `Etappe ${k + 1}: ${stopLabel(from)} → ${stopLabel(to)}, ${fmtDist(leg.len)}, ${fmtDur(leg.time)}`;
    if (byType) {
      let i0 = 0;
      for (let i = 1; i <= leg.arcs.length; i++) {
        const c = roadClass(g.segs[g.segIdx[leg.arcs[i0]]]);
        if (i < leg.arcs.length && roadClass(g.segs[g.segIdx[leg.arcs[i]]]) === c) continue;
        L.polyline(G.coords.slice(i0, i + 1), { renderer: r, color: ROAD_CLASSES[c].color, weight: 6, opacity: op })
          .bindTooltip(`${tip}<br>${ROAD_CLASSES[c].label}`, { sticky: true })
          .on('click', e => { L.DomEvent.stopPropagation(e); selectLeg(k); }).addTo(routeLayer);
        i0 = i;
      }
    } else {
      L.polyline(G.coords, { renderer: r, color: '#ea6a1f', weight: 6, opacity: op }).bindTooltip(tip, { sticky: true })
        .on('click', e => { L.DomEvent.stopPropagation(e); selectLeg(k); }).addTo(routeLayer);
    }
    // Strekning som må gås fordi en låst bom stenger (uten nøkkel)
    for (const x of leg.barriers || []) {
      if (x.status !== 'avoid') continue;
      const adv = barrierAdvice(leg, x, from, to);
      let acc = 0, idx = 0;
      while (idx < leg.arcs.length && acc + 0.01 < x.at) acc += g.wLen[leg.arcs[idx++]];
      const part = adv.inbound ? G.coords.slice(idx) : G.coords.slice(0, idx + 1);
      if (part.length > 1) {
        L.polyline(part, { renderer: r, color: '#ffffff', weight: 6, opacity: 0.95, interactive: false }).addTo(routeLayer);
        L.polyline(part, { renderer: r, color: '#1f1d18', weight: 3.5, dashArray: '1 7', lineCap: 'round', interactive: false })
          .bindTooltip('Til fots forbi låst bom', { sticky: true }).addTo(routeLayer);
      }
    }
    // Animert «flyt» som viser kjøreretningen
    L.polyline(G.coords, {
      renderer: r, color: '#ffffff', weight: 2.5, opacity: dim(k) ? 0.35 : 0.9, dashArray: '2 14', className: 'route-flow', interactive: false,
    }).addTo(routeLayer);

  });
  drawArrows();
  drawBarriers();
}

// Retningspiler langs ruten med fast avstand på skjermen, og etappenummer midt på hver etappe.
// Pilene følger den forskjøvne linjen, så tur og retur på samme veg får hver sin pilrekke.
function drawArrows() {
  arrowLayer.clearLayers();
  const plan = state.plan;
  if (!plan?._geo || plan._geo.z !== map.getZoom()) return;
  const z = plan._geo.z;
  const SPACING = 90; // piksler
  const sel = state.hlLeg;
  // Pilene tegnes som vektor i samme lag som rutelinjene, så de alltid ligger midt på sin linje.
  // Valgt etappe tegnes sist; de andre etappenes piler dempes når en etappe er valgt.
  const order = plan.legs.map((_, k) => k).filter(k => k !== sel);
  if (sel != null && plan.legs[sel]) order.push(sel);
  const chevrons = { normal: [], dim: [] };
  order.forEach(k => {
    const leg = plan.legs[k];
    const G = plan._geo.geo[k];
    if (!G) return;
    const P = G.px;
    let total = 0;
    for (let i = 1; i < P.length; i++) total += P[i].distanceTo(P[i - 1]);
    if (total < 1) return;
    let next = Math.min(SPACING / 2, total / 2), acc = 0, count = 0, mid = null;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], d = a.distanceTo(b);
      if (!mid && acc + d >= total / 2) {
        const t = d ? (total / 2 - acc) / d : 0;
        mid = map.unproject(L.point(a.x + t * (b.x - a.x), a.y + t * (b.y - a.y)), z);
      }
      while (d > 0 && acc + d >= next && count < 300) {
        const t = (next - acc) / d;
        const cx = a.x + t * (b.x - a.x), cy = a.y + t * (b.y - a.y);
        const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
        const sh = G.shared[i - 1];
        const len = sh ? 2.6 : 3.6, wid = sh ? 2.6 : 3.8;
        const tip = L.point(cx + ux * len, cy + uy * len);
        const back = L.point(cx - ux * len, cy - uy * len);
        const wingL = L.point(back.x - uy * wid, back.y + ux * wid);
        const wingR = L.point(back.x + uy * wid, back.y - ux * wid);
        (sel != null && k !== sel ? chevrons.dim : chevrons.normal)
          .push([wingL, tip, wingR].map(p => map.unproject(p, z)));
        next += sh ? SPACING * 0.7 : SPACING;
        count++;
      }
      acc += d;
    }
    if (k === state.hlLeg) {
      const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
      for (const [ll, cls, text] of [[G.coords[0], 'start', `Start · ${stopLabel(from)}`], [G.coords[G.coords.length - 1], 'end', `Slutt · ${stopLabel(to)}`]]) {
        L.marker(ll, {
          icon: L.divIcon({ className: 'marker-wrap', html: `<div class="leg-end ${cls}"><span>${text}</span></div>`, iconSize: [12, 12] }),
          zIndexOffset: 700, interactive: false, keyboard: false,
        }).addTo(arrowLayer);
      }
    }
    if (mid) {
      const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
      const tag = L.marker(mid, {
        icon: L.divIcon({ className: 'marker-wrap', html: `<div class="leg-tag">${k + 1}</div>`, iconSize: [22, 22] }),
        zIndexOffset: 300,
      }).addTo(arrowLayer);
      tag.bindTooltip(`Etappe ${k + 1}: ${stopLabel(from)} → ${stopLabel(to)}`, { direction: 'top', offset: [0, -10] });
      tag.on('click', () => selectLeg(k, { force: true }));
    }
  });
  const o = { renderer: svgRenderer, interactive: false, lineCap: 'round', lineJoin: 'round' };
  if (chevrons.dim.length) {
    L.polyline(chevrons.dim, { ...o, color: '#1f1d18', weight: 4, opacity: 0.3 }).addTo(arrowLayer);
    L.polyline(chevrons.dim, { ...o, color: '#ffffff', weight: 1.8, opacity: 0.45 }).addTo(arrowLayer);
  }
  if (chevrons.normal.length) {
    L.polyline(chevrons.normal, { ...o, color: '#1f1d18', weight: 4.5 }).addTo(arrowLayer);
    L.polyline(chevrons.normal, { ...o, color: '#ffffff', weight: 2 }).addTo(arrowLayer);
  }
}
// Sideforskyvningen er i skjermpiksler, så ruten tegnes på nytt ved zoom
map.on('zoomend', () => { if (state.plan) drawPlan(false); });
map.on('popupopen', e => {
  const pad = freeMapPadding();
  e.popup.options.autoPanPaddingTopLeft = L.point(pad.paddingTopLeft);
  e.popup.options.autoPanPaddingBottomRight = L.point(pad.paddingBottomRight);
  requestAnimationFrame(() => e.popup._adjustPan?.());
  document.body.classList.add('popup-open');
});
map.on('popupclose', () => document.body.classList.remove('popup-open'));

// ================= Bommer i kartet =================
// Bommer vises etter zoom. Bommer på ruten får et rundt, hvitt merke som skiller seg fra
// rutefargen. Andre bommer skjules langt ute, blir små prikker på mellomnivå og striper nær.
// Når en dagsplan er aktiv, trer bommer utenfor ruten lenger tilbake (vises først ved mer zoom).
const BOM_ZOOM = { dots: 12, bars: 14 };
const BOM_ZOOM_PLAN = { dots: 14, bars: 16 };
const BOM_LABEL_ZOOM = 14; // tekst ved bommer på ruten vises fra dette zoomnivået
let bomLevel = null;
function bomLevelFor(z) {
  const mode = $('bomDisplay')?.value || 'zoom';
  if (mode === 'route') return 'hidden';
  if (mode === 'all') return 'bars';
  const t = state.plan ? BOM_ZOOM_PLAN : BOM_ZOOM;
  return z >= t.bars ? 'bars' : z >= t.dots ? 'dots' : 'hidden';
}
const BOM_GLYPH = '<svg viewBox="0 0 20 20"><path class="post" d="M4 4v13"/><path class="arm" d="M4 8h13"/></svg>';
// Når oppdraget er startet vises bare bommer som kan ha betydning for ruten: de som ligger på ruten,
// og de som står nær den (innen ~250 m) – typisk på en avstikker, ved parkeringen eller der man skal gå inn.
const NEAR_ROUTE_M = 250;
let nearRouteCache = null;
function nearRouteTest(plan) {
  if (nearRouteCache?.plan === plan) return nearRouteCache.test;
  const { g } = plan;
  const cell = NEAR_ROUTE_M / 111320; // gradceller (breddegrad); lengdegrad skaleres med cos
  const cosL = Math.cos((plan.stops[0]?.ref?.lat || 62) * Math.PI / 180);
  const grid = new Set();
  const add = (la, lo) => grid.add(`${Math.floor(la / cell)}:${Math.floor(lo * cosL / cell)}`);
  for (const leg of plan.legs) for (const a of leg.arcs || []) { add(g.lat[g.src[a]], g.lon[g.src[a]]); add(g.lat[g.tgt[a]], g.lon[g.tgt[a]]); }
  for (const s of plan.stops) if (s.ref) add(s.ref.lat, s.ref.lon);
  const test = (la, lo) => {
    const cy = Math.floor(la / cell), cx = Math.floor(lo * cosL / cell);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.has(`${cy + dy}:${cx + dx}`)) return true;
    return false;
  };
  nearRouteCache = { plan, test };
  return test;
}

function drawBarriers() {
  barrierLayer.clearLayers();
  const z = map.getZoom();
  bomLevel = bomLevelFor(z);
  const plan = state.plan;
  const onRoute = new Set();
  plan?.legs.forEach(l => (l.barriers || []).forEach(x => onRoute.add(x.b.id)));
  const taken = new Set(); // rutenett for å slå sammen prikker som ligger oppå hverandre
  const rank = { key: 0, open: 1, locked: 2, blocked: 3 };
  if (bomLevel !== 'hidden') {
    const near = plan ? nearRouteTest(plan) : null;
    for (const b of state.barriers.values()) {
      if (onRoute.has(b.id)) continue;
      if (near && !near(b.lat, b.lon)) continue; // oppdrag pågår: skjul bommer langt fra ruten
      const vis = state.keys.has(b.id) ? 'key' : ({ remote: 'locked', toll: 'open' }[b.cat] || b.cat);
      const dot = bomLevel === 'dots';
      if (dot) {
        const pt = map.project([b.lat, b.lon], z);
        const cell = `${Math.round(pt.x / 9)}:${Math.round(pt.y / 9)}`;
        if (taken.has(cell)) continue;
        taken.add(cell);
      }
      const icon = dot
        ? L.divIcon({ className: 'marker-wrap', html: `<b class="bom-dot ${vis}${plan ? ' faded' : ''}"></b>`, iconSize: [8, 8] })
        : L.divIcon({ className: 'marker-wrap', html: bomHtml(vis, plan ? 'faded' : ''), iconSize: plan ? [12, 12] : [16, 16] });
      L.marker([b.lat, b.lon], { icon, zIndexOffset: -200 - (dot ? 0 : rank[vis] || 0) })
        .bindTooltip(BARRIER_CAT[b.cat].label, { direction: 'top', offset: [0, -6] })
        .bindPopup(() => barrierPopup(b))
        .addTo(barrierLayer);
    }
  }
  if (!plan) return;
  // Bommer på ruten: rundt merke, og kort tekst når man er zoomet inn
  const showLabel = z >= BOM_LABEL_ZOOM;
  const seen = new Set();
  // Varselmerker rett på ruten: gul trekant = sjekk, rødt skilt = trolig stengt. Pulserer på valgt etappe.
  plan.legs.forEach((leg, k) => {
    for (const al of legAlerts(plan, k)) {
      const key = al.kind === 'barrier' ? al.b.id : `c${al.c.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const label = showLabel ? `<span class="warn-label">${al.kind === 'barrier' && al.level === 'stop' ? (barrierAdvice(leg, al.x, plan.stops[plan.order[k]], plan.stops[plan.order[k + 1]]).inbound ? `Låst · gå ${fmtDist(leg.len - al.x.at)}` : 'Låst · bilen står her') : al.title}</span>` : '';
      const html = `<div class="warn-mark ${al.level}${state.hlLeg === k ? ' pulse' : ''}">${WARN_GLYPH[al.level]}${label}</div>`;
      L.marker([al.lat, al.lon], {
        icon: L.divIcon({ className: 'marker-wrap', html, iconSize: [26, 26] }), zIndexOffset: al.level === 'stop' ? 700 : 600,
      }).bindTooltip(`Etappe ${k + 1}: ${al.title}`, { direction: 'top', offset: [0, -14] })
        .bindPopup(() => alertPopup(al, k)).addTo(barrierLayer);
    }
  });
  plan.legs.forEach((leg, k) => {
    const from = plan.stops[plan.order[k]], to = plan.stops[plan.order[k + 1]];
    for (const x of leg.barriers || []) {
      if (seen.has(x.b.id)) continue;
      seen.add(x.b.id);
      const b = x.b;
      const vis = state.keys.has(b.id) ? 'key' : ({ remote: 'locked', toll: 'open' }[b.cat] || b.cat);
      let cls = 'pass', text;
      if (x.status === 'avoid') {
        const adv = barrierAdvice(leg, x, from, to);
        cls = 'stop';
        text = adv.inbound ? `Låst · gå ${fmtDist(leg.len - x.at)}` : 'Låst · bilen står her';
      } else if (x.status === 'walk') {
        cls = 'walk'; text = 'Til fots';
      } else {
        text = state.keys.has(b.id) ? 'Nøkkel' : b.cat === 'toll' ? 'Betaling' : `+${GATE_SECONDS / 60} min`;
      }
      const label = showLabel ? `<span class="bom-label">${text}</span>` : '';
      L.marker([b.lat, b.lon], {
        icon: L.divIcon({ className: 'marker-wrap', html: `<div class="bom-badge ${cls} ${vis}">${BOM_GLYPH}${label}</div>`, iconSize: [22, 22] }),
        zIndexOffset: 500,
      }).bindTooltip(`Etappe ${k + 1}: ${BARRIER_CAT[b.cat].label} – ${text}`, { direction: 'top', offset: [0, -12] })
        .bindPopup(() => barrierPopup(b)).addTo(barrierLayer);
    }
  });
}
map.on('zoomend', () => { if (state.plan) return; if (bomLevelFor(map.getZoom()) !== bomLevel || bomLevel === 'dots') drawBarriers(); });

function alertPopup(al, k) {
  if (al.kind === 'barrier') return barrierPopup(al.b);
  const div = el('div', 'bom-pop');
  div.append(el('b', null, `${al.title} – etappe ${k + 1}`), el('div', null, al.text));
  div.append(el('div', 'muted', al.c.type === 107 ? 'Kilde: NVDB, værutsatt veg' : 'Kilde: NVDB, periodevis vegstengning'));
  const a = el('a', 'btn sm ghost', 'Sjekk vegmeldinger');
  a.href = 'https://www.vegvesen.no/trafikk/';
  a.target = '_blank'; a.rel = 'noopener';
  div.append(a);
  return div;
}

// ===== Eiendom (Kartverkets åpne eiendoms-API): gnr/bnr og kommune der bommen eller punktet ligger =====
const propCache = new Map();
const kommuneCache = new Map();
async function propertyAt(lat, lon) {
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  if (!propCache.has(key)) {
    propCache.set(key, (async () => {
      const res = await fetch(`https://ws.geonorge.no/eiendom/v1/punkt?nord=${lat}&ost=${lon}&koordsys=4258&radius=15&treffPerSide=1`);
      if (!res.ok) throw new Error(res.status);
      const e = (await res.json()).eiendom?.[0];
      if (!e) return null;
      const knr = e.kommunenummer;
      if (!kommuneCache.has(knr)) {
        kommuneCache.set(knr, fetch(`https://ws.geonorge.no/kommuneinfo/v1/kommuner/${knr}`)
          .then(r => (r.ok ? r.json() : null)).then(k => k?.kommunenavn || null).catch(() => null));
      }
      return { knr, gnr: e.gardsnummer, bnr: e.bruksnummer, fnr: e.festenummer || 0, snr: e.seksjonsnummer || 0, kommune: await kommuneCache.get(knr) };
    })().catch(err => { propCache.delete(key); throw err; }));
  }
  return propCache.get(key);
}
// Lite felt som fylles inn når svaret kommer: «Eiendom 238/1 · Gausdal», lenke til Se eiendom og kopier-knapp
function propertyBlock(lat, lon, why) {
  const box = el('div', 'prop-box');
  const head = el('div', 'prop-head');
  head.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11z"/><path d="M9 20v-6h6v6"/></svg>';
  const txt = el('span', null, 'Henter eiendom …');
  head.append(txt);
  box.append(head);
  propertyAt(lat, lon).then(p => {
    if (!p) { txt.textContent = 'Fant ingen eiendom her'; return; }
    const id = `${p.gnr}/${p.bnr}${p.fnr ? `/${p.fnr}` : ''}`;
    txt.replaceChildren(el('b', null, `Eiendom ${id}`), document.createTextNode(` · ${p.kommune || `kommune ${p.knr}`}`));
    if (why) box.append(el('div', 'prop-why', why));
    const acts = el('div', 'prop-acts');
    const see = el('a', 'btn sm ghost', 'Se eier (Kartverket)');
    see.href = `https://seeiendom.kartverket.no/eiendom/${p.knr}/${p.gnr}/${p.bnr}/${p.fnr}/${p.snr}`;
    see.target = '_blank'; see.rel = 'noopener';
    const copy = el('button', 'btn sm ghost', 'Kopier');
    copy.type = 'button';
    copy.onclick = async () => {
      const t = `${p.kommune || p.knr} kommune, gnr. ${p.gnr} bnr. ${p.bnr}${p.fnr ? ` fnr. ${p.fnr}` : ''}`;
      try { await navigator.clipboard.writeText(t); copy.textContent = 'Kopiert ✓'; } catch { prompt('Kopier:', t); }
    };
    acts.append(see, copy);
    box.append(acts);
  }).catch(() => { txt.textContent = 'Eiendomsinfo ikke tilgjengelig (uten nett?)'; });
  return box;
}

function barrierPopup(b) {
  const div = el('div', 'bom-pop');
  const cat = BARRIER_CAT[b.cat];
  div.append(el('b', null, cat.label));
  const kind = [b.type, b.fn].filter(Boolean).join(' · ');
  if (kind) div.append(el('div', 'muted', kind));
  const where = [b.addr, b.road].filter(Boolean).join(' · ');
  if (where) div.append(el('div', null, where));
  div.append(el('div', null, cat.desc));
  if (b.owner) div.append(el('div', 'muted', `Eier: ${b.owner}`));
  if (b.closedDays) div.append(el('div', 'muted', `Stengt: ${b.closedDays}`));
  if (b.note) div.append(el('div', 'muted', `Merknad: ${b.note}`));
  if (b.cat !== 'open' && b.cat !== 'toll') {
    div.append(propertyBlock(b.lat, b.lon, 'Grunneier å kontakte om nøkkel eller tillatelse'));
    const ob = window.ownerBlock?.(b); if (ob) div.append(ob);
  }
  const has = state.keys.has(b.id);
  let status;
  if (has) status = 'Du har nøkkel/tillatelse – bilruter kan gå gjennom.';
  else if (b.cat === 'blocked') status = 'Bilruter går aldri gjennom her.';
  else if (b.cat === 'locked' || b.cat === 'remote') {
    status = $('barrierMode').value === 'key' ? 'Du har valgt «Jeg har bomnøkkel».' : 'Bilruter unngår bommen hvis det finnes annen vei.';
  } else status = `Bilruter kan passere (+${GATE_SECONDS / 60} min).`;
  div.append(el('div', 'bom-status', status));
  if (b.cat !== 'open' && b.cat !== 'toll') {
    const btn = el('button', `btn sm ${has ? 'ghost' : 'success'}`,
      has ? 'Fjern nøkkel/tillatelse' : (b.cat === 'blocked' ? 'Sperringen er åpen for meg' : 'Jeg har nøkkel/tillatelse'));
    btn.onclick = () => {
      if (has) state.keys.delete(b.id); else state.keys.add(b.id);
      map.closePopup();
      state.plans = {}; state.planned.clear();
      invalidatePlan();
      toast('Bomstatus endret – lag planen på nytt');
    };
    div.append(btn);
  }
  return div;
}

// Innstillinger som endrer selve ruten
for (const id of ['profileSelect', 'criterionSelect', 'optimizeCheck', 'returnHome', 'barrierMode']) {
  $(id).addEventListener('change', () => { if (id === 'profileSelect') drawNetwork(); state.plans = {}; state.planned.clear(); invalidatePlan(); });
}
// Innstillinger som bare endrer visning/tider
for (const id of ['startTime', 'sampleMin']) {
  $(id).addEventListener('change', () => { if (state.plan) renderPlan(); save(); });
}
$('colorByType').addEventListener('change', () => { drawPlan(false); save(); });
$('bomDisplay').addEventListener('change', () => { drawBarriers(); save(); });
for (const id of ['bufferInput', 'crsSelect', 'saMode', 'saUnit', 'saLimit', 'saAutoLoad', 'dayHours']) $(id).addEventListener('change', save);

$('printBtn').onclick = () => {
  document.querySelectorAll('#timeline details').forEach(d => { d.open = true; });
  window.print();
};

// ================= Rekkeviddeanalyse =================
function setAnalysisPoint(lat, lon) {
  state.analysisPoint = { name: 'Analysepunkt', lat, lon };
  analysisLayer.clearLayers();
  const icon = pinIcon('analysis', 'A');
  const marker = L.marker([lat, lon], { icon, draggable: true, title: 'Analysepunkt – dra for å flytte' }).addTo(analysisLayer);
  marker.on('dragend', () => {
    const ll = marker.getLatLng();
    state.analysisPoint.lat = ll.lat;
    state.analysisPoint.lon = ll.lng;
    $('saOrigin').value = 'A';
    runServiceArea();
  });
  renderOrigins();
  $('saOrigin').value = 'A';
}

function renderOrigins() {
  const sel = $('saOrigin');
  const prev = sel.value;
  const opts = [];
  if (state.analysisPoint) opts.push(new Option('Analysepunkt (klikket i kart)', 'A'));
  if (state.home) opts.push(new Option(`Hjem – ${state.home.name}`, 'H'));
  state.points.forEach((p, i) => opts.push(new Option(`Prøvepunkt ${p.name}`, String(i))));
  sel.replaceChildren(...opts);
  if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
}

function saOrigin() {
  const v = $('saOrigin').value;
  if (v === 'A') return state.analysisPoint;
  if (v === 'H') return state.home;
  return state.points[Number(v)];
}

$('saPickBtn').onclick = () => setClickMode('analysis');
$('saBtn').onclick = () => runServiceArea();
// Tegnforklaring for rekkevidde: fargeskala med verdier, eller én linje per transportmiddel
function renderSaLegend(modes, limit, unit, isTime) {
  const box = $('saLegend');
  box.replaceChildren();
  box.hidden = false;
  const o = saOrigin();
  const originTag = $('saOrigin').value === 'A' ? 'A' : $('saOrigin').value === 'H' ? 'H' : (o?.name || 'P');
  if (modes.length === 1) {
    const n = SA_COLORS.length;
    const step = limit / n;
    const fmtV = v => (isTime ? String(Math.round(v * 10) / 10).replace('.', ',') : nf1.format(v));
    box.append(el('div', 'sa-leg-title', `${MODES[modes[0]].label} – ${isTime ? 'reisetid i minutter' : 'avstand i km'} fra startpunktet`));
    const bar = el('div', 'sa-bar');
    SA_COLORS.forEach(c => { const i = el('i'); i.style.background = c; bar.append(i); });
    const ticks = el('div', 'sa-ticks');
    for (let k = 0; k <= n; k++) ticks.append(el('span', null, fmtV(step * k)));
    const ends = el('div', 'sa-ends');
    ends.append(el('span', null, 'Nær'), el('span', null, 'Ved grensen'));
    box.append(bar, ticks, ends);
  } else {
    box.append(el('div', 'sa-leg-title', `Rekkevidde innen ${limit} ${unit}`));
    for (const m of modes) {
      const row = el('div', 'sa-row');
      const sw = el('i', 'sa-line');
      sw.style.background = MODES[m].color;
      sw.style.height = `${MODES[m].weight}px`;
      row.append(sw, el('span', null, `${MODES[m].label} (${MODES[m].maxKmh} km/t maks)`));
      box.append(row);
    }
  }
  const start = el('div', 'sa-row');
  start.append(el('b', 'sa-start', originTag.length > 3 ? originTag.slice(0, 3) : originTag), el('span', null, 'Startpunkt'));
  box.append(start);
  if (modes.length === 1) {
    const ring = el('div', 'sa-row');
    ring.append(el('i', 'sa-ring'), el('span', null, 'Prøvepunkt innen grensen (ringfarge = tid/avstand)'));
    box.append(ring);
  }
  const off = el('div', 'sa-row muted');
  off.append(el('i', 'sa-line none'), el('span', null, 'Veg uten farge = utenfor grensen'));
  box.append(off);
}

$('saClearBtn').onclick = () => {
  $('saLegend').hidden = true;
  saLayer.clearLayers();
  analysisLayer.clearLayers();
  state.analysisPoint = null;
  renderOrigins();
  setStatus('saSummary', '');
};

function runServiceArea() {
  return withBusy('Beregner rekkevidde …', async () => {
    const origin = saOrigin();
    if (!origin) { setStatus('saSummary', 'Klikk i kartet for et analysepunkt, eller velg Hjem/prøvepunkt.', true); return; }
    const isTime = $('saUnit').value === 'time';
    const limit = Number($('saLimit').value);
    if (!(limit > 0)) { setStatus('saSummary', 'Ugyldig grense.', true); return; }
    const modeSel = $('saMode').value;
    const modes = modeSel === 'alle' ? ['bil', 'sykkel', 'gange'] : [modeSel];

    if ($('saAutoLoad').checked) {
      const radiusKm = isTime ? (limit / 60) * Math.max(...modes.map(m => MODES[m].maxKmh)) : limit;
      try {
        await ensureNetwork(padBounds(L.latLngBounds([[origin.lat, origin.lon]]), Math.min(radiusKm, 25) + 0.5));
      } catch (err) { setStatus('saSummary', `Feil ved henting: ${err.message}`, true); return; }
    }
    if (!state.segments.size) { setStatus('saSummary', 'Hent vegnett fra NVDB først.', true); return; }

    saLayer.clearLayers();
    const maxCost = isTime ? limit * 60 : limit * 1000;
    const unit = isTime ? 'min' : 'km';
    const fmt = c => (isTime ? Math.round(c / 60) : nf1.format(c / 1000));
    const lines = [];
    const allBounds = L.latLngBounds([[origin.lat, origin.lon]]);
    const others = state.points.filter(p => p !== origin);

    for (const m of modes) {
      $('busyText').textContent = `Beregner rekkevidde: ${MODES[m].label} …`;
      await tick();
      const g = getGraph(m);
      if (!g.N) { lines.push(`${MODES[m].label}: ingen veger i området.`); continue; }
      const src = nearestNode(g, origin.lat, origin.lon);
      const w = costWeights(g, m, isTime ? 'time' : 'len');
      const { dist } = dijkstra(g, src, w, { maxCost });

      const bins = modes.length === 1 ? SA_COLORS.map(() => []) : [[]];
      for (let a = 0; a < g.M; a++) {
        const u = g.src[a], du = dist[u];
        if (du + w[a] > maxCost) continue;
        const b = Math.min(bins.length - 1, Math.floor((du / maxCost) * bins.length));
        bins[b].push([[g.lat[u], g.lon[u]], [g.lat[g.tgt[a]], g.lon[g.tgt[a]]]]);
      }
      bins.forEach((segs, b) => {
        if (!segs.length) return;
        const color = modes.length === 1 ? SA_COLORS[b] : MODES[m].color;
        const weight = modes.length === 1 ? 4 : MODES[m].weight;
        const pl = L.polyline(segs, { color, weight, opacity: 0.8, interactive: false }).addTo(saLayer);
        allBounds.extend(pl.getBounds());
      });

      const reached = others
        .map(p => ({ p, c: dist[nearestNode(g, p.lat, p.lon)] }))
        .filter(x => x.c <= maxCost)
        .sort((x, y) => x.c - y.c);
      // Ring rundt prøvepunkter som nås, i fargen for avstanden/tiden
      if (modes.length === 1) {
        for (const x of reached) {
          const b = Math.min(SA_COLORS.length - 1, Math.floor((x.c / maxCost) * SA_COLORS.length));
          L.circleMarker([x.p.lat, x.p.lon], { radius: 15, color: '#ffffff', weight: 6, fill: false, interactive: false }).addTo(saLayer);
          L.circleMarker([x.p.lat, x.p.lon], { radius: 15, color: SA_COLORS[b], weight: 3.5, fill: false })
            .bindTooltip(`${x.p.name}: ${fmt(x.c)} ${unit}`).addTo(saLayer);
        }
      }
      let line = `${MODES[m].label}: ${reached.length} av ${others.length} prøvepunkter innen ${limit} ${unit}`;
      if (reached.length) line += ` – nærmest: ${reached[0].p.name} (${fmt(reached[0].c)} ${unit})`;
      const snap = haversine(origin.lat, origin.lon, g.lat[src], g.lon[src]);
      if (snap > 50) line += `. Startpunktet er ${fmtDist(snap)} fra veg`;
      lines.push(line);
    }
    setStatus('saSummary', lines.join('\n'));
    renderSaLegend(modes, limit, unit, isTime);
    fitMap(allBounds);
    if (!state.stats.explored) { state.stats.explored = true; checkAchievements(); save(); }
  });
}

// ================= Eksport =================
function planRows() {
  const plan = state.plan;
  if (!plan) return null;
  const visits = computeTimes(plan);
  return visits.map((v, k) => ({ v, k, label: stopLabel(v.stop), leg: plan.legs[k] }));
}

const xmlEsc = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const fileBase = () => `dagsplan-${dayName(state.activeDay).toLowerCase().replace(/[^a-z0-9æøå]+/g, '-').replace(/^-|-$/g, '')}`;

function requirePlan() {
  if (state.plan) return true;
  setStatus('planStatus', 'Lag en dagsplan først.', true);
  return false;
}

$('exportGpx').onclick = () => {
  if (!requirePlan()) return;
  const { g, legs } = state.plan;
  const seen = new Set();
  const wpts = planRows().filter(r => !seen.has(r.v.stop) && seen.add(r.v.stop)).map(r =>
    `  <wpt lat="${r.v.stop.ref.lat.toFixed(7)}" lon="${r.v.stop.ref.lon.toFixed(7)}"><name>${xmlEsc(`${r.label} ${r.v.stop.ref.name}`)}</name></wpt>`).join('\n');
  const trk = legs.filter(l => l.arcs.length).map((l, k) =>
    `  <trk><name>Etappe ${k + 1}</name><trkseg>\n${arcsToCoords(g, l.arcs).map(([la, lo]) => `    <trkpt lat="${la.toFixed(7)}" lon="${lo.toFixed(7)}"/>`).join('\n')}\n  </trkseg></trk>`).join('\n');
  download(`${fileBase()}.gpx`, `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Feltplanlegger geokjemisk kartlegging" xmlns="http://www.topografix.com/GPX/1/1">
${wpts}
${trk}
</gpx>`, 'application/gpx+xml');
};

$('exportGeojson').onclick = () => {
  if (!requirePlan()) return;
  const { g } = state.plan;
  const features = [];
  for (const { v, label, leg, k } of planRows()) {
    const s = v.stop;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [s.ref.lon, s.ref.lat] },
      properties: {
        rekkefolge: k + 1, bokstav: label, navn: s.ref.name, type: s.kind === 'home' ? 'hjem' : 'prøvepunkt',
        ankomst: fmtClock(v.arrive), avreise: fmtClock(v.depart), avstand_til_veg_m: Math.round(s.snapDist), ...(s.ref.attrs || {}),
      },
    });
    if (leg && leg.arcs.length) {
      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: arcsToCoords(g, leg.arcs).map(([la, lo]) => [lo, la]) },
        properties: {
          etappe: k + 1, lengde_m: Math.round(leg.len), tid_min: Math.round(leg.time / 60),
          veibeskrivelse: leg.steps.map(st => `${st.text} (${fmtDist(st.len)})`).join(' | '),
          ...Object.fromEntries([...leg.classes].map(([c, len]) => [`m_${ROAD_CLASSES[c].label}`, Math.round(len)])),
        },
      });
    }
  }
  download(`${fileBase()}.geojson`, JSON.stringify({ type: 'FeatureCollection', features }, null, 1), 'application/geo+json');
};

$('exportCsv').onclick = () => {
  if (!requirePlan()) return;
  const csvEsc = s => {
    let v = String(s ?? '');
    if (/^[=+\-@]/.test(v)) v = `'${v}`; // hindrer formelinjeksjon i Excel
    return /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const rows = [['rekkefolge', 'bokstav', 'navn', 'lat', 'lon', 'ankomst', 'avreise', 'gange_til_veg_m', 'neste_etappe_km', 'neste_etappe_min', 'via', 'tatt']];
  for (const { v, k, label, leg } of planRows()) {
    const s = v.stop;
    const via = leg ? [...new Set(leg.steps.map(st => roadShort(st.seg)).filter(Boolean))].slice(0, 4).join(', ') : '';
    rows.push([k + 1, label, s.ref.name, s.ref.lat.toFixed(6), s.ref.lon.toFixed(6), fmtClock(v.arrive), fmtClock(v.depart),
      Math.round(s.snapDist), leg ? nf1.format(leg.len / 1000) : '', leg ? Math.round(leg.time / 60) : '', via, s.ref.done ? 'ja' : '']);
  }
  download(`${fileBase()}.csv`, '\uFEFF' + rows.map(r => r.map(csvEsc).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
};

// ================= Spill: XP, nivå og prestasjoner =================
const XP_PER_LEVEL = 400;
const LEVEL_TITLES = ['Feltassistent', 'Prøvetaker', 'Feltgeolog', 'Geokjemiker', 'Seniorgeolog', 'Malmjeger', 'Legendarisk prospektør'];
function levelInfo(xp) {
  const lvl = Math.floor(xp / XP_PER_LEVEL) + 1;
  return { lvl, title: LEVEL_TITLES[Math.min(lvl - 1, LEVEL_TITLES.length - 1)], into: xp % XP_PER_LEVEL };
}

const planPoints = () => (state.plan ? [...state.plan.letterOf.keys()] : []);
const planDone = () => planPoints().filter(p => p.done).length;
const planClassLen = c => (state.plan ? state.plan.legs.reduce((s, l) => s + (l.classes.get(c) || 0), 0) : 0);
const sampleXp = stop => 100 + Math.min(150, Math.round((stop?.snapDist || 0) / 10));

function nextTarget() {
  const plan = state.plan;
  if (!plan) return null;
  for (const si of plan.order) {
    const s = plan.stops[si];
    if (s.kind === 'point' && !s.ref.done) return s;
  }
  return null;
}

const ACHIEVEMENTS = [
  { id: 'base', icon: 'home', title: 'Basecamp', desc: 'Sett basecamp for feltarbeidet.', test: () => !!state.home },
  { id: 'planner', icon: 'route', title: 'Strateg', desc: 'Lag din første dagsplan.', test: () => !!state.plan },
  { id: 'first', icon: 'flag', title: 'Første prøve', desc: 'Ta din første prøve.', test: () => state.stats.samples >= 1 },
  { id: 'five', icon: 'target', title: 'Femmer', desc: 'Ta 5 prøver i én dagsplan.', test: () => planDone() >= 5 },
  { id: 'mission', icon: 'trophy', title: 'Oppdrag fullført', desc: 'Ta alle prøvene i en dagsplan.', test: () => planPoints().length > 0 && planDone() === planPoints().length },
  { id: 'forest', icon: 'tree', title: 'Skogsbilveg-veteran', desc: 'Planlegg en dag med over 5 km skogsbilveg.', test: () => planClassLen('S') >= 5000 },
  { id: 'early', icon: 'sun', title: 'Morgenfugl', desc: 'Planlegg avreise før kl. 07:30.', test: () => !!state.plan && parseClock($('startTime').value) < 7.5 * 3600 },
  { id: 'explorer', icon: 'compass', title: 'Utforsker', desc: 'Kjør en rekkeviddeanalyse.', test: () => !!state.stats.explored },
  { id: 'samples25', icon: 'star', title: 'Kvartsjef', desc: 'Ta 25 prøver totalt.', test: () => state.stats.samples >= 25 },
  { id: 'samples100', icon: 'zap', title: 'Hundre prøver', desc: 'Ta 100 prøver totalt.', test: () => state.stats.samples >= 100 },
];

function awardXp(amount) {
  const before = levelInfo(state.stats.xp).lvl;
  state.stats.xp = Math.max(0, state.stats.xp + amount);
  const after = levelInfo(state.stats.xp);
  if (after.lvl > before) {
    setTimeout(() => { toast(`Nivå ${after.lvl}: ${after.title}`, 'level'); stamp(`Nivå ${after.lvl}`, 'level'); }, 1400);
  }
}

function checkAchievements() {
  let unlocked = 0;
  for (const a of ACHIEVEMENTS) {
    if (state.stats.ach[a.id] || !a.test()) continue;
    state.stats.ach[a.id] = Date.now();
    awardXp(50);
    setTimeout(() => toast(`Nytt merke: ${a.title} (+50 XP)`, 'ach'), 400 + unlocked * 700);
    unlocked++;
  }
  if (unlocked) { updateHud(); save(); }
}

function setDone(p, done) {
  if (!!p.done === done) return;
  if (done) {
    const stop = state.plan?.stops.find(s => s.ref === p);
    p.xp = sampleXp(stop);
    p.done = true;
    state.stats.samples++;
    awardXp(p.xp);
    toast(`${p.name} tatt  +${p.xp} XP`, 'xp');
    stamp('Tatt');
    setTimeout(() => window.onSampleTaken?.(p), 350); // registreringsskjema (field.js)
  } else {
    awardXp(-(p.xp || 0));
    state.stats.samples = Math.max(0, state.stats.samples - 1);
    p.done = false;
    p.xp = 0;
  }
  renderPoints();
  if (state.plan) renderPlan();
  checkAchievements();
  save();
}

function updateHud() {
  const { lvl, title, into } = levelInfo(state.stats.xp);
  $('lvlNum').textContent = lvl;
  $('lvlTitle').textContent = title;
  $('xpFill').style.width = `${(into / XP_PER_LEVEL) * 100}%`;
  $('xpText').textContent = `${into} / ${XP_PER_LEVEL} XP`;
  const total = planPoints().length, done = planDone();
  $('pips').replaceChildren(...planPoints().map(p => el('i', p.done ? 'on' : '')));
  $('ringText').textContent = total ? `${done}/${total}` : '–';
  const nt = nextTarget();
  $('nextTarget').textContent = !state.plan ? 'Ingen plan ennå' : (nt ? `Neste: ${stopLabel(nt)} – ${nt.ref.name}` : 'Alle prøver tatt!');
  $('trophyCount').textContent = String(Object.keys(state.stats.ach).length);
  $('hudDay').textContent = dayName(state.activeDay);

  const nToday = state.points.filter(p => p.day === state.activeDay).length;
  $('questHome').dataset.state = state.home ? 'done' : 'active';
  $('questPoints').dataset.state = nToday ? 'done' : (state.home ? 'active' : 'idle');
  $('questPlan').dataset.state = state.plan ? 'done' : (nToday ? 'active' : 'idle');
}

function renderMissionCard(plan) {
  const box = $('missionCard');
  box.replaceChildren();
  const total = plan.letterOf.size, done = planDone();
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = nextTarget();
  const card = el('div', `mission${next ? '' : ' complete'}`);
  card.append(el('div', 'kicker', `${dayName(state.activeDay)} · ${next ? 'Neste mål' : 'Fullført'}`));
  const h = el('h3');
  if (next) h.append(el('span', 'badge', stopLabel(next)), next.ref.name);
  else h.append(svgIcon('trophy'), 'Alle prøver tatt!');
  card.append(h);
  const k = next ? plan.order.indexOf(plan.stops.indexOf(next)) : -1;
  const leg = k > 0 ? plan.legs[k - 1] : null;
  card.append(el('div', 'meta', next
    ? `${leg ? `${fmtDist(leg.len)} · ${fmtDur(leg.time)} fra forrige stopp · ` : ''}Belønning +${sampleXp(next)} XP`
    : `Godt jobbet! ${done} prøver samlet i dag.`));
  const pr = el('div', 'progress');
  const fill = el('span');
  fill.style.width = `${pct}%`;
  pr.append(fill);
  const pt = el('div', 'progress-text');
  pt.append(el('span', null, `${done} av ${total} prøver`), el('span', null, `${pct} %`));
  card.append(pr, pt);
  const row = el('div', 'btn-row');
  if (next) {
    if (k > 0) {
      const nav = el('button', 'btn ghost sm');
      nav.append(svgIcon('route'), 'Vis veien');
      nav.onclick = () => openLeg(k - 1);
      row.append(nav);
    }
    const ok = el('button', 'btn success sm');
    ok.append(svgIcon('check'), 'Prøve tatt');
    ok.onclick = () => setDone(next.ref, true);
    row.append(ok);
  } else {
    const idx = state.days.findIndex(d => d.id === state.activeDay);
    const nextDay = state.days[idx + 1];
    const nd = el('button', 'btn primary sm');
    nd.append(svgIcon('sun'), nextDay ? `Gå til ${nextDay.name}` : 'Legg til ny dag');
    nd.onclick = () => { if (nextDay) { switchDay(nextDay.id); switchTab(state.plan ? 'plan' : 'mission'); } else addDay(); };
    row.append(nd);
  }
  card.append(row);
  box.append(card);
}

function openLeg(k) {
  const det = document.querySelector(`.tl-leg[data-leg="${k}"] details`);
  if (!det) return;
  det.open = true;
  det.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderTrophies() {
  const { lvl, title } = levelInfo(state.stats.xp);
  const row = $('statsRow');
  row.replaceChildren();
  for (const [v, l] of [[`${lvl}`, title], [`${state.stats.xp}`, 'XP totalt'], [`${state.stats.samples}`, 'Prøver tatt']]) {
    const c = el('div', 'card');
    c.append(el('div', 'v', v), el('div', 'l', l));
    row.append(c);
  }
  const list = $('achList');
  list.replaceChildren();
  for (const a of ACHIEVEMENTS) {
    const got = state.stats.ach[a.id];
    const li = el('li', got ? '' : 'locked');
    const ic = el('div', 'ach-icon');
    ic.append(svgIcon(a.icon));
    const tx = el('div');
    tx.append(el('b', null, a.title), el('small', null, got ? `${a.desc} · ${new Date(got).toLocaleDateString('nb-NO')}` : a.desc));
    li.append(ic, tx);
    list.append(li);
  }
}

// ================= Flere dager =================
const dayName = id => state.days.find(d => d.id === id)?.name || 'ingen dag';
function dayShort(id) {
  const i = state.days.findIndex(d => d.id === id);
  return i >= 0 ? `D${i + 1}` : '–';
}

function assignDay(p, day) {
  if (day != null && day === state.activeDay && !askUnlockAdd()) return;
  const old = p.day;
  const removingFromActive = old === state.activeDay && day !== state.activeDay;
  const wasActive = missionActive();
  p.day = day;
  if (old != null) { delete state.plans[old]; state.planned.delete(old); }
  if (day != null) { delete state.plans[day]; state.planned.delete(day); }
  if (removingFromActive && wasActive) { replanActiveDay(`${p.name} er tatt ut – ruten er oppdatert`); return; }
  invalidatePlan();
}

// Fjern et prøvepunkt helt. Ligger det i et startet oppdrag, lages ruten på nytt uten punktet.
function removePoint(i) {
  const p = state.points[i];
  if (!p) return;
  if (p.sample && !confirm(`${p.name} har registrert prøve ${p.sample.id}. Slette punktet og prøvedataene?`)) return;
  const inActive = p?.day === state.activeDay && missionActive();
  state.points.splice(i, 1);
  if (inActive) replanActiveDay(`${p.name} er slettet – ruten er oppdatert`);
  else if (p.day === state.activeDay) invalidatePlan();
  else { delete state.plans[p.day]; renderPoints(); save(); } // andre dager: la ruten for denne dagen være i fred
  toast(`${p.name} er slettet`, 'info', { label: 'Angre', fn: () => {
    state.points.splice(Math.min(i, state.points.length), 0, p);
    refreshAfterEdit([p], `${p.name} er tilbake`);
  } });
}
// Etter en endring av punkter: lag ruten på nytt hvis dagen er i gang, ellers bare tegn på nytt
function refreshAfterEdit(pts, msg) {
  if (pts.some(p => p.day === state.activeDay) && missionActive()) replanActiveDay(msg);
  else {
    for (const p of pts) if (p.day != null) { delete state.plans[p.day]; if (p.day === state.activeDay) invalidatePlan(); }
    renderPoints(); save(); toast(msg, 'info');
  }
}

function missionActive() { return !!state.plan || state.planned.has(state.activeDay); }

// Oppdraget lukkes ikke når et punkt fjernes: ruten lages på nytt med de punktene som er igjen
function replanActiveDay(msg) {
  const day = state.activeDay;
  invalidatePlan();
  const left = state.points.filter(p => p.day === day).length;
  if (!left) return;
  state.planned.add(day);
  save();
  const run = () => (state.busy ? setTimeout(run, 200) : state.activeDay === day && withBusy('Oppdaterer ruten …', async () => {
    try {
      await makePlan({ silent: true });
      if (state.plan) toast(msg, 'info');
      else { state.planned.delete(day); save(); }
    } catch (err) {
      toast('Fikk ikke oppdatert ruten – trykk «Fortsett oppdraget»', 'warn');
    }
  }));
  setTimeout(run);
}

function switchDay(id) {
  if (id === state.activeDay) return;
  if (state.plan) state.plans[state.activeDay] = state.plan;
  const prevHome = state.home;
  state.activeDay = id;
  // Hver dag har sin egen basecamp. En ny dag uten basecamp starter med samme som dagen før (kan endres).
  if (!(id in state.homes)) state.homes[id] = prevHome ? { ...prevHome } : null;
  state.home = state.homes[id] || null;
  state.plan = state.plans[id] || null;
  state.hlLeg = null;
  // Lagret oppdrag for dagen lastes ikke automatisk – «Fortsett oppdraget» står klar til man velger det selv
  state.unlockAdd = false;
  setTimeout(updateAddBtn);
  routeLayer.clearLayers();
  highlightLayer.clearLayers();
  arrowLayer.clearLayers();
  if (state.plan) drawPlan(true);
  setStatus('planStatus', '');
  renderHome();
  renderOrigins();
  renderPoints();
  renderPlan();
  drawBarriers();
  save();
  fitDay(id);
}

// Zoom til prøvene som skal tas den dagen (basecamp tas ikke med – den kan ligge langt unna og
// gjøre at kartet zoomer helt ut). Én prøve: zoom inn på den. Ingen prøver: til basecamp, om den finnes.
function fitDay(id) {
  const ll = state.points.filter(p => p.day == id).map(p => [p.lat, p.lon]);
  if (!ll.length) { if (state.home) flyMap([state.home.lat, state.home.lon], 13); return; }
  if (ll.length === 1) { flyMap(ll[0], 15); return; }
  fitMap(L.latLngBounds(ll), { maxZoom: 15 });
}

// Dagsplanen huskes: lages automatisk på nytt (samme punkter og innstillinger gir samme rute)
async function restoreActivePlan() {
  const day = state.activeDay;
  if (state.plan || !state.planned.has(day)) return;
  await withBusy(`Henter ${dayName(day).toLowerCase()} …`, async () => {
    try {
      await makePlan({ silent: true });
    } catch (err) {
      toast('Fikk ikke hentet dagsplanen – trykk «Start oppdraget» for å prøve igjen', 'warn');
      return;
    }
    if (!state.plan && state.activeDay === day) { state.planned.delete(day); save(); }
  });
}

// Ved oppstart: spør om pågående oppdrag skal lastes inn igjen (henter vegnett og rute, tar litt tid),
// eller om appen bare skal starte. Velger man «Ikke nå», er oppdraget fortsatt lagret og kan hentes med
// «Fortsett oppdraget» når man vil.
function askResume() {
  const day = state.activeDay;
  if (state.plan || !state.planned.has(day)) return;
  const pts = state.points.filter(p => p.day === day);
  const done = pts.filter(p => p.done).length;
  const card = el('div', 'update-card resume-card');
  card.setAttribute('role', 'dialog');
  const txt = el('div', 'uc-text');
  txt.append(el('b', null, `Fortsette ${dayName(day).toLowerCase()}?`),
    el('span', null, `${done} av ${pts.length} prøver tatt. Vil du laste inn ruten igjen, eller bare åpne appen?`));
  const later = el('button', 'btn ghost sm', 'Ikke nå');
  const go = el('button', 'btn primary sm', 'Last inn ruten');
  later.type = go.type = 'button';
  const close = () => { card.classList.add('out'); setTimeout(() => card.remove(), 250); };
  later.onclick = () => { close(); toast('Oppdraget er lagret – trykk «Fortsett oppdraget» nederst på kartet når du er klar', 'info'); };
  go.onclick = () => { close(); restoreActivePlan(); };
  const acts = el('div', 'uc-acts');
  acts.append(later, go);
  card.append(txt, acts);
  // Vent til oppstartsskjermen er borte, så kortet ikke ligger bak den
  setTimeout(() => document.body.append(card), Math.max(0, 2000 - (performance.now() - (window.__splashT0 || 0))));
}

function addDay() {
  const id = Math.max(0, ...state.days.map(d => d.id)) + 1;
  state.days.push({ id, name: `Dag ${state.days.length + 1}` });
  switchDay(id);
  switchTab('mission');
  toast(`${dayName(id)} lagt til – huk av punktene for dagen`);
}

function removeDay(id) {
  if (state.days.length < 2) return;
  if (!confirm(`Slette ${dayName(id)}? Punktene blir liggende uten dag.`)) return;
  state.points.forEach(p => { if (p.day === id) p.day = null; });
  delete state.plans[id];
  delete state.homes[id];
  state.planned.delete(id);
  state.days = state.days.filter(d => d.id !== id);
  state.days.forEach((d, i) => { if (/^Dag \d+$/.test(d.name)) d.name = `Dag ${i + 1}`; });
  if (state.activeDay === id) {
    state.plan = null;
    state.activeDay = -1;
    switchDay(state.days[0].id);
  } else {
    renderPoints();
    save();
  }
}

function renderDayBar() {
  const bar = $('dayBar');
  bar.replaceChildren();
  for (const d of state.days) {
    const pts = state.points.filter(p => p.day === d.id);
    const nDone = pts.filter(p => p.done).length;
    const active = d.id === state.activeDay;
    const b = el('button', `day-chip${active ? ' active' : ''}${pts.length && nDone === pts.length ? ' done' : ''}`);
    b.title = active ? 'Dobbeltklikk for å gi nytt navn' : `Bytt til ${d.name}`;
    b.append(el('span', 'day-name', d.name), el('span', 'day-count', pts.length ? `${nDone}/${pts.length}` : '0'));
    b.onclick = () => switchDay(d.id);
    b.ondblclick = () => {
      const name = prompt('Navn på dagen (f.eks. «Tirsdag – nordsiden»):', d.name);
      if (name && name.trim()) { d.name = name.trim().slice(0, 40); renderPoints(); renderPlan(); save(); }
    };
    if (active && state.days.length > 1) {
      const x = el('span', 'day-x', '✕');
      x.title = 'Slett dag';
      x.onclick = e => { e.stopPropagation(); removeDay(d.id); };
      b.append(x);
    }
    bar.append(b);
  }
  const add = el('button', 'day-chip add', '+ Dag');
  add.title = 'Legg til en ny dag';
  add.onclick = addDay;
  bar.append(add);
}

$('distributeBtn').onclick = () => withBusy('Fordeler punkter på dager …', async () => {
  try {
    await distributeDays();
  } catch (err) {
    setStatus('planStatus', `Noe gikk galt: ${err.message}`, true);
  }
});

// Lager én rundtur over alle gjenstående punkter og deler den i dager etter arbeidstid
async function distributeDays() {
  const home = state.home;
  if (!home) { setStatus('planStatus', 'Fordeling på dager krever basecamp (steg 1).', true); return; }
  const pts = state.points.filter(p => !p.done);
  if (!pts.length) { setStatus('planStatus', 'Ingen gjenstående prøvepunkter å fordele.', true); return; }
  const hours = Math.max(1, Number($('dayHours').value) || 8);
  const limit = hours * 3600;
  const profileKey = $('profileSelect').value;
  const stops = [{ ref: home }, ...pts.map(p => ({ ref: p }))];
  const buffer = Math.max(1, Number($('bufferInput').value) || 3);
  await ensureNetwork(padBounds(L.latLngBounds(stops.map(s => [s.ref.lat, s.ref.lon])), buffer));

  stage(56, 62, 'Bygger vegnettverk …');
  await tick();
  stage(62, 95);
  const g = getGraph(profileKey);
  if (!g.N) { setStatus('planStatus', 'Fant ingen veger i området.', true); return; }
  for (const s of stops) {
    s.node = nearestNode(g, s.ref.lat, s.ref.lon);
    s.snapDist = haversine(s.ref.lat, s.ref.lon, g.lat[s.node], g.lon[s.node]);
  }
  const w = costWeights(g, profileKey, 'time', true);
  const nodes = stops.map(s => s.node);
  const D = [];
  for (let i = 0; i < stops.length; i++) {
    sub(i / stops.length, `Beregner reisetider (${i + 1}/${stops.length}) …`);
    await tick();
    const { dist } = dijkstra(g, nodes[i], w, { targets: nodes });
    D.push(nodes.map(t => (Number.isFinite(dist[t]) ? dist[t] : 1e12)));
  }
  stage(95, 99, 'Deler inn i dager …');
  await tick();
  const order = solveTour(D, true);
  const sample = Math.max(0, Number($('sampleMin').value) || 0) * 60;
  const service = i => sample + (stops[i].snapDist >= 30 ? (2 * stops[i].snapDist) / (OFFROAD_KMH / 3.6) : 0);

  const groups = [];
  let cur = [], t = 0;
  for (const i of order.slice(1)) {
    const last = cur.length ? cur[cur.length - 1] : 0;
    const tNew = (cur.length ? t - D[last][0] : 0) + D[last][i] + service(i) + D[i][0];
    if (cur.length && tNew > limit) {
      groups.push(cur);
      cur = [i];
      t = D[0][i] + service(i) + D[i][0];
    } else {
      cur.push(i);
      t = tNew;
    }
  }
  if (cur.length) groups.push(cur);

  // Husk hvilken dag tatte prøver hørte til (dagene får nye nummer)
  state.points.forEach(p => { if (p.sample && !p.sample.day && p.day != null) p.sample.day = dayName(p.day); p.day = null; });
  state.homes = Object.fromEntries(groups.map((_, k) => [k + 1, { ...home }])); // fordelingen er regnet fra denne basecampen
  state.home = state.homes[1];
  state.days = groups.map((_, k) => ({ id: k + 1, name: `Dag ${k + 1}` }));
  groups.forEach((grp, k) => grp.forEach(i => { stops[i].ref.day = k + 1; }));
  state.plans = {}; state.planned.clear();
  state.plan = null;
  state.activeDay = 1;
  toast(`${pts.length} punkter fordelt på ${groups.length} dag${groups.length > 1 ? 'er' : ''} (maks ${hours} t per dag)`);
  await makePlan();
}

// ================= Grensesnitt =================
const TABS = ['mission', 'plan', 'tools'];
const tabEl = id => $(`tab-${id}`);
const currentTab = () => TABS.find(id => !tabEl(id).hidden) || 'mission';
// Fanemarkør: en tynn, oransje «elastisk strek». Ved bytte strekker forkanten seg først mot den nye fanen
// (stiv fjær), og bakkanten følger etter (mykere fjær) – som en strikk. Under sveip følger den fingeren.
const tabBar = document.querySelector('#panel .tabs');
const tabBtns = [...tabBar.querySelectorAll('.tab')];
const tabInk = el('span', 'tab-line');
tabBar.append(tabInk);
const INSET = 0.3; // streken er 40 % av fanebredden, midt under teksten
const line = { l: INSET, r: 1 - INSET, vl: 0, vr: 0, pos: 0, target: 0, raf: 0, last: 0 };
function drawLine() {
  const w = tabBar.clientWidth / TABS.length;
  tabInk.style.transform = `translateX(${line.l * w}px)`;
  tabInk.style.width = `${Math.max(4, (line.r - line.l) * w)}px`;
  const mid = (line.l + line.r) / 2 - 0.5;
  tabBtns.forEach((b, i) => b.classList.toggle('lit', Math.abs(mid - i) < 0.5));
}
function lineStep(now) {
  const dt = Math.min(0.032, (now - (line.last || now)) / 1000 || 0.016);
  line.last = now;
  const tl = line.target + INSET, tr = line.target + 1 - INSET;
  const right = tr > line.r; // på vei mot høyre: høyre kant leder
  const spring = (x, v, t, lead) => {
    const k = lead ? 520 : 200, c = lead ? 42 : 26;
    v += (k * (t - x) - c * v) * dt;
    return [x + v * dt, v];
  };
  [line.l, line.vl] = spring(line.l, line.vl, tl, !right);
  [line.r, line.vr] = spring(line.r, line.vr, tr, right);
  drawLine();
  const still = Math.abs(line.vl) + Math.abs(line.vr) < 0.003 && Math.abs(tl - line.l) + Math.abs(tr - line.r) < 0.002;
  if (still) { line.l = tl; line.r = tr; line.vl = line.vr = 0; line.raf = 0; line.last = 0; drawLine(); return; }
  line.raf = requestAnimationFrame(lineStep);
}
const setInk = (pos, snap) => {
  line.target = pos;
  if (snap || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    line.l = pos + INSET; line.r = pos + 1 - INSET; line.vl = line.vr = 0;
    cancelAnimationFrame(line.raf); line.raf = 0; line.last = 0; drawLine(); return;
  }
  if (!line.raf) line.raf = requestAnimationFrame(lineStep);
};
new ResizeObserver(() => drawLine()).observe(tabBar);
function showTab(name) {
  document.querySelectorAll('.tab').forEach(t => {
    const on = t.dataset.tab === name;
    // Ikonet til fanen man bytter til gjør et lite hopp
    if (on && !t.classList.contains('active')) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); }
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  });
  for (const id of TABS) tabEl(id).hidden = id !== name;
  setInk(TABS.indexOf(name));
}
// Legg nabosiden over/under den synlige, så begge kan bevege seg samtidig
function placeBeside(cur, nb) {
  nb.hidden = false;
  Object.assign(nb.style, { position: 'absolute', top: `${cur.offsetTop}px`, left: `${cur.offsetLeft}px`,
    width: `${cur.offsetWidth}px`, height: `${cur.offsetHeight}px` });
}
function clearSlide(...els) {
  for (const n of els) if (n) { n.getAnimations().forEach(a => a.cancel()); n.removeAttribute('style'); n.classList.remove('tab-front', 'tab-back'); }
}
// «Glid med dybde»: siden lenger til høyre ligger alltid øverst og glir inn/ut fra kanten med fingeren,
// mens siden under trekker seg litt tilbake (forskyves en firedel, krymper til 96 % og tones ned).
// t = 0: bare «cur» synlig, t = 1: bare «nb» synlig. dir = 1 når nb ligger til høyre.
function depthFrame(cur, nb, dir, t) {
  const w = cur.offsetWidth || 1;
  const front = dir > 0 ? nb : cur, back = dir > 0 ? cur : nb;
  const p = dir > 0 ? t : 1 - t; // hvor langt fremre side har kommet inn (1 = helt inne)
  front.classList.add('tab-front'); back.classList.remove('tab-front');
  back.classList.add('tab-back'); front.classList.remove('tab-back');
  front.style.transform = `translateX(${(1 - p) * w}px)`;
  back.style.transform = `translateX(${-0.25 * w * p}px) scale(${1 - 0.04 * p})`;
  back.style.opacity = String(1 - 0.4 * p);
  front.style.opacity = '';
  front.style.setProperty('--edge', String(Math.min(1, p * 4) * (p < 1 ? 1 : 0)));
}
// Lett fjær med et lite overskudd på slutten (samme følelse som glassdråpen)
const springOut = x => { const c1 = 0.5, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
function tweenDepth(cur, nb, dir, t0, t1, done) {
  const dur = 170 + 150 * Math.abs(t1 - t0);
  const start = performance.now();
  let raf = 0, finished = false;
  const finish = () => { if (finished) return; finished = true; cancelAnimationFrame(raf); done(); };
  const step = now => {
    const x = Math.min(1, (now - start) / dur);
    depthFrame(cur, nb, dir, t0 + (t1 - t0) * springOut(x));
    if (x < 1) raf = requestAnimationFrame(step); else finish();
  };
  raf = requestAnimationFrame(step);
  return finish;
}
let slideBusy = null;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function slideTabs(from, to, dir, t0 = 0) {
  const a = tabEl(from), b = tabEl(to);
  slideBusy?.(); // et pågående bytte avsluttes først
  if (reduceMotion()) { clearSlide(a, b); showTab(to); return; }
  placeBeside(a, b);
  setInk(TABS.indexOf(to));
  slideBusy = tweenDepth(a, b, dir, t0, 1, () => { slideBusy = null; clearSlide(a, b); showTab(to); });
}
function switchTab(name) {
  if (isMobile() && sheet.state === 'peek') setSheet('half');
  const from = currentTab();
  if (from === name) { showTab(name); return; }
  slideTabs(from, name, Math.sign(TABS.indexOf(name) - TABS.indexOf(from)));
}
document.querySelectorAll('.tab').forEach(t => { t.onclick = () => switchTab(t.dataset.tab); });
setInk(TABS.indexOf(currentTab()), true);

// Sveip sidelengs i panelet: sidene følger fingeren med samme dybde-effekt
for (const id of TABS) {
  const body = tabEl(id);
  let sw = null;
  const skip = t => t.closest('input, select, textarea, .wheel, .no-swipe') ||
    [...function* () { for (let n = t; n && n !== body; n = n.parentElement) yield n; }()]
      .some(n => n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX));
  const neighbour = dx => TABS[TABS.indexOf(id) + (dx < 0 ? 1 : -1)];
  body.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || slideBusy || skip(e.target)) return;
    sw = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dx: 0, nb: null, dir: 0, hist: [] };
  });
  body.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      sw.on = true; body.setPointerCapture?.(e.pointerId); body.classList.add('swiping');
    }
    const w = body.clientWidth || 1;
    const nbId = neighbour(dx);
    const nb = nbId ? tabEl(nbId) : null;
    const dir = dx < 0 ? 1 : -1;
    if (nb !== sw.nb) { if (sw.nb) { clearSlide(sw.nb); sw.nb.hidden = true; } clearSlide(body); if (nb) placeBeside(body, nb); sw.nb = nb; }
    sw.dir = dir;
    if (nb) {
      sw.dx = Math.max(-w, Math.min(w, dx));
      depthFrame(body, nb, dir, Math.abs(sw.dx) / w);
    } else {
      sw.dx = dx * 0.22; // motstand i ytterkantene
      body.style.transform = `translateX(${sw.dx}px)`;
    }
    setInk(Math.max(-0.15, Math.min(TABS.length - 0.85, TABS.indexOf(id) - sw.dx / w)));
    sw.hist.push([performance.now(), sw.dx]); if (sw.hist.length > 5) sw.hist.shift();
  });
  const end = e => {
    if (!sw || e.pointerId !== sw.id) return;
    const s = sw; sw = null;
    if (!s.on) return;
    body.classList.remove('swiping');
    const w = body.clientWidth || 1;
    const [t0, x0] = s.hist[0] || [0, 0];
    const v = (s.dx - x0) / Math.max(1, performance.now() - t0); // fart de siste bevegelsene (px/ms)
    const go = s.nb && (Math.abs(s.dx) > w * 0.3 || (Math.abs(v) > 0.35 && Math.sign(v) === Math.sign(s.dx)));
    const t = Math.abs(s.dx) / w;
    if (go) { slideTabs(id, neighbour(s.dx), s.dir, t); return; }
    setInk(TABS.indexOf(id));
    if (!s.nb) {
      body.animate([{ transform: `translateX(${s.dx}px)` }, { transform: 'translateX(0)' }], { duration: 220, easing: 'cubic-bezier(.22,.8,.24,1)' });
      body.style.transform = '';
      return;
    }
    // Tilbake på plass
    slideBusy = tweenDepth(body, s.nb, s.dir, t, 0, () => { slideBusy = null; clearSlide(body, s.nb); s.nb.hidden = true; });
  };
  body.addEventListener('pointerup', end);
  body.addEventListener('pointercancel', e => { if (sw && e.pointerId === sw.id) { if (sw.on) { sw.dx = sw.dx * 0.01; sw.hist = []; end(e); } else sw = null; } });
}
$('goMissionBtn').onclick = () => switchTab('mission');

function syncChips() {
  document.querySelectorAll('#profileChips .chip').forEach(c => {
    const on = c.dataset.value === $('profileSelect').value;
    c.classList.toggle('active', on);
    c.setAttribute('aria-checked', String(on));
  });
}
document.querySelectorAll('#profileChips .chip').forEach(c => {
  c.onclick = () => {
    if ($('profileSelect').value === c.dataset.value) return;
    $('profileSelect').value = c.dataset.value;
    $('profileSelect').dispatchEvent(new Event('change'));
    syncChips();
  };
});

// Lys modus er standard. Byttet animeres: en sirkel som vokser ut fra knappen (View Transitions),
// ellers en myk fargeovergang.
function applyDark() {
  const dark = state.theme === 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12110e' : '#fffdf8');
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', dark ? 'dark' : 'light');
  $('darkBtn').replaceChildren(svgIcon(dark ? 'sun' : 'moon'));
  $('darkBtn').title = dark ? 'Bytt til lys modus' : 'Bytt til mørk modus';
}
$('darkBtn').onclick = e => {
  const btn = $('darkBtn');
  const next = state.theme === 'dark' ? 'light' : 'dark';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  btn.classList.add('spin');
  setTimeout(() => btn.classList.remove('spin'), 500);
  const swap = () => { state.theme = next; applyDark(); save(); };
  if (document.startViewTransition && !reduce) {
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(swap);
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
  } else {
    document.documentElement.classList.add('theme-anim');
    swap();
    setTimeout(() => document.documentElement.classList.remove('theme-anim'), 500);
  }
};

// Logo og tittel oppdaterer appen (henter nyeste versjon)
async function reloadApp() {
  $('brand').classList.add('reloading');
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* ingen service worker */ }
  setTimeout(() => location.reload(), 250);
}
$('brand').onclick = reloadApp;
$('brand').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reloadApp(); } });

// Versjonshistorikk
$('appVersion').textContent = `v${APP_VERSION}`;
$('appVersion2').textContent = APP_VERSION;
$('busyVer').textContent = `Feltoppdrag v${APP_VERSION}`;
function openVersions() {
  const list = $('versionList');
  list.replaceChildren();
  const [latest, ...rest] = CHANGELOG;
  // 1) Nyeste versjon – uthevet, med detaljer
  const top = el('section', `vd-ver vd-latest${latest.v === APP_VERSION ? ' current' : ''}`);
  const th = el('h3', null, `Nytt i ${latest.v}`);
  th.append(el('small', null, latest.date));
  top.append(el('span', 'vd-badge', latest.v === APP_VERSION ? 'Nyeste · du har denne' : 'Nyeste'), th);
  const tu = el('ul');
  for (const it of latest.items) tu.append(el('li', null, it));
  top.append(tu);
  for (const d of RELEASE_DETAILS[latest.v] || []) top.append(el('p', 'vd-detail', d));
  list.append(top);
  // 2) Viktige oppdateringer – kort
  const majors = rest.filter(r => MAJOR_RELEASES[r.v]);
  if (majors.length) {
    const mj = el('section', 'vd-majors');
    mj.append(el('h4', null, 'Viktige oppdateringer'));
    const ul = el('ul');
    for (const r of majors) {
      const li = el('li');
      li.append(el('b', null, r.v), document.createTextNode(` ${MAJOR_RELEASES[r.v]}`));
      ul.append(li);
    }
    mj.append(ul);
    list.append(mj);
  }
  // 3) Hele historikken (kan foldes ut)
  const all = el('details', 'vd-all');
  all.append(el('summary', null, `Alle versjoner (${CHANGELOG.length})`));
  for (const r of rest) {
    const box = el('section', `vd-ver${r.v === APP_VERSION ? ' current' : ''}${MAJOR_RELEASES[r.v] ? ' major' : ''}`);
    const h = el('h3', null, `Versjon ${r.v}`);
    h.append(el('small', null, r.date));
    const ul = el('ul');
    for (const it of r.items) ul.append(el('li', null, it));
    box.append(h, ul);
    all.append(box);
  }
  list.append(all);
  $('versionDialog').showModal();
}
$('versionBtn').onclick = openVersions;
$('appVersion').onclick = e => { e.stopPropagation(); openVersions(); };
$('versionClose').onclick = () => $('versionDialog').close();
$('versionDialog').addEventListener('click', e => { if (e.target === $('versionDialog')) $('versionDialog').close(); });

$('trophyBtn').onclick = () => { renderTrophies(); $('trophyDialog').showModal(); };
$('trophyClose').onclick = () => $('trophyDialog').close();
$('resetProgressBtn').onclick = () => {
  if (!confirm('Nullstille XP, nivå, prestasjoner og «tatt»-status?')) return;
  state.stats = { xp: 0, samples: 0, explored: false, ach: {} };
  state.points.forEach(p => { p.done = false; p.xp = 0; });
  renderPoints();
  renderPlan();
  save();
  toast('Fremdriften er nullstilt');
};

// ================= Oppstart =================
restore();

// Oppstartsskjermen tones ut når appen er klar – men tidligst når animasjonen har spilt ferdig (ca. 1,9 s)
{
  const sp = document.getElementById('splash');
  if (sp) {
    const wait = Math.max(0, 1900 - (performance.now() - (window.__splashT0 || 0)));
    setTimeout(() => { sp.classList.add('done'); setTimeout(() => sp.remove(), 600); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : wait);
  }
}

// ================= Hjul for arbeidstimer =================
{
  const wheel = $('hoursWheel'), input = $('dayHours');
  const ROW = 36;
  const values = Array.from({ length: 31 }, (_, i) => 1 + i * 0.5);
  const fmt = v => `${String(v).replace('.', ',')} t`;
  wheel.innerHTML = '<div class="wheel-pad"></div>' + values.map((v, i) => `<div class="wheel-item" role="option" data-i="${i}">${fmt(v)}</div>`).join('') + '<div class="wheel-pad"></div>';
  const items = [...wheel.querySelectorAll('.wheel-item')];
  let cur = -1, settle = null;
  const idxOf = v => { const i = values.indexOf(Number(v)); return i < 0 ? values.indexOf(8) : i; };
  const mark = i => {
    if (i === cur) return;
    items[cur]?.classList.remove('on'); items[cur]?.setAttribute('aria-selected', 'false');
    items[i].classList.add('on'); items[i].setAttribute('aria-selected', 'true');
    if (cur >= 0) navigator.vibrate?.(4);
    cur = i;
  };
  const commit = i => {
    if (String(values[i]) === input.value) return;
    input.value = String(values[i]);
    input.dispatchEvent(new Event('change'));
  };
  const jump = (i, smooth) => { wheel.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' }); mark(i); };
  wheel.addEventListener('scroll', () => {
    const i = Math.max(0, Math.min(values.length - 1, Math.round(wheel.scrollTop / ROW)));
    mark(i);
    clearTimeout(settle);
    settle = setTimeout(() => commit(i), 140);
  }, { passive: true });
  wheel.addEventListener('click', e => { const it = e.target.closest('.wheel-item'); if (it) { jump(+it.dataset.i, true); commit(+it.dataset.i); } });
  wheel.addEventListener('keydown', e => {
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(values.length - 1, cur + d));
    jump(i, true); commit(i);
  });
  // Hjulet står i en fane som kan være skjult; still det inn når det blir synlig
  new ResizeObserver(() => { if (wheel.clientHeight) jump(idxOf(input.value), false); }).observe(wheel);
  jump(idxOf(input.value), false);
}
applyDark();
if (state.seenVersion && state.seenVersion !== APP_VERSION) setTimeout(() => toast(`Oppdatert til versjon ${APP_VERSION} – se nyheter i Verktøy`, 'info'), 1200);
onBase(state.base);
applyMissionType(false);
applyDark();
syncChips();
renderHome();
renderPoints();
renderPlan();
fitAll();
askResume();
