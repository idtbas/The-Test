// Fahrer und Motorrad als Körper: Federung auf echten Bodenwellen, ein Kopf mit eigener Trägheit, Luftwirbel, Blicke, Bildstabilisierung
import { V, dreh } from './gl.js';
import { kruemmung, wuerfel, land } from './strecke.js';
export const HOCH = .90, MITTE = .42; // Gabelbrücke über der Straße, Aufstandspunkt hinter der Gabelbrücke
const kl = (x, a, b) => Math.min(b, Math.max(a, x)), glatt = (x, a, b) => { x = kl((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x); }, PI2 = 2*Math.PI;
export const welle = (t, k) => { const i = Math.floor(t), f = t - i, u = f*f*(3 - 2*f); return (wuerfel(((i % 100003) + 100003) % 100003, k)*(1 - u) + wuerfel((((i + 1) % 100003) + 100003) % 100003, k)*u)*2 - 1; };
// Höhenprofil der Fahrbahn in m: lange Wellen, kurze Rauheit, Querrisse, bei Beton die gekippten Platten
const OKTAV = [[27, .0070, 31], [9.3, .0044, 32], [3.7, .0024, 33], [1.35, .0010, 34]];
export function profil(s, beton) { const g = .55 + 1.05*(.5 + .5*welle(s/170, 35)); let h = 0; for (const [l, a, k] of OKTAV) h += a*g*welle(s/l, k); const i = Math.floor(s/130), z = s - i*130 - 20 - 90*wuerfel(i, 36), b = .30 + .5*wuerfel(i, 37); if (Math.abs(z) < b) h += (wuerfel(i, 38) - .30)*.011*(1 + Math.cos(z/b*Math.PI))*.5; if (beton) { const p = s/5 - Math.floor(s/5); h += .0016*(p - .5) + .0012*Math.exp(-Math.pow(p*5/.12, 2)); } return h; }
const H = 1/240, feder = (o, k, soll, w, d, F = 0) => { const a = w*w*(soll - o[k]) - 2*d*w*o['v' + k] + F; o['v' + k] += a*H; o[k] += o['v' + k]*H; };
export class Kamera {
  constructor() { Object.assign(this, { duck: 0, t: 0, ruhe: .55, vibr: 1, kopf: 1, neigung: 0, ort: 'kinn', atem: 0, puls: 0, atemPh: 0, wirbel: 0, blick: 0, roll: 0, alt: null, rest: 0, schlag: 0, lenkZ: 0, naechst: 9, plan: [], hoch0: 0 });
    this.f = { z: 0, vz: 0, p: 0, vp: 0 }; this.k = { z: 0, vz: 0, n: 0, vn: 0, r: 0, vr: 0, y: 0, vy: 0, x: 0, vx: 0, q: 0, vq: 0 }; this.g = { y: 0, vy: 0, n: 0, vn: 0 }; this.w = { a: 0, b: 0, c: 0, l: 0 }; this.lg = { l: 0, vl: 0 }; this.s = { y: 0, n: 0, r: 0 }; this.nz = 0; this.hv = this.hh = null; }
  stoss(k) { this.f.vz -= k*.30; this.k.vz -= k*.34; this.k.vn += k*.75; this.k.vr += (Math.random() - .5)*k*.9; this.lg.vl += (Math.random() - .5)*k*.25; }
  // Blick wechseln: Spiegel, Schulter, Tacho, zur Seite. Dauer in s
  schau(art, seite = 0) { const [y, n, d] = { spiegel: [.155*seite, -.045, .40], schulter: [.40*seite, -.02, .28], tacho: [.012, -.105, .36], weit: [.085*seite, .015, .75] }[art]; this.plan.push({ y, n, t: d }); }
  // F: { s, d, psi, lage, rollv, v, a, n, last }; liefert Auge, Achsen und Lage des Motorrads
  takt(F, strecke, dt) {
    this.t += dt; const t = this.t, v = F.v, q = strecke.ort(F.s, F.d), w = q.w, vb = this.vibr, beton = land(F.s).belag, luft = (v/62)**2*vb, wir = 1 + 2.8*this.wirbel, f = this.f, k = this.k, g = this.g, W = this.w, spur = F.d < 6.6 ? 0 : F.d < 10.3 ? 400 : 800;
    // Blickziele
    if ((this.naechst -= dt) < 0 && this.kopf > 0) { this.naechst = 8 + 17*Math.random(); if (Math.abs(F.lage) < .2 && v > 8) { const z = Math.random(); z < .42 ? this.schau('spiegel', z < .26 ? -1 : 1) : z < .78 ? this.schau('tacho') : this.schau('weit', z < .89 ? -1 : 1); } } let zy = 0, zn = 0; if (this.plan.length) { const b = this.plan[0]; zy = b.y*this.kopf; zn = b.n*this.kopf; if ((b.t -= dt) < 0) this.plan.shift(); }
    // Körper in festen kleinen Schritten
    let sch = 0; this.rest += dt; const n = Math.min(24, Math.floor(this.rest/H)); this.rest -= n*H; for (let i = 0; i < n; i++) { const s = F.s - v*(n - 1 - i)*H + spur, hv = profil(s + .72, beton)*vb, hh = profil(s - .70, beton)*vb, dv = this.hv === null ? 0 : kl((hv - this.hv)/H, -1.2, 1.2), dh = this.hh === null ? 0 : kl((hh - this.hh)/H, -1.2, 1.2); this.hv = hv; this.hh = hh; const wf = 15.4, zf = 12.6, av = .5*(wf*wf*(hv - f.z - f.p*.72) + zf*(dv - f.vz - f.vp*.72)), ah = .5*(wf*wf*(hh - f.z + f.p*.70) + zf*(dh - f.vz + f.vp*.70)), az = av + ah; f.vz += az*H; f.z += f.vz*H; f.vp += ((.72*av - .70*ah)/.42 + F.a*.75)*H; f.p += f.vp*H; sch = Math.max(sch, Math.abs(az));
      // Luft: Wirbel verschiedener Größe, hinter Lkw viel stärker
      const rr = Math.random() - .5, r2 = Math.random() - .5, r3 = Math.random() - .5, l1 = 1 - Math.exp(-H*14); W.a += (rr*9 - W.a)*l1; W.b += (r2*9 - W.b)*l1; W.c += (r3*9 - W.c)*l1; const L = luft*wir*this.kopf;
      feder(k, 'z', f.z - f.p*.25, 13.5, .30, W.a*.10*L); feder(k, 'n', this.nz, 9.8, .36, F.a*.27 - az*.075 + W.b*.60*L); this.nz = kl(this.nz - k.n*H*1.1, -.05, .05); feder(k, 'x', 0, 7.6, .42, -F.a*.42 + W.b*.10*L); feder(k, 'y', 0, 17, .24, W.c*1.05*L); feder(k, 'r', 0, 13, .24, (W.a - W.c)*.85*L); feder(k, 'q', 0, 8.5, .35, W.c*.22*L - (F.rollv || 0)*.35);
      feder(g, 'y', zy, 17, 1); feder(g, 'n', zn, 17, 1); feder(this.lg, 'l', 0, 24, .20, (W.b*.45*L + (dv - f.vz)*5.*kl(W.c*2, -1, 1))*Math.min(1, v/12)); }
    this.schlag = sch; this.lenkZ = kl(this.lg.l*2.2, -.014, .014); this.duck += (glatt(v, 47, 66)*(F.last > .5 ? 1 : .5) - this.duck)*(1 - Math.exp(-dt*1.3)); if (!this.atem) this.atemPh += dt*1.75;
    // Motorrad
    const [oy, oz, on] = { kinn: [0, 0, 0], stirn: [.165, .035, -3.2], brust: [-.115, .075, 4.5] }[this.ort], brust = this.ort === 'brust' ? .35 : 1, v0 = V.norm([Math.sin(w), q.st, -Math.cos(w)]), r0 = [Math.cos(w), 0, Math.sin(w)], o0 = V.kreuz(r0, v0), sp = Math.sin(F.psi), cp = Math.cos(F.psi), vv = V.plus(V.mal(v0, cp), r0, sp), r = V.plus(V.mal(r0, cp), v0, -sp);
    const zitter = vb*(F.n > 500 ? .00020 + .00032*glatt(F.n, 3000, 14000) : 0), lg = F.lage + this.lg.l, achsen = (l, p) => { const br = V.plus(V.mal(r, Math.cos(l)), o0, -Math.sin(l)), bo = V.kreuz(br, vv); return [br, dreh(bo, br, p), dreh(vv, br, p)]; }, [br, boo, bv] = achsen(lg, f.p), bod = V.plus(q.p, o0, f.z + Math.sin(t*F.n*.2094)*zitter), M0 = [...br, 0, ...boo, 0, -bv[0], -bv[1], -bv[2], 0, ...V.plus(V.plus(bod, boo, HOCH), bv, MITTE), 1];
    // Auge: sitzt auf dem Fahrer, nicht am Motorrad. In Kurven geht der Oberkörper nach innen, der Kopf bleibt aufrechter
    const D = this.duck, [ar, ao, av] = achsen(F.lage, 0), sitz = V.plus(V.plus(q.p, ao, HOCH), av, MITTE), at = Math.sin(this.atemPh), E = [F.lage*.17 + k.q*.75*brust + .004*welle(t*.31, 6), oy + .425 - .085*D - Math.abs(F.lage)*.055 + k.z*1.0 + at*(.0012 + .0030*this.atem) + .006*welle(t*.23, 7), oz + .575 - .035*D - k.x*brust + .006*welle(t*.19, 8)]; const auge = V.plus(V.plus(V.plus(sitz, ar, E[0]), ao, E[1]), av, -E[2]);
    const kr0 = kruemmung(F.s + Math.max(20, v*1.25)); this.blick += (kl(kr0*Math.max(20, v)*1.25 + F.lage*.10 - F.psi*.30, -.20, .20) - this.blick)*(1 - Math.exp(-dt*2.4)); this.roll += (F.lage*.34 - this.roll)*(1 - Math.exp(-dt*5));
    const roh = { y: this.blick + g.y*brust + k.y*brust + .010*welle(t*.37, 9)*this.kopf, n: g.n*brust + k.n*brust + at*(.0011 + .0042*this.atem) + .008*welle(t*.29, 10)*this.kopf + this.puls*.0011*(welle(t*9.1, 14) + welle(t*11.7, 15)), r: this.roll + k.r*brust + .008*welle(t*.33, 11)*this.kopf };
    // Bildstabilisierung: folgt der geglätteten Bewegung, solange der Rand des Sensors reicht
    const tau = .02 + .30*this.ruhe, rand = .010 + .060*this.ruhe, S = this.s, aus = {}; for (const a in S) { S[a] += (roh[a] - S[a])*(1 - Math.exp(-dt/tau)); aus[a] = roh[a] + kl(S[a] - roh[a], -rand, rand)*Math.min(1, this.ruhe*1.6); }
    const gi = aus.y, ni = (-15.2 + 2.2*D + this.neigung + on)*Math.PI/180 + aus.n, ro = aus.r; let kv = V.plus(V.mal(v0, Math.cos(gi + F.psi*.7)), r0, Math.sin(gi + F.psi*.7)), kr = V.norm(V.kreuz(kv, o0)); kv = dreh(kv, kr, ni); let ko = V.kreuz(kr, kv); const kr2 = V.plus(V.mal(kr, Math.cos(ro)), ko, -Math.sin(ro)); ko = V.kreuz(kr2, kv); kv = V.norm(kv);
    // Zeilenversatz des Sensors aus der ungeglätteten Drehung, dazu die Motorvibration
    let roll = [0, 0, 0, 0]; if (this.alt && dt > 0) { const A = this.alt, z = .0125*(1 - .45*this.ruhe); roll = [kl((roh.y - A.y)/dt*z, -.02, .02), kl((roh.n - A.n)/dt*z, -.02, .02), kl((roh.r - A.r)/dt*z, -.02, .02), 0]; } this.alt = roh;
    const fr = F.n/60*2*.0145, amp = F.n > 500 ? vb*(.00020 + .00070*glatt(F.n, 6500, 14500)*(.4 + .6*F.last))*(1 - this.ruhe*.35) : 0, jell = [amp, 6.2832*fr, t*F.n*.2094 % 6.2832, amp*.5];
    const Mr = new Float32Array(M0); Mr[12] = M0[12] - auge[0]; Mr[13] = M0[13] - auge[1]; Mr[14] = M0[14] - auge[2]; return { auge, r: kr2, o: ko, v: kv, M: Mr, roll, jell, hoch: V.punkt(V.minus(auge, q.p), o0), br, bo: boo, bv, roh, aus };
  }
}
