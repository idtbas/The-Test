// Das TFT-Display: gezeichnet auf eine Leinwand, die als Textur im Cockpit sitzt
const W = 1024, H = 624, S = '"DINish", "DIN Alternate", "Barlow", sans-serif';
const kl = (x, a, b) => Math.min(b, Math.max(a, x));
export class Tacho {
  constructor() { this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d', { alpha: false }); this.nz = 0; this.spitze = 0; this.boot = 0; this.grund = this.skala(); }
  bogen(t) { return [120 + 784*t, 214 - 128*Math.sin(Math.PI*(.10 + .62*t)) + 34]; } // Verlauf der Drehzahlkurve, t = 0…1
  pfad(x, a, b, dy) { x.beginPath(); for (let i = 0; i <= 60; i++) { const [px, py] = this.bogen(a + (b - a)*i/60); i ? x.lineTo(px, py + dy) : x.moveTo(px, py + dy); } }
  skala() { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0e13'); g.addColorStop(1, '#05070a'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineCap = 'butt';
    x.lineWidth = 74; x.strokeStyle = '#171c24'; this.pfad(x, 0, 1, 0); x.stroke(); x.strokeStyle = '#4a1012'; this.pfad(x, 14/15, 1, 0); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= 30; i++) { const [a, b] = this.bogen(i/30), gross = !(i % 2); x.strokeStyle = i >= 28 ? '#ff4a3d' : gross ? '#dfe6ee' : '#7b8794'; x.lineWidth = gross ? 5 : 2.5; x.beginPath(); x.moveTo(a, b - 37); x.lineTo(a, b - (gross ? 62 : 52)); x.stroke(); if (gross) { x.fillStyle = i >= 28 ? '#ff5a4d' : '#eef2f6'; x.font = `600 ${i/2 >= 10 ? 32 : 34}px ${S}`; x.fillText(i/2, a, b - 82); } }
    x.fillStyle = '#7f8b98'; x.font = `400 21px ${S}`; x.textAlign = 'left'; x.fillText('1000/min', 34, 246); x.strokeStyle = '#1d242d'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, 548); x.lineTo(1000, 548); x.moveTo(340, 300); x.lineTo(340, 526); x.moveTo(640, 300); x.lineTo(640, 526); x.stroke(); return c; }
  // z: n, v, gang, lage (rad), gas, bremse, blinkL, blinkR, fern, an, uhr, km, temp, luft, reich, tc
  male(z, dt) {
    const x = this.x, text = (t, a, b, px, f = '#eef2f6', al = 'left', dick = 700) => { x.font = `${dick} ${px}px ${S}`; x.fillStyle = f; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, a, b); }; this.boot = z.an ? Math.min(1, this.boot + dt/1.6) : this.boot;
    let n = z.n; if (this.boot < 1 && z.an) { const b = this.boot; n = Math.max(n, 15000*Math.sin(Math.PI*kl((b - .15)/.85, 0, 1))); } this.nz += (n - this.nz)*(1 - Math.exp(-dt*26)); this.spitze = this.nz > this.spitze ? this.nz : this.spitze - dt*2600; const t = kl(this.nz/15000, 0, 1);
    x.drawImage(this.grund, 0, 0); x.lineCap = 'butt'; if (t > .002) { x.lineWidth = 74; const g = x.createLinearGradient(120, 0, 904, 0); g.addColorStop(0, '#cfd8e2'); g.addColorStop(.60, '#f4f7fa'); g.addColorStop(.80, '#ffd23c'); g.addColorStop(.93, '#ff3b2e'); g.addColorStop(1, '#ff2418'); x.strokeStyle = g; this.pfad(x, 0, t, 0); x.stroke(); } if (this.spitze > 3000) { const [a, b] = this.bogen(kl(this.spitze/15000, 0, 1)); x.fillStyle = '#ff5a4d'; x.fillRect(a - 3, b - 37, 6, 74); }
    const [ax, ay] = this.bogen(t); x.fillStyle = '#ffffff'; x.fillRect(ax - 4, ay - 44, 8, 88);
    // Gang
    const blitz = z.n > 13900 && Math.floor(z.uhrS*14) & 1; if (blitz) { x.fillStyle = '#ff2a1d'; x.beginPath(); x.roundRect(402, 296, 176, 232, 22); x.fill(); } text(z.gang ? z.gang : 'N', 490, 502, 262, z.gang ? '#ffffff' : '#35e06a', 'center');
    // Tempo
    text(Math.round(z.v*3.6), 985, 470, 224, '#ffffff', 'right'); text('km/h', 985, 520, 36, '#9aa6b3', 'right', 400);
    // Schräglage
    const cx = 182, cy = 474, R = 118; x.lineWidth = 13; x.strokeStyle = '#1f2630'; x.beginPath(); x.arc(cx, cy, R, Math.PI*1.12, Math.PI*1.88); x.stroke(); const q = kl(z.lage, -1, 1)*.98; x.strokeStyle = Math.abs(z.lage) > .7 ? '#ff5a3c' : '#4cc3ff'; x.beginPath(); x.arc(cx, cy, R, Math.PI*1.5 + Math.min(0, q), Math.PI*1.5 + Math.max(0, q)); x.stroke(); x.save(); x.translate(cx, cy); x.rotate(z.lage); x.fillStyle = '#e8edf2'; x.beginPath(); x.moveTo(0, -R + 14); x.lineTo(-9, -R + 34); x.lineTo(9, -R + 34); x.fill(); x.restore(); text(Math.abs(Math.round(z.lage*57.3)) + '°', cx + 6, cy + 8, 76, '#ffffff', 'center'); text('Schräglage', cx, cy + 44, 25, '#8b97a4', 'center', 400);
    // Fußzeile
    text(z.uhr, 34, 596, 34); text(z.modus || 'DYNAMIC', 210, 596, 30, '#4cc3ff'); text('DTC ' + (z.tc ?? 2), 400, 596, 30, '#c6cfd8', 'left', 400); text(z.temp + ' °C', 540, 596, 30, '#c6cfd8', 'left', 400); text(z.km.toFixed(1).replace('.', ',') + ' km', 990, 596, 34, '#eef2f6', 'right'); text(z.luft + ' °C', 790, 596, 30, '#c6cfd8', 'right', 400);
    // Leuchten oben
    const pfeil = (px, s, an) => { x.fillStyle = an ? '#2bef62' : '#14251a'; x.beginPath(); x.moveTo(px - s*26, 40); x.lineTo(px, 16); x.lineTo(px, 29); x.lineTo(px + s*26, 29); x.lineTo(px + s*26, 51); x.lineTo(px, 51); x.lineTo(px, 64); x.fill(); }; pfeil(62, 1, z.blinkL); pfeil(962, -1, z.blinkR); x.strokeStyle = x.fillStyle = z.fern ? '#3a7bff' : '#101a2c'; x.lineWidth = 5; x.beginPath(); x.arc(62, 122, 17, -Math.PI/2, Math.PI/2); x.closePath(); x.fill(); for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo(54, 122 + i*13); x.lineTo(30, 122 + i*13); x.stroke(); }
    if (z.schalt) text(z.schalt, 962, 128, 26, '#ffd23c', 'right');
    // Nachricht vom Telefon, wie sie ein vernetztes Display einblendet
    if (z.post && z.postAn > .01) { const k = z.postAn, passt = (s, y, px, f) => { x.font = `700 ${px}px ${S}`; const br = Math.min(1, 910/x.measureText(s).width); text(s, 56, y, px*br, f); }; x.save(); x.globalAlpha = Math.min(1, k*1.2); x.translate(0, (1 - k)*60); x.fillStyle = '#0e1520'; x.beginPath(); x.roundRect(16, 262, W - 32, 350, 28); x.fill(); x.strokeStyle = '#3a7be0'; x.lineWidth = 5; x.stroke(); passt(z.post[0], 336, 58, '#8fbcff'); passt(z.post[1], z.post[2] ? 448 : 500, 104, '#ffffff'); if (z.post[2]) passt(z.post[2], 566, 104, '#ffffff'); x.restore(); }
    if (!z.an) { x.fillStyle = 'rgba(4,6,9,.72)'; x.fillRect(0, 0, W, H); } else if (this.boot < .16) { x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H); text('R4 1000', W/2, H/2 + 30, 92, '#fff', 'center'); }
    return this.c;
  }
}
