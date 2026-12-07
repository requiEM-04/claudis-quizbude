// Erzeugt js/laender.js (Namen, Antworten, Hauptstädte, Fläche), js/umrisse.js (Silhouetten) und kopiert die Flaggen.
// Flaggen: svg-country-flags (gemeinfrei) in ihren echten Seitenverhältnissen.
// Aufruf (Ordner mit node_modules von svg-country-flags + world-countries als Argument):
//   node werkzeuge/daten_bauen.mjs /pfad/zu/deps
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { kanon } from '../js/kanon.js';

const deps = process.argv[2];
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(deps, 'package.json'));
const world = require('world-countries');
const flagDir = path.join(deps, 'node_modules/svg-country-flags/svg');
const geoDir = path.join(deps, 'node_modules/world-countries/data');

// Zusätzliche Antworten, die Leute in der Pause wirklich tippen
const EXTRA = {
  US: ['USA', 'US', 'Amerika', 'Vereinigte Staaten', 'Vereinigte Staaten von Amerika'],
  GB: ['UK', 'Großbritannien', 'Britannien', 'Vereinigtes Königreich', 'Great Britain'],
  NL: ['Holland'],
  CZ: ['Tschechische Republik', 'Tschechei', 'Czechia'],
  CI: ['Elfenbeinküste', "Côte d'Ivoire", 'Ivory Coast'],
  CD: ['DR Kongo', 'Demokratische Republik Kongo', 'Kongo-Kinshasa', 'DRK', 'Zaire', 'DRC'],
  CG: ['Kongo', 'Republik Kongo', 'Kongo-Brazzaville'],
  KP: ['Nordkorea'], KR: ['Südkorea', 'Korea'],
  BY: ['Weißrussland', 'Belarus'], MM: ['Birma', 'Burma', 'Myanmar'],
  SZ: ['Swasiland', 'Eswatini'], TL: ['Osttimor', 'Timor-Leste'],
  CV: ['Kap Verde', 'Kapverden', 'Cabo Verde'], TR: ['Türkei', 'Türkiye'],
  VA: ['Vatikan', 'Vatikanstadt'], MK: ['Mazedonien', 'Nordmazedonien'],
  AE: ['VAE', 'UAE', 'Emirate', 'Vereinigte Arabische Emirate'],
  DO: ['Dominikanische Republik', 'Dom Rep', 'Dominikanische'], CF: ['ZAR', 'CAR', 'Zentralafrika', 'Zentralafrikanische Republik'],
  VC: ['St. Vincent', 'Vincent', 'Grenadinen', 'SVG'], KN: ['St. Kitts', 'St. Kitts und Nevis', 'Kitts', 'Nevis'], LC: ['St. Lucia', 'Lucia'],
  TT: ['Trinidad', 'Tobago'], AG: ['Antigua', 'Barbuda'], ST: ['Sao Tome', 'São Tomé und Príncipe', 'Principe'],
  PG: ['Papua-Neuguinea', 'Papua', 'Neuguinea'], BA: ['Bosnien', 'Bosnien und Herzegowina', 'Bosnien-Herzegowina', 'Herzegowina'], MD: ['Moldau', 'Moldawien', 'Moldova'],
  IR: ['Persien'], SA: ['Saudi-Arabien'], FM: ['Mikronesien'],
  RU: ['Russland'], CN: ['China', 'Volksrepublik China'], LA: ['Laos'],
  GM: ['Gambia'], BS: ['Bahamas'], VN: ['Vietnam'], SY: ['Syrien'],
  PS: ['Palästina'], XK: ['Kosovo'], TW: ['Taiwan'],
  KM: ['Komoren'], SC: ['Seychellen'], MV: ['Malediven'], PH: ['Philippinen'],
  // Inseln und Gebiete
  FO: ['Färöer', 'Färöer-Inseln', 'Faröer', 'Faroer', 'Faroe Islands'], AX: ['Åland', 'Aland', 'Ålandinseln', 'Alandinseln'],
  GL: ['Grönland', 'Greenland'], HK: ['Hongkong', 'Hong Kong'], MO: ['Macau', 'Macao'], IM: ['Isle of Man', 'Insel Man'],
  KY: ['Kaimaninseln', 'Caymaninseln', 'Cayman Islands', 'Cayman'], VG: ['Britische Jungferninseln', 'BVI'],
  VI: ['Amerikanische Jungferninseln', 'US-Jungferninseln'], TC: ['Turks- und Caicosinseln', 'Turks und Caicos', 'Turks', 'Caicos'],
  PF: ['Französisch-Polynesien', 'Tahiti'], EH: ['Westsahara', 'Western Sahara'], FK: ['Falklandinseln', 'Falklands', 'Falkland', 'Malwinen', 'Malvinas'],
  CW: ['Curaçao', 'Curacao'], NC: ['Neukaledonien', 'New Caledonia'], MP: ['Nördliche Marianen', 'Marianen'],
  AS: ['Amerikanisch-Samoa', 'American Samoa'], PR: ['Puerto Rico'], GU: ['Guam'], BM: ['Bermuda', 'Bermudas'],
  CK: ['Cookinseln', 'Cook Islands'], CC: ['Kokosinseln', 'Cocos'], CX: ['Weihnachtsinsel', 'Christmas Island'],
  NF: ['Norfolkinsel', 'Norfolk'], PN: ['Pitcairninseln', 'Pitcairn'],
  WF: ['Wallis und Futuna', 'Wallis', 'Futuna'], SX: ['Sint Maarten'], BL: ['Saint-Barthélemy', 'St. Barth', 'St. Barts'],
};

// Antworten, die bei zwei Gebieten passen würden und deshalb bei keinem zählen sollen
const OHNE_ANTWORT = { VG: ['Jungferninseln', 'Virgin Islands'] };

// Anzeigenamen, wie man sie im Deutschen eher sagt
const NAME = { CI: 'Elfenbeinküste', CD: 'DR Kongo', CG: 'Republik Kongo', SZ: 'Eswatini', US: 'USA',
  GB: 'Großbritannien', VA: 'Vatikan', MD: 'Moldau',
  FO: 'Färöer', MO: 'Macau', IM: 'Isle of Man', TC: 'Turks- und Caicosinseln' };

// Hauptstädte auf Deutsch (englischer Name bleibt als Antwort gültig)
const STADT_DE = {
  Vienna: 'Wien', Rome: 'Rom', Warsaw: 'Warschau', Prague: 'Prag', Moscow: 'Moskau', Kyiv: 'Kiew',
  Brussels: 'Brüssel', Copenhagen: 'Kopenhagen', Lisbon: 'Lissabon', Athens: 'Athen', Bucharest: 'Bukarest',
  Belgrade: 'Belgrad', Beijing: 'Peking', 'New Delhi': 'Neu-Delhi', Cairo: 'Kairo', 'Mexico City': 'Mexiko-Stadt',
  Tehran: 'Teheran', Baghdad: 'Bagdad', Damascus: 'Damaskus', Riyadh: 'Riad', Muscat: 'Maskat',
  Algiers: 'Algier', Tripoli: 'Tripolis', Khartoum: 'Khartum', 'Addis Ababa': 'Addis Abeba', Nicosia: 'Nikosia',
  Luxembourg: 'Luxemburg', Tbilisi: 'Tiflis', Yerevan: 'Jerewan', Tashkent: 'Taschkent', Bishkek: 'Bischkek',
  Dushanbe: 'Duschanbe', Ashgabat: 'Aschgabat', 'Ulan Bator': 'Ulaanbaatar', Pyongyang: 'Pjöngjang',
  Tokyo: 'Tokio', Taipei: 'Taipeh', Singapore: 'Singapur', 'Washington D.C.': 'Washington, D.C.',
  Havana: 'Havanna', 'Guatemala City': 'Guatemala-Stadt', 'Panama City': 'Panama-Stadt', Santiago: 'Santiago de Chile',
  'Yaoundé': 'Jaunde', Djibouti: 'Dschibuti', Mogadishu: 'Mogadischu', 'Chișinău': 'Chișinău', Reykjavik: 'Reykjavík',
  'Kuwait City': 'Kuwait-Stadt', 'Vatican City': 'Vatikanstadt', 'City of San Marino': 'San Marino',
  'Sana\'a': 'Sanaa', Kathmandu: 'Kathmandu', 'Bandar Seri Begawan': 'Bandar Seri Begawan', Beirut: 'Beirut',
  'Port Louis': 'Port Louis', 'N\'Djamena': 'N’Djamena', Naypyidaw: 'Naypyidaw', 'Brasília': 'Brasília',
  'Papeetē': 'Papeete',
};
const STADT_EXTRA = {
  BO: ['La Paz'], LK: ['Sri Jayawardenepura Kotte', 'Kotte'], US: ['Washington'], CI: ['Abidjan'],
  ZA: ['Kapstadt'], NL: ['Den Haag'], MM: ['Nay Pyi Taw'], UA: ['Kyjiw', 'Kiev'], KZ: ['Nur-Sultan'],
  MD: ['Chisinau', 'Kischinau'], MN: ['Ulan Bator'], IN: ['Delhi'], BJ: ['Cotonou'],
  // Inseln und Gebiete
  EH: ['Laâyoune', 'Laayoune', 'Aaiún'], GU: ['Hagatna', 'Agana'], GL: ['Godthåb', 'Godthab'], FO: ['Torshavn'],
  NC: ['Noumea'],
};
// umstrittene oder triviale Hauptstädte bleiben aus der Hauptstadt-Runde draußen
// (bei Gebieten auch: ohne echte Hauptstadt, gleichnamig, verlassen oder reihum wechselnd)
const OHNE_STADT = new Set(['IL', 'PS', 'VA', 'MC', 'SM', 'SG', 'LU', 'DJ', 'KW', 'GT', 'PA', 'MX', 'BZ',
  'HK', 'MO', 'GI', 'MS', 'TK']);

// Inseln und Gebiete mit eigener Flagge (keine UN-Mitglieder). Nur bewohnte mit eigener, unverwechselbarer Flagge
// (Französisch-Guayana, Réunion, Martinique und Co. führen die französische Flagge und fehlen deshalb).
// Wert: das Land, zu dem das Gebiet gehört oder mit dem es verbunden ist (null = umstritten)
const GEBIETE = {
  AW: 'NL', AI: 'GB', AX: 'FI', AS: 'US', BL: 'FR', BM: 'GB', CC: 'AU', CK: 'NZ', CW: 'NL', CX: 'AU', KY: 'GB',
  EH: null, FK: 'GB', FO: 'DK', GG: 'GB', GI: 'GB', GL: 'DK', GU: 'US', HK: 'CN', IM: 'GB', JE: 'GB',
  MO: 'CN', MP: 'US', MS: 'GB', NC: 'FR', NF: 'AU', NU: 'NZ', PN: 'GB', PR: 'US', PF: 'FR', SX: 'NL', TC: 'GB',
  TK: 'NZ', VG: 'GB', VI: 'US', WF: 'FR',
};
const istGebiet = c => Object.hasOwn(GEBIETE, c);

// Bekannte Länder für die leichte Auswahl
const BEKANNT = ('DE AT CH FR IT ES PT NL BE LU GB IE DK SE NO FI IS PL CZ SK HU RO BG GR HR SI RS UA RU TR '
  + 'US CA MX BR AR CL CO PE CU JM CN JP KR KP IN PK TH VN ID PH MY SG AU NZ ZA EG MA NG KE GH '
  + 'SA AE IL IR IQ SY QA GE VA MC AL').split(' ');

const REGION = { Europe: 'europa', Asia: 'asien', Africa: 'afrika', Americas: 'amerika', Oceania: 'ozeanien' };
const DAZU = new Set(['VA', 'XK', 'PS', 'TW']); // keine UN-Mitglieder, aber Länder, die man kennt

const pool = world.filter(c => (c.unMember || DAZU.has(c.cca2) || istGebiet(c.cca2)) && fs.existsSync(path.join(flagDir, c.cca2.toLowerCase() + '.svg')));

// ---------- Umrisse ----------
function douglasPeucker(punkte, eps) {
  if (punkte.length < 3) return punkte;
  const [ax, ay] = punkte[0], [bx, by] = punkte[punkte.length - 1];
  let maxD = 0, idx = 0;
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
  for (let i = 1; i < punkte.length - 1; i++) {
    const [px, py] = punkte[i];
    const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= eps) return [punkte[0], punkte[punkte.length - 1]];
  return douglasPeucker(punkte.slice(0, idx + 1), eps).slice(0, -1).concat(douglasPeucker(punkte.slice(idx), eps));
}
const flaecheRing = r => Math.abs(r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0) / 2);

function umriss(cca3) {
  const datei = path.join(geoDir, cca3.toLowerCase() + '.geo.json');
  if (!fs.existsSync(datei)) return null;
  const geo = JSON.parse(fs.readFileSync(datei, 'utf8'));
  let polys = [];
  for (const f of geo.features) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') polys.push(g.coordinates);
    if (g.type === 'MultiPolygon') polys.push(...g.coordinates);
  }
  if (!polys.length) return null;
  const lons = polys.flat(2).map(p => p[0]);
  const ueberDatumsgrenze = lons.some(x => x < -150) && lons.some(x => x > 150);
  if (ueberDatumsgrenze) polys = polys.map(p => p.map(r => r.map(([x, y]) => [x < 0 ? x + 360 : x, y])));
  // nur die großen Teile behalten, Inselstaub fliegt raus
  const mitFlaeche = polys.map(p => ({ p, f: flaecheRing(p[0]) })).sort((a, b) => b.f - a.f);
  const groesste = mitFlaeche[0].f;
  polys = mitFlaeche.filter((x, i) => i < 40 && x.f >= groesste * 0.004).map(x => x.p);
  const alle = polys.flat(2);
  const latMitte = (Math.min(...alle.map(p => p[1])) + Math.max(...alle.map(p => p[1]))) / 2;
  const k = Math.cos(latMitte * Math.PI / 180);
  const proj = polys.map(p => p.map(r => r.map(([x, y]) => [x * k, -y])));
  const pts = proj.flat(2);
  const minX = Math.min(...pts.map(p => p[0])), maxX = Math.max(...pts.map(p => p[0]));
  const minY = Math.min(...pts.map(p => p[1])), maxY = Math.max(...pts.map(p => p[1]));
  const s = 92 / Math.max(maxX - minX, maxY - minY);
  const ox = (100 - (maxX - minX) * s) / 2, oy = (100 - (maxY - minY) * s) / 2;
  let d = '';
  for (const p of proj) for (const r of p) {
    const skaliert = r.map(([x, y]) => [(x - minX) * s + ox, (y - minY) * s + oy]);
    // geschlossene Ringe am entferntesten Punkt teilen, sonst fällt alles auf Anfang = Ende zusammen
    let weit = 0, wi = 0;
    skaliert.forEach(([x, y], i) => { const dd = Math.hypot(x - skaliert[0][0], y - skaliert[0][1]); if (dd > weit) { weit = dd; wi = i; } });
    const einfach = douglasPeucker(skaliert.slice(0, wi + 1), 0.3).slice(0, -1).concat(douglasPeucker(skaliert.slice(wi), 0.3));
    if (einfach.length < 4 && flaecheRing(skaliert) < 2) continue;
    d += 'M' + einfach.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
  }
  return d.replace(/\.0(?=[ LMZ])/g, '');
}

// ---------- Flaggen ----------
const neueFlaggen = [];
// viewBox behalten, feste Höhe 400 und passende Breite setzen: so skaliert jede Flagge sauber und behält ihr Format
function flaggeKopieren(code) {
  let svg = fs.readFileSync(path.join(flagDir, code.toLowerCase() + '.svg'), 'utf8');
  const kopf = svg.match(/<svg\b[^>]*>/)[0];
  const vb = kopf.match(/viewBox="([^"]+)"/);
  let w, h, neuerKopf = kopf;
  if (vb) {
    [, , w, h] = vb[1].trim().split(/[\s,]+/).map(Number);
  } else {
    w = parseFloat(kopf.match(/\bwidth="([\d.]+)/)[1]); h = parseFloat(kopf.match(/\bheight="([\d.]+)/)[1]);
    neuerKopf = neuerKopf.replace('<svg', `<svg viewBox="0 0 ${w} ${h}"`);
  }
  const verhaeltnis = w / h;
  neuerKopf = neuerKopf.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="${Math.round(400 * verhaeltnis)}" height="400"`);
  svg = svg.replace(kopf, neuerKopf);
  const ziel = path.join(repo, 'flaggen', code.toLowerCase() + '.svg');
  if (!fs.existsSync(ziel)) { fs.writeFileSync(ziel, svg); neueFlaggen.push(ziel); }
  return Math.round(verhaeltnis * 1000) / 1000;
}

// ---------- Länderliste ----------
const liste = pool.map(c => {
  const code = c.cca2;
  const de = c.translations.deu?.common || c.name.common;
  const anzeige = NAME[code] || de;
  const roh = [anzeige, de, c.translations.deu?.official, c.name.common, c.name.official,
    ...(c.altSpellings || []).filter(a => a.length > 3), ...(EXTRA[code] || [])].filter(Boolean)
    .filter(a => !(OHNE_ANTWORT[code] || []).some(w => kanon(w) === kanon(a)));
  const staedteEn = c.capital || [];
  const stadt = staedteEn.length && !OHNE_STADT.has(code) ? (STADT_DE[staedteEn[0]] || staedteEn[0]) : null;
  const stadtRoh = stadt ? [stadt, ...staedteEn, ...staedteEn.map(s => STADT_DE[s]).filter(Boolean), ...(STADT_EXTRA[code] || [])] : [];
  return {
    code, name: anzeige, region: REGION[c.region] || 'sonst', bekannt: BEKANNT.includes(code), roh,
    flaeche: Math.round(c.area), stadt, stadtRoh, cca3: c.cca3,
    ...(istGebiet(code) && { gebiet: true, zu: GEBIETE[code] }),
  };
});

// Antworten, die bei zwei Ländern passen würden, fliegen raus
// Länder gehen vor: teilt sich ein Land eine Antwort nur mit Gebieten, behält das Land sie und die Gebiete verlieren sie
function eindeutig(feldRoh, feldNeu, extraFuer) {
  const wem = new Map();
  for (const l of liste) for (const a of new Set(l[feldRoh].map(kanon))) {
    if (!a) continue;
    wem.set(a, (wem.get(a) || new Set()).add(l.code));
  }
  for (const l of liste) {
    const eigene = new Set((extraFuer(l.code) || []).map(kanon));
    l[feldNeu] = [...new Set(l[feldRoh].map(kanon))].filter(a => {
      if (!a || a.length < 2) return false;
      const andere = [...wem.get(a)].filter(c => c !== l.code);
      if (!andere.length) return true;
      const anderesLand = andere.some(c => !istGebiet(c));
      if (l.gebiet) return !anderesLand && eigene.has(a);
      return eigene.has(a) || !anderesLand;
    });
    delete l[feldRoh];
  }
}
eindeutig('roh', 'antworten', c => EXTRA[c]);
eindeutig('stadtRoh', 'stadtAntworten', c => STADT_EXTRA[c]);
// Lesbare Kurzformen fürs Nachschlagen („Zählt auch"): nur die handgepflegten, die wirklich angenommen werden
function lesbar(liste, haupt, erlaubt) {
  const gesehen = new Set([kanon(haupt || '')]);
  return (liste || []).filter(n => { const k = kanon(n); if (gesehen.has(k) || !erlaubt.includes(k)) return false; gesehen.add(k); return true; });
}
for (const l of liste) {
  const auch = lesbar(EXTRA[l.code], l.name, l.antworten);
  if (auch.length) l.auch = auch;
  const stadtAuch = l.stadt ? lesbar(STADT_EXTRA[l.code], l.stadt, l.stadtAntworten) : [];
  if (stadtAuch.length) l.stadtAuch = stadtAuch;
}
liste.sort((a, b) => a.name.localeCompare(b.name, 'de'));

const fehlt = BEKANNT.filter(b => !liste.find(l => l.code === b));
if (fehlt.length) throw new Error('Bekannt-Liste ohne Flagge: ' + fehlt);

fs.mkdirSync(path.join(repo, 'flaggen'), { recursive: true });
const umrisse = {};
for (const l of liste) {
  l.v = flaggeKopieren(l.code);
  if (l.flaeche >= 2000) { const d = umriss(l.cca3); if (d) { umrisse[l.code] = d; l.umriss = true; } }
  delete l.cca3;
  if (l.gebiet && !l.stadtAntworten?.length) l.stadt = null; // Hauptstadt gleichnamig mit der eines Landes
  if (!l.stadt) { delete l.stadt; delete l.stadtAntworten; delete l.stadtAuch; }
  if (l.gebiet && !l.zu) delete l.zu;
}

const kopf = '// Automatisch erzeugt von werkzeuge/daten_bauen.mjs – nicht von Hand ändern.\n'
  + '// Länderdaten und Umrisse: world-countries (ODbL), Flaggen: svg-country-flags (gemeinfrei).\n';
fs.writeFileSync(path.join(repo, 'js/laender.js'), kopf + 'export const LAENDER = ' + JSON.stringify(liste) + ';\n');
// kleine Vorschau für die Kategorie-Kachel
fs.writeFileSync(path.join(repo, 'bilder/umriss-vorschau.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${umrisse.IT}" fill="#CDB68C" fill-rule="evenodd"/></svg>\n`);
fs.writeFileSync(path.join(repo, 'js/umrisse.js'), kopf + 'export const UMRISSE = ' + JSON.stringify(umrisse) + ';\n');
if (neueFlaggen.length) console.log('Neue Flaggen (mit svgo verkleinern):', neueFlaggen.map(f => path.basename(f)).join(' '));
console.log('Länder:', liste.length, '| Gebiete:', liste.filter(l => l.gebiet).length, '| bekannt:', liste.filter(l => l.bekannt).length,
  '| mit Hauptstadt:', liste.filter(l => l.stadt).length, '| Umrisse:', Object.keys(umrisse).length,
  '| umrisse.js:', Math.round(fs.statSync(path.join(repo, 'js/umrisse.js')).size / 1024) + ' KB');
