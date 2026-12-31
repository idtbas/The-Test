// Gemeinsame Bausteine der Shader. Helligkeiten in cd/m², Lichtstärken in cd, Beleuchtung in lx, Längen in Metern, alles relativ zum Auge
import { DS, N } from './strecke.js';
export const LICHTER = 14, KAESTEN = 7;
export const BILD = `
layout(std140) uniform Bild {
  mat4 uVP; mat4 uVPalt; mat4 uSM[3]; // Schattenkarten der Sonne: Cockpit, Nähe, Umgebung
  vec4 uVersatz; // Weg des Auges seit dem letzten Bild, Belichtungsweg der Straße in m
  vec4 uKam;     // s im Block, d, Höhe, Zeit
  vec4 uTab;     // s der ersten Tabellenzeile im Block, Nummer des Blocks, s auf 4 m gerundet, Geschwindigkeit
  vec4 uLuft;    // Nebelfarbe, Dichte
  vec4 uLage;    // Nässe, Regen, Tageslicht 0..1, Tunnel 0..1
  vec4 uTunnel;  // Lampenfarbe, s des Tunnelanfangs im Block
  vec4 uSonne;   // Richtung zur Sonne, sichtbar 0..1
  vec4 uSonnF;   // Beleuchtungsstärke der Sonne, Vorbelichtung
  vec4 uSch; vec4 uSchV; vec4 uSchR; vec4 uSchO; // Scheinwerfer: Ort + Abblendlicht, vorwärts + Fernlicht, rechts, oben
  vec4 uL0[${LICHTER}]; vec4 uL1[${LICHTER}]; vec4 uL2[${LICHTER}]; // Ort + Stärke, Richtung + Art, Farbe
  vec4 uK0[${KAESTEN}]; vec4 uK1[${KAESTEN}]; // Kästen der Fahrzeuge: Ort + Richtung, halbe Breite, Höhe, Länge
  vec4 uZahl;    // Lichter, Kästen, Lichter für Nebensachen, Schattenkarten an
};
const float PI = 3.14159265;
float hash(float n){ uint x = uint(int(floor(n*64. + .5)) + 4000000); x = (x ^ (x >> 16u))*0x45d9f3bu; x = (x ^ (x >> 16u))*0x45d9f3bu; x ^= x >> 16u; return float(x & 0xffffffu)/16777216.; }
`;
export const WEG = BILD + `
uniform sampler2D tWeg;
struct Ort { vec3 p; vec3 r; vec3 o; vec3 v; vec4 k; vec4 l; };
Ort weg(float s, float d, float h){
  float u = clamp((s - uTab.x)/${DS}., 0., ${N - 2}.); int i = int(u); float t = u - float(i);
  vec4 a = texelFetch(tWeg, ivec2(i, 0), 0), b = texelFetch(tWeg, ivec2(i + 1, 0), 0), m = mix(a, b, t); Ort o;
  o.k = mix(texelFetch(tWeg, ivec2(i, 1), 0), texelFetch(tWeg, ivec2(i + 1, 1), 0), t); o.l = mix(texelFetch(tWeg, ivec2(i, 2), 0), texelFetch(tWeg, ivec2(i + 1, 2), 0), t);
  float e = sign(d)*min(abs(d), 18.9), c = cos(m.w), z = sin(m.w), q = -.022*abs(e) - o.k.x*38.*e, st = o.l.w;
  o.v = normalize(vec3(z, st, -c)); o.r = normalize(vec3(c, -.022*sign(d) - o.k.x*38., z)); o.o = cross(o.r, o.v);
  o.p = m.xyz + vec3(c, 0., z)*d + vec3(0., q, 0.) + o.o*h; return o; }
`;
export const VAUS = `void ausgabe(vec3 P, out vec4 jetzt, out vec4 vorher){ jetzt = uVP*vec4(P, 1.); vorher = uVPalt*vec4(P + uVersatz.xyz, 1.); gl_Position = jetzt; }
`;
export const AUS = `
layout(location = 0) out vec4 oF; layout(location = 1) out vec4 oV;
void bewegung(vec4 j, vec4 v, float marke){ vec2 a = j.xy/max(j.w, 1e-4), b = v.xy/max(v.w, .02); oV = vec4(clamp((a - b)*.5, -1., 1.), j.w, marke); }
vec4 raus(vec3 F){ return vec4(min(max(F, 0.)*uSonnF.w, vec3(60000.)), 1.); }
`;
export const HIMMELUV = `vec2 himmelUV(vec3 w){ return vec2(atan(w.x, -w.z)/6.2831853 + .5, acos(clamp(w.y, -1., 1.))/3.14159265); }
uniform sampler2D tHimmel; vec3 himmel(vec3 w, float lod){ return textureLod(tHimmel, himmelUV(w), lod).rgb; }`;
// Sonnenlicht mit drei Schattenkarten; die Halbschatten werden mit der Entfernung weicher
export const SONNE = `
uniform highp sampler2DArrayShadow tSchatten;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
float karte(int c, vec3 P, float r, float rnd){ vec4 q = uSM[c]*vec4(P, 1.); vec3 u = q.xyz*.5 + .5; float s = 0.; for (int i = 0; i < 5; i++) { float w = (float(i) + rnd)*2.39996, k = sqrt((float(i) + .5)/5.)*r; s += texture(tSchatten, vec4(u.xy + vec2(cos(w), sin(w))*k, float(c), u.z)); } return s*.2; }
bool drin(int c, vec3 P, float rand){ vec3 q = abs((uSM[c]*vec4(P, 1.)).xyz); return max(q.x, q.y) < 1. - rand && q.z < 1.; }
float sonnig(vec3 P, vec3 N, float nah){ if (uSonne.w < .01) return 0.; if (uZahl.w < .5) return uSonne.w; float rnd = ign(gl_FragCoord.xy + 7.31*fract(uKam.w*31.)), nl = max(dot(N, uSonne.xyz), 0.), sch = 1. - nl; float a = 1.;
  if (nah > .5 && drin(0, P, .02)) a = karte(0, P + N*(.0012 + .0045*sch), .0022, rnd); if (drin(1, P, .02)) a = min(a, karte(1, P + N*(.012 + .05*sch), .0016, rnd)); if (a > 0. && drin(2, P, .02)) { vec3 q = abs((uSM[2]*vec4(P, 1.)).xyz); a = min(a, mix(karte(2, P + N*(.10 + .30*sch), .0014, rnd), .75, smoothstep(.85, .98, max(q.x, q.y)))); } return a*uSonne.w; }
`;
export const LICHT = HIMMELUV + SONNE + `
// Abblendlicht nach EU-Muster: scharfe Kante, rechts ansteigend, dazu Fernlicht. Ergebnis in cd
vec3 scheinwerfer(vec3 w){
  float z = dot(w, uSchV.xyz); if (z < .04) return vec3(0.); float a = dot(w, uSchR.xyz)/z, e = dot(w, uSchO.xyz)/z, c = -.0105 + clamp((a - .004)*.24, 0., .040);
  vec3 k = vec3(1.) - smoothstep(vec3(c - .010, c - .008, c - .005), vec3(c + .0035, c + .005, c + .0085), vec3(e)); float ea = e + .020, eb = e + .046, em = e + .11, en = e + .27;
  // Lichtstärke nimmt nach unten so ab, dass die Straße von nah bis fern gleichmäßig hell wirkt
  float kern = 46000.*exp(-(a - .02)*(a - .02)/.034 - ea*ea/.00032), breit = 9500.*exp(-a*a/.44 - eb*eb/.0017), mittel = 1700.*exp(-a*a/.95 - em*em/.0085), nah = 120.*exp(-a*a/1.5 - en*en/.03), streu = 210.*exp(-a*a/.8 - e*e/.06);
  float rest = 1. + .06*sin(a*21. + 1.)*exp(-a*a*3.); vec3 I = (kern + breit + mittel + nah)*rest*k + streu; I *= uSch.w; float f2 = a*a + e*e; I += uSchV.w*(62000.*exp(-f2/.0055) + 9000.*exp(-a*a/.12 - e*e/.012)); return I*vec3(.97, .99, 1.045); }
float abblend(float a, float e){ float c = -.011 + clamp(a*.24, 0., .035), k = 1. - smoothstep(c - .010, c + .008, e); return (13000.*exp(-(a - .03)*(a - .03)/.03 - (e + .028)*(e + .028)/.0007) + 5200.*exp(-a*a/.35 - (e + .08)*(e + .08)/.009))*k + 160.*exp(-a*a/.6 - e*e/.06); }
// Lichtstärke von Lampe i in Richtung w (von der Lampe weg)
vec3 lampe(int i, vec3 w){ float art = uL1[i].w; vec3 v = uL1[i].xyz; float I;
  if (art < .5) I = uL0[i].w*(.25 + .75*max(dot(w, v), 0.))*step(-.2, dot(w, v)); // Rückleuchte
  else if (art < 1.5) { float z = dot(w, v); if (z < .05) return vec3(0.); vec3 r = normalize(cross(v, vec3(0., 1., 0.))); I = uL0[i].w*abblend(dot(w, r)/z, dot(w, cross(r, v))/z); } // Abblendlicht anderer Fahrzeuge
  else I = uL0[i].w; return I*uL2[i].rgb; }
float ggx(float nh, float a2){ float q = nh*nh*(a2 - 1.) + 1.; return a2/(PI*q*q); }
float glanz(vec3 N, vec3 V, vec3 L, float a, float f0){ vec3 H = normalize(V + L); float nl = max(dot(N, L), 0.), nv = max(dot(N, V), .02), nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.), a2 = a*a, k = a*.5; float F = f0 + (1. - f0)*pow(1. - vh, 5.); return min(ggx(nh, a2), 9000.)*F*.25*nl/((nl*(1. - k) + k)*(nv*(1. - k) + k)); }
// Tunnellampen: alle 12 m eine, zwei Reihen. Kommt als Beleuchtungsstärke zurück
vec3 tunnelLicht(vec3 P, vec3 N, float s, float d, float h, vec3 v, vec3 r, vec3 o){ float drin = uLage.w*smoothstep(-9., 3., s - uTunnel.w)*(1. - smoothstep(877., 889., s - uTunnel.w)); if (drin < .01) return vec3(0.); vec3 E = vec3(0.); float x = mod(s - uTunnel.w, 12.); for (int i = -1; i <= 1; i++) for (int j = 0; j < 2; j++) { vec3 q = vec3((d < 0. ? -1. : 1.)*(j == 0 ? 5.2 : 12.4) - d, 5.35 - h, 6. - x + float(i)*12.); float l2 = dot(q, q); vec3 L = (r*q.x + o*q.y + v*q.z)/sqrt(l2); E += max(dot(N, L)*.85 + .15, 0.)*max(q.y, .2)/sqrt(l2)/l2; } return E*1150.*uTunnel.rgb*drin*(1. + 34.*pow(uLage.z, 5.)*(exp(-max(s - uTunnel.w, 0.)/55.) + .35*exp(-max(uTunnel.w + 880. - s, 0.)/40.))); } // Einfahrt am Tag heller beleuchtet, damit sich das Auge gewöhnt
// Schatten der Fahrzeuge im eigenen Scheinwerferlicht
float schatten(vec3 P, vec3 von){ float r = 1.; for (int i = 0; i < int(uZahl.y); i++) { vec3 k = uK0[i].xyz, h = uK1[i].xyz; float c = cos(uK0[i].w), s = sin(uK0[i].w); vec3 a = P - k, b = von - k; a = vec3(a.x*c + a.z*s, a.y, -a.x*s + a.z*c); b = vec3(b.x*c + b.z*s, b.y, -b.x*s + b.z*c); vec3 q = b - a; vec3 iq = 1./(q + vec3(1e-5)), t0 = (-h - a)*iq, t1 = (h - a)*iq, mi = min(t0, t1), ma = max(t0, t1); float n = max(max(mi.x, mi.y), max(mi.z, .004)), f = min(min(ma.x, ma.y), min(ma.z, 1.)); r *= 1. - smoothstep(-.004, .006, f - n); } return r; }
// Verdeckung des Himmelslichts unter Fahrzeugen
float darunter(vec3 P){ float r = 1.; for (int i = 0; i < int(uZahl.y); i++) { vec3 h = uK1[i].xyz; float c = cos(uK0[i].w), s = sin(uK0[i].w); vec3 a = P - uK0[i].xyz; vec2 q = abs(vec2(a.x*c + a.z*s, -a.x*s + a.z*c)) - h.xz; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); r *= 1. - .92*(1. - smoothstep(-.35, .75, d))*step(-h.y - 1., a.y); r *= 1. - .22*(1. - smoothstep(0., 2.6, d))*step(-h.y - 1., a.y); } return r; }
// Luft zwischen Auge und Ding: Dunst nimmt die Farbe des Himmels am Horizont an und leuchtet zur Sonne hin
vec3 dunst(vec3 F, vec3 P){ float d = length(P), q = 0.; vec3 w = P/max(d, .01);
  if (uLage.w > .5) { float s0 = uKam.x, s1 = s0 + dot(P, normalize(vec3(uSchV.x, 0., uSchV.z))), a = min(s0, s1), b = max(s0, s1); q = clamp((min(b, uTunnel.w + 880.) - max(a, uTunnel.w))/max(b - a, .5), 0., 1.); }
  float da = d*(1. - q), f = 1. - exp(-da*uLuft.w - pow(da*uLuft.w*.7, 2.)), g = 1. - exp(-d*q*.00042); vec3 h = mix(uLuft.rgb, himmel(normalize(vec3(w.x, max(w.y, .03), w.z)), 5.)*.85, .8); float c = max(dot(w, uSonne.xyz), 0.); h += uSonnF.rgb*uSonne.w*(.018*pow(c, 5.) + .05*pow(c, 40.)); return mix(mix(F, h, f), vec3(6.5, 5.6, 4.2), g); }
`;
export const RAUSCH = `
uniform sampler2D tRausch; // 256², vier unabhängige Kanäle, wiederholt
float fbm(vec2 p){ return texture(tRausch, p).r*.5 + texture(tRausch, p*2.03 + .17).g*.25 + texture(tRausch, p*4.1 + .31).b*.125 + texture(tRausch, p*8.3 + .7).a*.0625; }
`;
