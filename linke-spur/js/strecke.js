// Der Verlauf der Autobahn. s: Meter entlang der Mitte, d: Meter quer (rechts positiv, 0 ist die Mitte des Mittelstreifens)
export const QUER = { innen: 2.75, l1: 6.6, l2: 10.3, aussen: 14.2, rand: 17.2, planke: 18.25, spur: [4.7, 8.45, 12.25] }; // Randlinie, zwei Leitlinien, Randlinie, Ende des Standstreifens, Leitplanke; Mitte der Fahrstreifen links, Mitte, rechts
export const DS = 4, N = 1024, HINTEN = 160, BLOCK = 3600; // Tabelle: alle 4 m ein Punkt, 640 m nach hinten, 3456 m nach vorn; Strecke in Blöcken, damit die Zahlen im Shader klein bleiben
const T = 2*Math.PI, KURVEN = [[2.6e-4, 3900, 1.0], [2.1e-4, 2300, 2.2], [0.9e-4, 1370, .4]], HUEGEL = [[9, 3100, .5], [4.6, 1730, 2.0], [1.4, 870, 4.0]];
export const kruemmung = s => KURVEN.reduce((a, [k, l, p]) => a + k*Math.sin(T*s/l + p), 0);
export const richtung = s => KURVEN.reduce((a, [k, l, p]) => a - k*l/T*(Math.cos(T*s/l + p) - Math.cos(p)), 0);
export const hoehe = s => HUEGEL.reduce((a, [h, l, p]) => a + h*Math.sin(T*s/l + p), 0);
export const steigung = s => HUEGEL.reduce((a, [h, l, p]) => a + h*T/l*Math.cos(T*s/l + p), 0);
export const wuerfel = (n, k = 0) => { const x = Math.sin(n*127.1 + k*311.7 + 17.3)*43758.5453; return x - Math.floor(x); };
const glatt = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a)/(b - a))); return x*x*(3 - 2*x); };
const feld = (s, l, k) => { const i = Math.floor(s/l), f = glatt(s/l - i, .35, .65); return wuerfel(i, k)*(1 - f) + wuerfel(i + 1, k)*f; };
export const TUNNEL = { erst: 5400, alle: 10800, lang: 880 };
export const imTunnel = s => { const x = ((s - TUNNEL.erst) % TUNNEL.alle + TUNNEL.alle) % TUNNEL.alle; return s >= TUNNEL.erst - 10 && x < TUNNEL.lang; };
const nahTunnel = s => { const x = ((s - TUNNEL.erst + 260) % TUNNEL.alle + TUNNEL.alle) % TUNNEL.alle; return s > TUNNEL.erst - 260 && x < TUNNEL.lang + 520 ? Math.min(glatt(x, 0, 220), 1 - glatt(x, TUNNEL.lang + 300, TUNNEL.lang + 520)) : 0; };
export const land = s => { const t = nahTunnel(s), w = glatt(feld(s, 900, 1), .32, .55); return { wald: Math.max(w, t), beton: feld(s, 2100, 2) > .5 ? 1 : 0, tunnel: imTunnel(s) ? 1 : 0, damm: (feld(s, 700, 3) - .45)*7*(1 - t) + t*13, belag: feld(s + 300, 1700, 4) > .66 ? 1 : 0, wand: t > 0 ? 0 : feld(s, 1300, 5) > .80 ? 1 : 0 }; }; // Wald, Betonwand in der Mitte, Tunnel, Einschnitt oder Damm, Betonfahrbahn, Lärmschutzwand
// Brücken über der Autobahn: etwa alle zwei Kilometer, nie am Tunnel
export const bruecken = (von, bis) => { const r = []; for (let i = Math.floor(von/1900); i <= Math.floor(bis/1900); i++) { const s = i*1900 + 500 + wuerfel(i, 9)*900; if (s >= von && s < bis && s > 700 && !nahTunnel(s) && !nahTunnel(s - 150) && !nahTunnel(s + 150)) r.push({ s, nr: i }); } return r; };
export class Strecke {
  constructor() { this.daten = new Float32Array(N*3*4); this.px = new Map([[0, [0, 0]]]); this.lo = this.hi = 0; }
  // Mittelpunkt an Tabellenplatz i (Meter i·4): wird fortlaufend aufsummiert
  punkt(i) { const P = this.px; if (P.has(i)) return P.get(i);
    while (this.hi < i) { const [x, z] = P.get(this.hi), w = richtung((this.hi + .5)*DS); this.hi++; P.set(this.hi, [x + Math.sin(w)*DS, z - Math.cos(w)*DS]); }
    while (this.lo > i) { const [x, z] = P.get(this.lo), w = richtung((this.lo - .5)*DS); this.lo--; P.set(this.lo, [x - Math.sin(w)*DS, z + Math.cos(w)*DS]); }
    if (P.size > 6000) { for (const k of P.keys()) if (k < i - 3000) P.delete(k); this.lo = i - 3000; } return P.get(i); }
  // Weltpunkt zu (s, d, h) mit Fahrtrichtung und Neigungen
  ort(s, d = 0, h = 0) { const i = Math.floor(s/DS), t = s/DS - i, a = this.punkt(i), b = this.punkt(i + 1), w = richtung(s), k = kruemmung(s), q = this.quer(s, d); return { p: [a[0]*(1 - t) + b[0]*t + Math.cos(w)*d, hoehe(s) + q + h, a[1]*(1 - t) + b[1]*t + Math.sin(w)*d], w, k, st: steigung(s), neig: -.022*Math.sign(d) - k*38 }; }
  quer(s, d) { const e = Math.sign(d)*Math.min(Math.abs(d), 18.9); return -.022*Math.abs(e) - kruemmung(s)*38*e; }
  // Tabelle für den Shader, alles relativ zum Auge
  fuelle(s, auge) { const i0 = Math.floor(s/DS) - HINTEN, F = this.daten; for (let k = 0; k < N; k++) { const i = i0 + k, z = i*DS, p = this.punkt(i), o = k*4; F[o] = p[0] - auge[0]; F[o + 1] = hoehe(z) - auge[1]; F[o + 2] = p[1] - auge[2]; F[o + 3] = richtung(z); if (this.i0 !== i0) { const l = land(z), a = N*4 + o, b = N*8 + o; F[a] = kruemmung(z); F[a + 1] = l.wald; F[a + 2] = l.beton; F[a + 3] = l.tunnel; F[b] = l.damm; F[b + 1] = l.belag; F[b + 2] = l.wand; F[b + 3] = steigung(z); } } this.i0 = i0; return i0*DS; }
}
