// Läuft im Tonfaden: rechnet den Motor in Echtzeit und schickt dem Bild ab und zu einen Zwischenstand
class Achtzylinder extends AudioWorkletProcessor {
  constructor(o) {
    super(); const q = o.processorOptions, x = this.x = new WebAssembly.Instance(new WebAssembly.Module(q.kern), {}).exports, b = x.memory.buffer;
    this.ein = new Float32Array(b, x.ein(), 48); this.ein.set(q.ein); this.plan = new Float32Array(b, x.plan(), 4096); this.plan.set(q.plan); new Float32Array(b, x.bahn(), q.bahn.length).set(q.bahn); this.mont = new Float32Array(b, x.montage(), 320); if (q.mont) this.mont.set(q.mont); this.kf = new Float32Array(b, x.kennfeld(), 256); if (q.kf) this.kf.set(q.kf); x.start(sampleRate, q.teil, q.koernung);
    this.aus = new Float32Array(b, x.aus(), 256); this.info = new Float32Array(b, x.info(), 256); this.takt = new Float32Array(b, x.takt(), 16*864); this.tj = 0;
    this.karte();
    this.uhr = 0; this.spiel = 0; this.n = 0; this.blende = 0; this.ziel = 1; this.umbau = null; this.lebt = true;
    this.port.onmessage = ({ data: d }) => {
      if (d.ein) for (const [i, w] of d.ein) this.ein[i] = w;
      if (d.zahlen) { if (this.umbau) this.umbau = { ein: [...this.umbau.ein, ...d.zahlen.ein], plan: d.zahlen.plan }; else { for (const [i, w] of d.zahlen.ein) this.ein[i] = w; this.plan.fill(0); this.plan.set(d.zahlen.plan); x.zahlen(); } } // gleiche Rohre: ohne Lücke
      if (d.umbau) { this.umbau = { ein: [...(this.umbau?.ein || []), ...d.umbau.ein], plan: d.umbau.plan }; this.ziel = 0; }
      if (d.sprung) { this.sprung = this.sprung ? { ein: [...this.sprung.ein, ...d.sprung.ein], setze: [...this.sprung.setze, ...d.sprung.setze] } : d.sprung; this.ziel = 0; } // Ortswechsel: kurz ausblenden, umsetzen, einblenden
      if (d.mont) this.mont.set(d.mont); if (d.kf) this.kf.set(d.kf);
      if (d.setze) for (const [i, w] of d.setze) x.setze(i, w);
      if (d.ende) this.lebt = false;
    };
  }
  karte() { const k = new Int32Array(this.x.memory.buffer, this.x.karte(), 145); this.rohre = Array.from(k.slice(1, 1 + 2*k[0])); this.port.postMessage({ rohre: this.rohre }); }
  process(_, [aus]) {
    const L = aus[0], R = aus[1] || L, n = L.length;
    if (this.umbau && this.blende < .01) { for (const [i, w] of this.umbau.ein) this.ein[i] = w; this.plan.fill(0); this.plan.set(this.umbau.plan); this.x.umbau(); this.karte(); this.umbau = null; this.pause = 14; }
    if (this.sprung && this.blende < .02) { for (const [i, w] of this.sprung.ein) this.ein[i] = w; for (const [i, w] of this.sprung.setze) this.x.setze(i, w); this.x.setze(7, 1); this.sprung = null; this.pause = 3; }
    const z = this.x.rechne(n), a = this.aus; let b = this.blende; if (this.pause > 0) { this.pause--; if (!this.pause) this.ziel = 1; }
    for (let i = 0; i < n; i++) { b += (this.ziel - b)*.0025; L[i] = a[2*i]*b; R[i] = a[2*i + 1]*b; }
    this.blende = b;
    // Überlast erkennen: läuft die Wanduhr dem Ton davon, war die Rechnung zu langsam
    if (this.n % 64 === 0) { const j = Date.now(), t = currentTime*1000; if (this.uhr) { const v = (j - this.uhr) - (t - this.ton); if (j - this.uhr < 700 && v > -80) this.spiel = Math.max(0, this.spiel*.93 + v); else this.spiel = 0; if (this.spiel > 90 && this.n > 900) { this.port.postMessage({ ueberlast: this.spiel }); this.spiel = 0; } } this.uhr = j; this.ton = t; }
    if (++this.n % 6 === 0) { const p = new Float32Array(this.x.memory.buffer, this.x.druck(), z + 1).slice(); const nz = this.plan[0] || 2, j = this.tj = (this.tj + 1) % nz, t = this.takt.slice(j*864, j*864 + 864); this.port.postMessage({ p, info: this.info.slice(), j, takt: t }, [p.buffer, t.buffer]); } // Verlauf des letzten Umlaufs, je Sendung ein Zylinder
    return this.lebt;
  }
}
registerProcessor('achtzylinder', Achtzylinder);
