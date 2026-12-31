// Übersetzt einen Motor samt Auspuff in den Bauplan für den Rechenkern (kern/motor.c) und liefert dieselben Rohre für die Zeichnung.
// Maße in Metern, Ursprung in Fahrzeugmitte am Boden, x nach vorn, y nach links, z nach oben
export const KOPF = ('nz bohr hub pleuel verd de ne le da na la halbE halbA e0 e1 e2 e3 a0 a1 a2 n1 n2 n3 n4 J reib leer rot gaenge g1 g2 g3 g4 g5 g6 g7 ia rad masse luft kupp kn0 knb haft drossel einzel plV kaV anlM anlN brenn ' +
  'zischV zischD blech mech mode kabMotor offen kabine kettO kettA duesen blR0 blR1 klR0 klR1 rohrL schn1 schn2 lad1 lad2 tu0 tu1 tu2 tu3 ta0 ta1 ta2 ta3 aufl tuV llV tuA rv jl nT kompV kompO achsV achsH glatt ' +
  'ventM kolbM steuT fedN oktan klopfR zuendV qFakt unw1 unw2 schauf lagerT wgOffen bovArt als ladeArt getrA getrH schaltZ z1 z2 z3 z4 z5 z6 z7 achsZ reifA stollA stollN kavF griff griffQ quiA quiF radJ brArt brLoch brQ brF brM brKr kuppA blockD zweirad griffA leerF tankV oelV wasV akku trocken nuA nuB hul').split(' ');
const KASTEN = KOPF.length, ORT = KASTEN + 6, ZYL = 176, ROHRE = ZYL + 80; if (ORT + 18 > ZYL) throw new Error('Bauplan: Kopf reicht in die Zylinderdaten'); // sonst überschreibt Zylinder 1 die Richtung des zweiten Endrohrs
export const laenge = w => w.reduce((s, p, i) => i ? s + Math.hypot(...p.map((v, k) => v - w[i-1][k])) : 0, 0);

export class Bau {
  constructor() { this.abgas = []; this.saugrohre = []; this.knoten = []; this.muend = []; this.kr = []; this.sr = []; this.blech = [null, null]; this.klappen = [null, null]; this.turbine = []; this.strang = []; this.paare = []; }
  // Abgasrohr entlang des Wegs w; L überschreibt die Länge, wolle: [Tiefe, Widerstand, Masse, Anteil], d: gezeichneter Durchmesser
  rohr(w, d0, d1, T, o = {}) { const r = { w, L: laenge(w), d0, d1, T, luft: 0, wirbel: [], ...o }; r.d ??= Math.max(d0, d1); this.abgas.push(r); return r; }
  saug(L, d0, d1, T, luft = 1, wirbel = []) { const r = { L, d0, d1, T, luft, wirbel }; this.saugrohre.push(r); return r; }
  verbinde(...enden) { this.knoten.push(enden); }
  // Stücke nacheinander verbinden; jedes ohne Kat bekommt Verwirbelung
  kette(stuecke, vorn = null) { stuecke.forEach((r, k) => { const vor = k ? stuecke[k-1] : vorn; if (vor) this.verbinde([vor, 1], [r, 0]); if (!r.kat && !r.wirbel.length) { r.wirbel.push([k || vorn ? .5 : .3, k || vorn ? .055 : .10]); if (r.L > .8) r.wirbel.push([.8, .055]); } }); return stuecke; }
  mund(rohr, seite, ende = 1) { this.muend.push([rohr, ende, seite]); }
  // Krümmer: gruppen je Strang, geschachtelt: [[0,2],[1,3]] heißt erst paarweise, dann zusammen
  kruemmer(strang, gruppe, ziel, sekundaer) {
    const enden = gruppe.map((g, i) => { if (!Array.isArray(g)) return [this.kr[g], 1]; const s = sekundaer(strang, i, g); s.wirbel.push([.15, .08]); this.verbinde(...g.map(k => [this.kr[k], 1]), [s, 0]); if (!s.nach) return [s, 1]; this.verbinde([s, 1], [s.nach, 0]); this.paare.push([s, s.nach]); return [s.nach, 1]; }); // nach: Rohr hinter einem eigenen Lader je Gruppe
    this.verbinde(...enden, [ziel, 0]);
  }
  // Ausgebaute Rohre: Es bleibt nur ein Stummel, dahinter ist frei. Was dadurch lose in der Luft hängt, wird ebenfalls zur offenen Mündung
  ohne(nummern) { // Wo kein Gas mehr hinkommt, genügt ein Deckel: ein Knoten mit nur einem Ende
    const offen = [], weg = new Set(nummern.map(i => this.abgas[i]).filter(Boolean)), seite = r => r.w[0][1] < 0 ? 0 : 1, auf = (r, n) => { if (this.muend.some(([q, m]) => q === r && m === n)) return; if (this.muend.length < 20) { this.muend.push([r, n, seite(r)]); } else this.knoten.push([[r, n]]); };
    const vorn = new Map([...weg].map(r => [r, this.kr.includes(r) || this.knoten.some(k => k.some(([q, n]) => q === r && n === 0) && k.some(([q, n]) => n === 1 && !weg.has(q)))])); this.knoten = this.knoten.map(k => k.filter(([q, n]) => !(weg.has(q) && n === 1)));
    for (const r of weg) { r.bild = { kat: r.kat || 0, topf: !!r.wolle }; r.L = .035; r.wirbel = []; r.kat = 0; r.wolle = null; if (vorn.get(r)) { offen[seite(r)] ??= r.w[0]; auf(r, 1); } else { this.muend = this.muend.filter(([q, n]) => q !== r || n !== 1); this.knoten.push([[r, 1]]); } }
    const allein = this.knoten.filter(k => k.length === 1 && !(weg.has(k[0][0]))); this.knoten = this.knoten.filter(k => k.length && !allein.includes(k)); for (const [[r, n]] of allein) auf(r, n); return offen; }
  zahlen(kopf, zyl, orte) {
    const alle = [...this.abgas, ...this.saugrohre], nr = r => r ? alle.indexOf(r) : -1, P = new Float32Array(4096);
    const k = { ...kopf, nz: zyl.length, blR0: nr(this.blech[0]), blR1: nr(this.blech[1]), klR0: nr(this.klappen[0]), klR1: nr(this.klappen[1]), rohrL: nr(this.rohrL), schn1: nr(this.schn[0]), schn2: nr(this.schn[1]), lad1: nr(this.lad1), lad2: nr(this.lad2),
      ...Object.fromEntries([0, 1, 2, 3].flatMap(t => [['tu' + t, nr(this.turbine[t]?.[0])], ['ta' + t, nr(this.turbine[t]?.[1])]])), achsV: orte.achsen[0], achsH: orte.achsen[1] };
    KOPF.forEach((n, i) => { if (!Number.isFinite(k[n])) throw new Error('Bauplan ohne ' + n); P[i] = k[n]; });
    P.set(orte.kasten, KASTEN); orte.quellen.forEach((q, i) => q.forEach((v, a) => { P[ORT + 4*a + i] = v; })); orte.strahl.forEach((q, b) => P.set(q, ORT + 12 + 3*b));
    zyl.forEach((z, j) => P.set([z.phi, z.strang, z.gut, nr(this.kr[j]), nr(this.sr[j])], ZYL + 5*j));
    let i = ROHRE; P[i++] = alle.length; for (const r of alle) { const w = r.wolle || [0, 0, 0, 0], [a = [0, 0], b = [0, 0]] = r.wirbel; P.set([r.L, r.d0, r.d1, r.luft, r.T, r.kat || 0, ...w, ...a, ...b], i); i += 14; }
    P[i++] = this.knoten.length; for (const e of this.knoten) { P[i++] = e.length; for (const [r, n] of e) { P[i++] = nr(r); P[i++] = n; } }
    P[i++] = this.muend.length; for (const [r, n, s] of this.muend) { P[i++] = nr(r); P[i++] = n; P[i++] = s; }
    if (i > 4096 || alle.length > 72 || this.muend.length > 20) throw new Error('Bauplan zu groß'); return P.slice(0, i);
  }
}
// Werte für alles, was ein Motor nicht eigens festlegt
const TEILWERTE = { leerF: 1, ventM: 1, kolbM: 1, steuT: 0, fedN: 99999, oktan: 98, klopfR: 1, zuendV: 0, qFakt: 1, schauf: 6, lagerT: 0, wgOffen: 0, bovArt: 1, als: 0, ladeArt: 0, getrA: 1, getrH: 0, schaltZ: 1, z1: 13, z2: 18, z3: 23, z4: 27, z5: 31, z6: 34, z7: 37,
  reifA: 1, stollA: .12, stollN: 68, quiA: .8, quiF: 880, brQ: .12, brKr: 9.5, kuppA: 0, blockD: 1, tankV: 60, oelV: 6, wasV: 10, akku: 70, trocken: 0, hul: 31.7 };
// Motoröle: Name, Zähigkeit bei 40 und bei 100 Grad in mm²/s (übliche Datenblattwerte), kurze Beschreibung
export const OELE = [['0W-20', 44, 8.3, 'Sehr dünn: wenig Reibung, aber wenig Reserve.'], ['5W-30', 68, 11.8, 'Alltagsöl.'], ['0W-40', 77, 13.6, 'Schnell überall, auch bei Kälte.'], ['5W-40', 84, 13.9, 'Der übliche Kompromiss.'], ['20W-50', 158, 18.4, 'Zäh, für luftgekühlte Motoren.'], ['10W-60', 160, 22.9, 'Rennöl: hält Druck, wenn es heiß wird.']];
export const oelwerte = i => { const [, a, b] = OELE[i] || OELE[3], B = Math.log(a/b)/(1/135 - 1/195); return { nuA: Math.log(b) - B/195, nuB: B }; }; // Vogel-Gleichung durch beide Normwerte
// Freie Massenkräfte erster und zweiter Ordnung aus Kolbenmasse, Hubzapfen und Bankwinkel, in kg m (mal Winkelgeschwindigkeit zum Quadrat ergibt Newton). Gegengewichte nehmen die umlaufende Hälfte der ersten Ordnung weg
export function unwucht(e, folge) {
  const phi = folge.phi;
  const z = e.zyl, r = z.hub/2, lam = r/z.pleuel, m = z.mKolben ?? 420*z.bohr**2.6*Math.min(1.25, Math.max(.45, (8250/e.daten.rot)**1.2)), tilt = folge.tilt || standardTilt(e, folge); let x1 = 0, y1 = 0, x1s = 0, y1s = 0, c2 = 0, s2 = 0, d2 = 0, t2 = 0;
  phi.forEach((p, j) => { const a = p*Math.PI/180, t = tilt[j]*Math.PI/180; x1 += Math.cos(a)*Math.sin(t); x1s += Math.sin(a)*Math.sin(t); y1 += Math.cos(a)*Math.cos(t); y1s += Math.sin(a)*Math.cos(t); c2 += Math.cos(2*a)*Math.sin(t); s2 += Math.sin(2*a)*Math.sin(t); d2 += Math.cos(2*a)*Math.cos(t); t2 += Math.sin(2*a)*Math.cos(t); });
  // erste Ordnung: rückwärts laufender Anteil bleibt, der vorwärts laufende steckt in den Gegengewichten
  const rx = (y1 - x1s)/2, ry = (y1s + x1)/2, fr = Math.min(Math.hypot(rx, ry), Math.hypot((y1 + x1s)/2, (y1s - x1)/2)), aus = e.ausgleich ?? 0, k = m*r;
  return { f1: k*fr*(aus ? .15 : 1), f2: k*lam*Math.hypot(Math.hypot(c2, s2), Math.hypot(d2, t2))*(aus ? .1 : 1), masse: m };
}
export const WINKEL = { v6: 90, v8: 90, v10: 90, v12: 60, w16: 90, boxer: 180, v2: 45 };
export function standardTilt(e, folge = e.folgen[0]) { // Neigung jedes Zylinders zur Senkrechten in Grad, links positiv
  const w = folge.winkel ?? e.winkel ?? WINKEL[e.id] ?? 0, zwei = e.seite.some(Boolean); return e.seite.map((s, j) => (zwei ? (s ? .5 : -.5)*w*(e.id === 'v2' ? -1 : 1) : 0) + (e.id === 'w16' ? j & 1 ? 7.5 : -7.5 : 0)); }
const GUT = [1.006, .991, 1.012, .997, .988, 1.009, 1.001, .995, 1.004, .992, 1.010, .998, 1.007, .994, 1.003, .990]; // Streuung der Einspritzdüsen
const DAEMPFUNG = [1, 1.3, 2.0, 3.2, 2.6, 4.5, 6]; // wie viel Ventilzischen eine Anlage übrig lässt: Serie, Sport, Rennen, offen, Sidepipes, Krümmer, Einzelrohre
const GLATT = [1, .85, .7, .45, .6, .4, .4]; // wie stark der Endtopf steile Druckstöße verschmiert, gleiche Reihenfolge
export const wolle = (b, tiefe, wider, anteil) => anteil > .02 ? [tiefe, wider, .035, Math.min(1, anteil)] : null;

// e: Motor aus motoren.js, S: Einstellungen. Ergebnis: Zahlen für den Kern, Rohre für das Bild, Orte der Mündungen
export function plane(e, S) {
  const b = new Bau(), z = e.zyl, n = z.n, V = Math.PI/4*z.bohr**2*z.hub*n, anl = e.anlagen[S.anlage] ? S.anlage : 0, A = e.anlagen[anl], aufl = A.einzel && S.aufl === 2 ? 0 : S.aufl || 0, // Einzelrohre führen an der Turbine vorbei
    folge = e.folgen[S.kurbel] || e.folgen[0];
  const F = { kl: 1, dk: 1, gut: 1, tu: 1, w: 1, ...e.fein }, o = { anl, kl: (S.kruemmer < .3 ? 1 : S.kruemmer)*F.kl, w: (S.weite < .5 ? 1 : S.weite)*F.w, wo: S.wolle, ka: S.kat, x: S.x, fae: A.einzel ? 9 : Math.min(S.faecher, e.kruemmer.length - 1), turbo: aufl === 2, e };
  const ort = e.auspuff(b, o), s = e.saug, d = e.daten; for (const r of b.kr) { r.d0 *= F.dk; r.d1 *= F.dk; }
  if (aufl === 2) (b.paare.length ? b.paare : b.strang).forEach((k, i) => { b.turbine[i] = [k[0], k[1]]; b.knoten = b.knoten.filter(q => !(q.length === 2 && q[0][0] === k[0] && q[1][0] === k[1])); });
  for (let k = 0; k < n; k++) b.sr.push(b.saug(s.rohr[0], s.rohr[1], s.rohr[2], 315, 2));
  const flussS = V*d.rot/(2.48e-3*7000), nE = Math.max(1, b.turbine.filter(Boolean).length), nT = n < 4 ? 1 : nE, f1 = flussS/nT, fE = nE > nT ? .85*f1 : f1; // unter vier Zylindern ein Lader mit getrennten Eingängen (Twinscroll): Jeder muss den ganzen Stoß eines Zylinders schlucken
  if (aufl >= 2) { const q = Math.sqrt(flussS); b.rohrL = b.saug(.42, .072*q, .066*q, 300, 1, [[.8, .05]]); b.lad1 = b.saug(.62, .048*q, .054*q, 330, 1, [[.4, .04]]); b.lad2 = b.saug(.55, .058*q, .064*q, 312, 1, [[.6, .04]]); }
  else b.rohrL = b.saug(...s.haupt, 300, 1, [[.8, .05]]);
  b.schn = s.schnorchel.map(q => b.saug(...q, 296, 1, [[.5, .06]])); b.schn.forEach(q => b.mund(q, 2, 0));
  const lg = laenge2(b, ort) + b.kr[0].L, art = A.art ?? anl, zD = DAEMPFUNG[art]*(art < 3 || art === 4 ? Math.exp(-3.2*o.wo) : 1)*(o.ka === 1 ? 1 : o.ka === 2 ? 1.25 : 1.5)*(aufl === 2 ? .35 : 1);
  const rad2 = e.art === 'rad', U = unwucht(e, folge), kopf = { ...TEILWERTE, zweirad: rad2 ? 1 : 0, unw1: U.f1, unw2: U.f2, griff: d.haft*1.12, griffQ: Math.max(rad2 ? 12 : 12.4, d.haft*.9), griffA: rad2 ? 7.5 : ({ boxer: 1, v6: 1, eigen: 1 }[e.id] ? 6.4 : 10.2), radJ: rad2 ? .7 : 2.4, brM: rad2 ? 2 : 11, brLoch: rad2 ? 96 : 0, brArt: rad2 ? 1 : 0, brF: rad2 ? 4300 : 2750, kavF: 343/(2*Math.PI*d.rad*.86), achsZ: 13, ...oelwerte(d.oel ?? 3), ...d, ...z, ...e.ventile, gaenge: e.gaenge.length, luft: d.cw, plV: aufl ? Math.max(s.plV, V*1.3) : s.plV, kaV: s.kaV, einzel: s.einzel ? 1 : 0, drossel: s.drossel, zischV: Math.min(lg/560, .0104), zischD: zD, blech: art === 0 ? .7 : 1, glatt: GLATT[art]*(d.glatt ?? 1),
    aufl, tuV: 6e-4*fE, llV: aufl === 1 ? .0022*V/4.2e-3 : .0052*Math.max(.5, flussS), tuA: 5.4e-4*fE*F.tu, rv: .0275*Math.sqrt(f1), jl: 2.4e-5*f1**2.2*nT/nE, nT, kompV: 0, kompO: 13.6 };
  ['e', 'a', 'n'].forEach(k => (e.ventile[k.toUpperCase() + 'w'] || []).forEach((v, i) => { kopf[k + (k === 'n' ? i + 1 : i)] = v; })); for (let i = 0; i < 7; i++) kopf['g' + (i + 1)] = e.gaenge[Math.min(i, e.gaenge.length - 1)];
  kopf.oktan += e.direkt || 0; // Direkt eingespritzter Kraftstoff verdampft erst im Zylinder und kühlt ihn
  if (aufl === 3) Object.assign(kopf, { rv: .052*Math.sqrt(flussS), jl: 1e-3, nT: 1, kompO: 7.6 }); e.lader?.(kopf, aufl);
  const zyl = Array.from({ length: n }, (_, j) => ({ phi: folge.phi[j], gut: GUT[j]*F.gut, strang: Math.max(0, b.strang.findIndex((_, i) => o.gruppen?.[i]?.flat(3).includes(j))) }));
  if (A.einzel) zyl.forEach((q, j) => { q.strang = e.seite[j]; });
  const offen = S.ohne?.length ? b.ohne(S.ohne) : [], [r, l = r] = ort.muendung, einer = ort.muendung.length < 2, [sr, sl = sr] = ort.strahl;
  return { kopf, folge, aufl, plan: b.zahlen(kopf, zyl, { kasten: e.wagen.kasten, quellen: [offen[0] || einer && offen[1] || r, offen[1] || einer && offen[0] || l, s.ort, e.block], strahl: [sr, sl], achsen: e.wagen.achsen }), rohre: b.abgas.map(q => ({ w: q.w, d: q.d, l: q.l ?? true, d0: q.d0, d1: q.d1, T: q.T, kat: q.kat || 0, topf: !!q.wolle, ...q.bild, kr: b.kr.indexOf(q) })), lader: b.turbine.filter(Boolean).map(([v, n]) => ({ ort: v.w.at(-1), zu: v.w.at(-2), nach: n.w[1] })), saugL: b.sr[0].L, werte: kopf, ort: [r, l], strahl: [sr, sl], phi: zyl.map(q => q.phi), hub: z.hub, V, zwei: b.strang.filter(Boolean).length > 1 };
}
const laenge2 = (b, ort) => ort.lg ?? (b.strang[0] ? b.strang[0].reduce((s, r) => s + r.L, 0) : 0);
