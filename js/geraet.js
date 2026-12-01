// Handy oder PC: Wer hauptsächlich mit dem Finger bedient (Handy, Tablet), zählt als Handy.
// Am Handy gibt es im Sprint 4 Antworten statt Tippen, deshalb laufen Sprint-Rekorde und
// Sprint-Bestenlisten getrennt. Handy-Wertungen tragen die Endung „-h“ (flaggen-h).
export const HANDY = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
const ENDUNG = '-h';
export const geraetKat = (k, handy = HANDY) => (handy ? k + ENDUNG : k);
export const istHandyKat = k => String(k || '').endsWith(ENDUNG);
export const basisKat = k => (istHandyKat(k) ? String(k).slice(0, -ENDUNG.length) : String(k || ''));
// Tipp-Kategorien, die am Handy 4 Antworten bekommen (nicht bei Wörtern oder Zahlen, die man eintippen muss)
export const handyAuswahl = kat => HANDY && !!kat?.tippen && !kat.nurTippen && !kat.zahl;
