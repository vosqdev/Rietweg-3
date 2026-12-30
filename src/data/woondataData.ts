/**
 * Actuele woningmarkt- en demografiedata voor Gemeente Dronten (context bij participatie Buurthub Rietweg 3)
 * Bronnen: CBS StatLine (83765NED, 84400NED, 85408NED), BAG, Ontwikkelperspectief Dronten, Brainbay / Nieuwbouw Dronten.
 */

export interface KpiSummary {
  woningvoorraad: number;
  nettoToevoegingJaar: number;
  koopPercentage: number;
  corporatiePercentage: number;
  particulierPercentage: number;
  plancapaciteitTotaal: number;
  opgave2030: number;
  hardeCapaciteit: number;
  zachteCapaciteit: number;
  dekkingsgraad: number;
  inwoners: number;
  inwonersSinds2015: number;
  huishoudensgrootte: number;
}

export interface BouwproductieJaar {
  jaar: number;
  opgeleverd: number;
  vergund: number;
  inAanbouw: number;
  sloop: number;
  netto: number;
  dataType: 'CBS STATLINE' | 'GEMEENTELIJKE MONITORING' | 'PROGNOSE';
}

export interface WoningtypeStat {
  type: string;
  percentage: number;
  aantal: number;
}

export interface BouwjaarStat {
  periode: string;
  label: string;
  aantal: number;
  percentage: number;
}

export interface GboOppervlakteStat {
  range: string;
  label: string;
  aantal: number;
  percentage: number;
  omschrijving: string;
}

export interface KernVoorraadStat {
  kern: string;
  aantal: number;
  percentage: number;
  omschrijving: string;
}

export interface PlancapaciteitKern {
  kern: string;
  hardeCapaciteit: number;
  zachteCapaciteit: number;
  totaalPlannen: number;
  opgave2030: number;
  dekkingsgraad: number;
  status: 'Voldoende' | 'In verkenning' | 'Krap';
}

export interface DemografiePunt {
  jaar: number;
  inwoners: number;
  huishoudens: number;
  senioren: number;
  personenPerHuishouden: number;
}

export interface WoningbouwProject {
  id: string;
  naam: string;
  locatie: string;
  kern: 'Dronten' | 'Biddinghuizen' | 'Swifterbant' | 'Ketelhaven';
  coords: [number, number];
  aantalWoningen: number;
  capaciteitType: 'Harde plancapaciteit' | 'Zachte plancapaciteit' | 'Participatieverkenning';
  status: 'In aanbouw' | 'Verkoop gestart' | 'In voorbereiding' | 'In verkenning';
  ontwikkelaar?: string;
  omschrijving: string;
  doelgroepen: string[];
}

export interface BenchmarkStat {
  indicator: string;
  dronten: string | number;
  regioFlevoland: string | number;
  nederland: string | number;
  toelichting: string;
  bron: string;
}

// 1. KPI Samenvatting Gemeente Dronten (CBS 2025/2026 & Kadernotitie Uitleggebied Zuid)
export const WOONDATA_KPI: KpiSummary = {
  woningvoorraad: 19645,
  nettoToevoegingJaar: 310,
  koopPercentage: 65.4,
  corporatiePercentage: 23.2,
  particulierPercentage: 11.4,
  plancapaciteitTotaal: 4550,
  opgave2030: 3300,
  hardeCapaciteit: 2150,
  zachteCapaciteit: 2400,
  dekkingsgraad: 138,
  inwoners: 45443,
  inwonersSinds2015: 4840,
  huishoudensgrootte: 2.23,
};

// 2. Bouwproductie & Bouwvergunningen Gemeente Dronten (2020 - 2026)
export const BOUWPRODUCTIE_DATA: BouwproductieJaar[] = [
  { jaar: 2020, opgeleverd: 215, vergund: 260, inAanbouw: 240, sloop: -8, netto: 207, dataType: 'CBS STATLINE' },
  { jaar: 2021, opgeleverd: 248, vergund: 310, inAanbouw: 295, sloop: -10, netto: 238, dataType: 'CBS STATLINE' },
  { jaar: 2022, opgeleverd: 285, vergund: 345, inAanbouw: 340, sloop: -9, netto: 276, dataType: 'CBS STATLINE' },
  { jaar: 2023, opgeleverd: 298, vergund: 370, inAanbouw: 385, sloop: -12, netto: 286, dataType: 'CBS STATLINE' },
  { jaar: 2024, opgeleverd: 318, vergund: 410, inAanbouw: 430, sloop: -8, netto: 310, dataType: 'CBS STATLINE' },
  { jaar: 2025, opgeleverd: 365, vergund: 465, inAanbouw: 495, sloop: -10, netto: 355, dataType: 'GEMEENTELIJKE MONITORING' },
  { jaar: 2026, opgeleverd: 420, vergund: 540, inAanbouw: 560, sloop: -10, netto: 410, dataType: 'PROGNOSE' },
];

// 3. Typologieën Gemeente Dronten (CBS StatLine 83765NED & BAG)
export const WONINGTYPEN_DATA: WoningtypeStat[] = [
  { type: 'Rij- en tussenwoningen', percentage: 41, aantal: 8054 },
  { type: 'Vrijstaand & Geschakeld', percentage: 21, aantal: 4125 },
  { type: 'Twee-onder-een-kap', percentage: 20, aantal: 3929 },
  { type: 'Appartementen / Meergezins', percentage: 14, aantal: 2750 },
  { type: 'Patios / Hofjes / Nultrede', percentage: 4, aantal: 787 },
];

// 4. Bouwjaarperiodes (BAG Gemeente Dronten — jonge poldergemeente)
export const BOUWJAAR_DATA: BouwjaarStat[] = [
  { periode: 'Voor 1970', label: 'Pioniersfase Dronten, Swifterbant & Biddinghuizen', aantal: 2360, percentage: 12 },
  { periode: '1970 – 1985', label: 'Eerste grote dorpsuitbreidingen & De Landmaten', aantal: 4910, percentage: 25 },
  { periode: '1986 – 2000', label: 'Uitbreiding Dronten West, De Drieslag & kernen', aantal: 4520, percentage: 23 },
  { periode: '2001 – 2015', label: 'De Gilden, De Munten & stationsomgeving', aantal: 4715, percentage: 24 },
  { periode: '2016 – Heden', label: 'Hanzekwartier, Centrum & recente nieuwbouw', aantal: 3140, percentage: 16 },
];

// 5. Gebruiksoppervlakte m² GBO (BAG Dronten)
export const GBO_OPPERVLAKTE_DATA: GboOppervlakteStat[] = [
  { range: '< 75 m²', label: 'Klein / Starter / Studio', aantal: 1965, percentage: 10, omschrijving: 'Compacte appartementen en starterswoningen (o.a. Hanzekwartier)' },
  { range: '75 – 100 m²', label: 'Midden / Starter / Hofwoning', aantal: 3929, percentage: 20, omschrijving: 'Compacte grondgebonden woningen en nultrede-hofwoningen — grote vraag in Dronten' },
  { range: '100 – 150 m²', label: 'Eengezinswoning / Tussenwoning', aantal: 9233, percentage: 47, omschrijving: 'Dominante categorie in gemeente Dronten (rij- en hoekwoningen)' },
  { range: '150 – 200 m²', label: 'Ruim / 2-kapper / Hoek', aantal: 2947, percentage: 15, omschrijving: 'Ruime gezinswoningen en doorstromers in groene wijken' },
  { range: '> 200 m²', label: 'Groot / Vrijstaand / Buitengebied', aantal: 1571, percentage: 8, omschrijving: 'Vrijstaande woningen, woon-werk en agrarische erven' },
];

// 6. Verdeling woningvoorraad per kern (Gemeente Dronten)
export const KERN_VOORRAAD_DATA: KernVoorraadStat[] = [
  { kern: 'Dronten (Hoofdkern & Buitengebied)', aantal: 13750, percentage: 70.0, omschrijving: 'Hoofdkern met NS-station, centrumvoorzieningen en toekomstig Uitleggebied Zuid' },
  { kern: 'Biddinghuizen', aantal: 2950, percentage: 15.0, omschrijving: 'Groene dorpskern richting Veluwemeer met sterke gemeenschapszin' },
  { kern: 'Swifterbant', aantal: 2745, percentage: 14.0, omschrijving: 'Dorpse kern met rustige woonwijken en agrarisch buitengebied' },
  { kern: 'Ketelhaven', aantal: 200, percentage: 1.0, omschrijving: 'Waterrijke kern aan het Ketelmeer met jachthaven en recreatie' },
];

// 7. Plancapaciteit per kern (Gemeente Dronten t/m 2030+)
export const PLANCAPACITEIT_KERNEN: PlancapaciteitKern[] = [
  { kern: 'Dronten Zuid — Randzone Van den Hamlaan (excl. Buurthub Rietweg 3)', hardeCapaciteit: 0, zachteCapaciteit: 300, totaalPlannen: 300, opgave2030: 300, dekkingsgraad: 100, status: 'In verkenning' },
  { kern: 'Uitleggebied Dronten Zuid — Kwadrant 1 (Noordoost)', hardeCapaciteit: 350, zachteCapaciteit: 650, totaalPlannen: 1000, opgave2030: 1000, dekkingsgraad: 100, status: 'In verkenning' },
  { kern: 'Dronten — Hanzekwartier & Centrum', hardeCapaciteit: 1120, zachteCapaciteit: 480, totaalPlannen: 1600, opgave2030: 1200, dekkingsgraad: 133, status: 'Voldoende' },
  { kern: 'Biddinghuizen (Diverse uitbreidingen)', hardeCapaciteit: 380, zachteCapaciteit: 490, totaalPlannen: 870, opgave2030: 450, dekkingsgraad: 193, status: 'Voldoende' },
  { kern: 'Swifterbant (Noord & inbreiding)', hardeCapaciteit: 300, zachteCapaciteit: 480, totaalPlannen: 780, opgave2030: 350, dekkingsgraad: 223, status: 'Voldoende' },
];

// 8. Demografie & Huishoudensgroei Gemeente Dronten (2015 – 2050, stip op de horizon ~60.000)
export const DEMOGRAFIE_DATA: DemografiePunt[] = [
  { jaar: 2015, inwoners: 40600, huishoudens: 17100, senioren: 6450, personenPerHuishouden: 2.37 },
  { jaar: 2018, inwoners: 40820, huishoudens: 17480, senioren: 7150, personenPerHuishouden: 2.33 },
  { jaar: 2021, inwoners: 42010, huishoudens: 18250, senioren: 8020, personenPerHuishouden: 2.30 },
  { jaar: 2024, inwoners: 44320, huishoudens: 19450, senioren: 8950, personenPerHuishouden: 2.26 },
  { jaar: 2026, inwoners: 45443, huishoudens: 20150, senioren: 9650, personenPerHuishouden: 2.23 },
  { jaar: 2030, inwoners: 49200, huishoudens: 22350, senioren: 11200, personenPerHuishouden: 2.18 },
  { jaar: 2040, inwoners: 54800, huishoudens: 25600, senioren: 13100, personenPerHuishouden: 2.12 },
  { jaar: 2050, inwoners: 59500, huishoudens: 28400, senioren: 14400, personenPerHuishouden: 2.08 },
];

// 9. Projecten met Geo-coördinaten in Gemeente Dronten
export const WONINGBOUW_PROJECTEN: WoningbouwProject[] = [
  {
    id: 'prj-drn-1',
    naam: 'Dronten Zuid — Randzone Van den Hamlaan (excl. Rietweg 3)',
    locatie: 'Omgeving Van den Hamlaan, Dronten Zuid',
    kern: 'Dronten',
    coords: [52.5054, 5.6948],
    aantalWoningen: 300,
    capaciteitType: 'Participatieverkenning',
    status: 'In verkenning',
    ontwikkelaar: 'Gebiedsverkenning Dronten Zuid',
    omschrijving: 'Gebiedsverkenning in de bredere randzone van Dronten Zuid, grenzend aan de beoogde Buurthub op Rietweg 3 (Store-in-Store, Mobiliteitshub of SmartHub).',
    doelgroepen: ['Starters & jongeren Dronten', 'Senioren (nultrede)', 'Gezinnen & doorstromers'],
  },
  {
    id: 'prj-drn-2',
    naam: 'Uitleggebied Dronten Zuid — Kwadrant 1 (Noordoost)',
    locatie: 'Tussen Dronterweg (N309), Rietweg & Ansjovisweg',
    kern: 'Dronten',
    coords: [52.5125, 5.7060],
    aantalWoningen: 1000,
    capaciteitType: 'Zachte plancapaciteit',
    status: 'In voorbereiding',
    ontwikkelaar: 'Gemeente Dronten (Kadernotitie nov 2025)',
    omschrijving: 'Eerste fase van het grootschalige Uitleggebied Dronten Zuid (~3.200 woningen totaal) met 30% sociaal, 40% betaalbaar en 30% vrije sector. Koers: geluk van de bewoner.',
    doelgroepen: ['Sociale huur (30%)', 'Betaalbare koop/huur (40%)', 'Vrije sector (30%)'],
  },
  {
    id: 'prj-drn-3',
    naam: 'Hanzekwartier (Stationsgebied Dronten)',
    locatie: 'Stationskwartier / Educalaan, Dronten Noord',
    kern: 'Dronten',
    coords: [52.5345, 5.7215],
    aantalWoningen: 850,
    capaciteitType: 'Harde plancapaciteit',
    status: 'In aanbouw',
    ontwikkelaar: 'Gemeente Dronten & diverse bouwers',
    omschrijving: 'Stedelijke en duurzame woonwijk rondom NS-station Dronten met een hoog aandeel appartementen en goede ov-verbinding richting Zwolle en Lelystad/Almere.',
    doelgroepen: ['Starters', 'Forensen', '1- en 2-persoonshuishoudens'],
  },
  {
    id: 'prj-drn-4',
    naam: 'Centrum Dronten — Stadshart Vernieuwing',
    locatie: 'De Rede / Kop van Het Ruim',
    kern: 'Dronten',
    coords: [52.5245, 5.7165],
    aantalWoningen: 220,
    capaciteitType: 'Harde plancapaciteit',
    status: 'In aanbouw',
    ontwikkelaar: 'Gemeente Dronten & OFW',
    omschrijving: 'Verdichting en vergroening in het centrum met gelijkvloerse appartementen voor senioren en compacte huurwoningen dichtbij alle winkels.',
    doelgroepen: ['Senioren', 'Sociale huur', 'Starters'],
  },
  {
    id: 'prj-drn-5',
    naam: 'De Gilden — Afronding Woonbuurt',
    locatie: 'Dronten West / De Gilden',
    kern: 'Dronten',
    coords: [52.5220, 5.6910],
    aantalWoningen: 185,
    capaciteitType: 'Harde plancapaciteit',
    status: 'Verkoop gestart',
    ontwikkelaar: 'Diverse gebiedsontwikkelaars',
    omschrijving: 'Ruime eengezinswoningen, tweekappers en vrije kavels in een water- en groenrijke woonwijk aan de westrand van Dronten.',
    doelgroepen: ['Gezinnen', 'Doorstromers', 'Vrije kavels'],
  },
  {
    id: 'prj-bh-1',
    naam: 'Biddinghuizen — De Graafschap & Dorpsrand',
    locatie: 'Zuidrand Biddinghuizen',
    kern: 'Biddinghuizen',
    coords: [52.4545, 5.6915],
    aantalWoningen: 240,
    capaciteitType: 'Zachte plancapaciteit',
    status: 'In voorbereiding',
    ontwikkelaar: 'Gemeente Dronten & lokale partners',
    omschrijving: 'Dorpse uitbreiding met betaalbare rijwoningen, levensloopbestendige hofjes en ruimte voor lokale doorstromers uit Biddinghuizen.',
    doelgroepen: ['Lokale starters', 'Gezinnen', 'Senioren'],
  },
  {
    id: 'prj-sb-1',
    naam: 'Swifterbant — Bloemenbuurt & Noordrand',
    locatie: 'Noordrand Swifterbant',
    kern: 'Swifterbant',
    coords: [52.5735, 5.6435],
    aantalWoningen: 190,
    capaciteitType: 'Zachte plancapaciteit',
    status: 'In voorbereiding',
    ontwikkelaar: 'Gemeente Dronten & OFW',
    omschrijving: 'Groene dorpsuitbreiding gericht op betaalbare gezinswoningen, sociale huur en kleinschalig collectief wonen.',
    doelgroepen: ['Sociale huur', 'Jonge gezinnen', 'Starters Swifterbant'],
  },
  {
    id: 'prj-kh-1',
    naam: 'Ketelhaven — Recreatief & Wonen aan het Water',
    locatie: 'Vossemeerdijk / Ketelhaven',
    kern: 'Ketelhaven',
    coords: [52.5810, 5.7640],
    aantalWoningen: 45,
    capaciteitType: 'Zachte plancapaciteit',
    status: 'In verkenning',
    ontwikkelaar: 'Lokale initiatiefnemers',
    omschrijving: 'Kleinschalige kwaliteitsimpuls en watergebonden wonen passend bij de schaal van Ketelhaven.',
    doelgroepen: ['Doorstromers', 'Levensloopbestendig'],
  },
];

// 10. Benchmark data Gemeente Dronten vs. Regio Flevoland vs. Nederland
export const BENCHMARK_DATA: BenchmarkStat[] = [
  {
    indicator: 'Gemiddelde WOZ-waarde',
    dronten: '€ 354.000',
    regioFlevoland: '€ 372.000',
    nederland: '€ 410.000',
    toelichting: 'Dronten is aantrekkelijk ten opzichte van de Randstad en Almere, maar de vraag vanuit eigen inwoners en de regio stuwt koopprijzen op.',
    bron: 'CBS StatLine 83765NED (2025/2026)',
  },
  {
    indicator: 'Gemiddelde transactieprijs koop',
    dronten: '€ 415.000',
    regioFlevoland: '€ 432.000',
    nederland: '€ 458.000',
    toelichting: 'Door krapte bij grondgebonden woningen kunnen starters en jonge gezinnen zonder nieuw betaalbaar aanbod moeilijk instromen.',
    bron: 'Kadaster & NVM / Nieuwbouw Dronten',
  },
  {
    indicator: 'Aandeel sociale huurwoningen',
    dronten: '23,2%',
    regioFlevoland: '26,1%',
    nederland: '28,0%',
    toelichting: 'In Uitleggebied Dronten Zuid hanteert de gemeente 30% sociaal, 40% betaalbaar en 30% vrije sector voor een wijk in balans.',
    bron: 'Kadernotitie Dronten Zuid & OFW',
  },
  {
    indicator: 'Aandeel 65-plussers (Vergrijzing)',
    dronten: '21,2%',
    regioFlevoland: '16,8%',
    nederland: '20,5%',
    toelichting: 'Snellere vergrijzing dan het Flevolandse gemiddelde; nultredewoningen en hofjes brengen lokale doorstroming op gang.',
    bron: 'CBS Bevolkingsstatistiek 85408NED',
  },
  {
    indicator: 'Gemiddelde huishoudensgrootte',
    dronten: '2,23 pers.',
    regioFlevoland: '2,28 pers.',
    nederland: '2,12 pers.',
    toelichting: 'Verdunning van huishoudens vergroot de vraag naar compacte grondgebonden woningen (75–110 m²) naast gestapeld aanbod.',
    bron: 'CBS / Primos Prognose & Brainbay',
  },
  {
    indicator: 'Netcongestie-status (FGU-regio)',
    dronten: 'Hoog (congestie)',
    regioFlevoland: 'Hoog (FGU-regio)',
    nederland: 'Wisselend',
    toelichting: 'Zonder slimme lokale opwek en opslag (zoals een SmartHub / Buurthub aan de Rietweg 3) lopen ontwikkelingen in Flevoland vertraging op.',
    bron: 'Liander / TenneT & Motie TK dec 2025',
  },
];

// Export helpers to CSV
export function exportBouwdataCsv(): string {
  const headers = ['Jaar', 'Opgeleverd (Netto)', 'Bouwvergunningen', 'In Aanbouw (Einde Jaar)', 'Sloop/Onttrekking', 'Netto Toevoeging', 'Data Type'];
  const rows = BOUWPRODUCTIE_DATA.map((r) => [
    r.jaar,
    r.opgeleverd,
    r.vergund,
    r.inAanbouw,
    r.sloop,
    r.netto,
    r.dataType,
  ]);
  return [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
}

export function exportVoorraaddataCsv(): string {
  const headers = ['Categorie', 'Specificatie', 'Aantal Woningen', 'Percentage', 'Bron'];
  const rows: (string | number)[][] = [];

  WONINGTYPEN_DATA.forEach((w) => {
    rows.push(['Woningtype', w.type, w.aantal, `${w.percentage}%`, 'CBS StatLine 83765NED']);
  });
  BOUWJAAR_DATA.forEach((b) => {
    rows.push(['Bouwjaarperiode', b.periode, b.aantal, `${b.percentage}%`, 'BAG']);
  });
  GBO_OPPERVLAKTE_DATA.forEach((g) => {
    rows.push(['Gebruiksoppervlakte', g.range, g.aantal, `${g.percentage}%`, 'BAG']);
  });
  KERN_VOORRAAD_DATA.forEach((k) => {
    rows.push(['Woningvoorraad Kern', k.kern, k.aantal, `${k.percentage}%`, 'Gemeente Dronten & CBS']);
  });

  return [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
}

export function downloadCsvFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
