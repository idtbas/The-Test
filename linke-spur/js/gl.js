// Kleine Schicht über WebGL2: Programme, Netze, Texturen, Zeichenziele
export function macheGL(canvas) {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!g) throw new Error('Dieser Browser kann kein WebGL2.');
  if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) throw new Error('Dieses Gerät kann keine HDR-Bilder zeichnen.');
  g.getExtension('OES_texture_float_linear'); const ani = g.getExtension('EXT_texture_filter_anisotropic');
  const proben = [...(g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES) || [])];
  return { g, ani, maxAni: ani ? g.getParameter(ani.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1, msaa: proben.includes(4) ? 4 : proben.includes(2) ? 2 : 0 };
}
const KOPF = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DArrayShadow;\n';
export function programm(g, name, vs, fs, bloecke = {}) {
  const teil = (typ, q) => { const s = g.createShader(typ); g.shaderSource(s, KOPF + q); g.compileShader(s); return s; };
  const p = g.createProgram(), v = teil(g.VERTEX_SHADER, vs), f = teil(g.FRAGMENT_SHADER, fs); g.attachShader(p, v); g.attachShader(p, f); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) { const l = [g.getShaderInfoLog(v), g.getShaderInfoLog(f), g.getProgramInfoLog(p)].filter(Boolean).join('\n'), nr = +(/ERROR: 0:(\d+)/.exec(l)?.[1] || 0), q = (g.getShaderParameter(v, g.COMPILE_STATUS) ? KOPF + fs : KOPF + vs).split('\n'); throw new Error(`Shader ${name}: ${l}\n${q.slice(Math.max(0, nr - 3), nr + 2).join('\n')}`); }
  const u = {}; let einheit = 0; g.useProgram(p); const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i), ort = g.getUniformLocation(p, a.name); if (!ort) continue; const k = a.name.replace(/\[0\]$/, '');
    if (a.type === g.SAMPLER_2D || a.type === g.SAMPLER_2D_ARRAY || a.type === g.SAMPLER_2D_ARRAY_SHADOW) { const e = einheit++; g.uniform1i(ort, e); const art = a.type === g.SAMPLER_2D ? g.TEXTURE_2D : g.TEXTURE_2D_ARRAY; u[k] = t => { g.activeTexture(g.TEXTURE0 + e); g.bindTexture(art, t); }; }
    else u[k] = { [g.FLOAT]: x => typeof x === 'number' ? g.uniform1f(ort, x) : g.uniform1fv(ort, x), [g.FLOAT_VEC2]: x => g.uniform2fv(ort, x), [g.FLOAT_VEC3]: x => g.uniform3fv(ort, x), [g.FLOAT_VEC4]: x => g.uniform4fv(ort, x), [g.FLOAT_MAT4]: x => g.uniformMatrix4fv(ort, false, x), [g.FLOAT_MAT3]: x => g.uniformMatrix3fv(ort, false, x), [g.INT]: x => g.uniform1i(ort, x) }[a.type]; }
  for (const b in bloecke) { const i = g.getUniformBlockIndex(p, b); if (i !== g.INVALID_INDEX) g.uniformBlockBinding(p, i, bloecke[b]); }
  return { p, u, nutze(w) { g.useProgram(p); if (w) this.setze(w); return this; }, setze(w) { for (const k in w) u[k]?.(w[k]); return this; } };
}
// attr: { ort, daten, n, inst, norm, ganz }
export function netz(g, attr, index) {
  const vao = g.createVertexArray(); g.bindVertexArray(vao); const puffer = {};
  const TYP = { Float32Array: g.FLOAT, Int8Array: g.BYTE, Uint8Array: g.UNSIGNED_BYTE, Int16Array: g.SHORT, Uint16Array: g.UNSIGNED_SHORT };
  for (const a of attr) { const b = puffer[a.ort] = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, a.daten, a.dyn ? g.DYNAMIC_DRAW : g.STATIC_DRAW); g.enableVertexAttribArray(a.ort); g.vertexAttribPointer(a.ort, a.n, TYP[a.daten.constructor.name], !!a.norm, 0, 0); if (a.inst) g.vertexAttribDivisor(a.ort, 1); }
  let typ = 0, zahl = attr[0].daten.length/attr[0].n; if (index) { const b = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, b); g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW); typ = index instanceof Uint32Array ? g.UNSIGNED_INT : g.UNSIGNED_SHORT; zahl = index.length; }
  g.bindVertexArray(null);
  return { vao, zahl, puffer, setze(ort, d) { g.bindBuffer(g.ARRAY_BUFFER, puffer[ort]); g.bufferSubData(g.ARRAY_BUFFER, 0, d); }, male(inst = 0, modus = g.TRIANGLES) { g.bindVertexArray(vao); if (index) inst ? g.drawElementsInstanced(modus, zahl, typ, 0, inst) : g.drawElements(modus, zahl, typ, 0); else inst ? g.drawArraysInstanced(modus, 0, zahl, inst) : g.drawArrays(modus, 0, zahl); } };
}
// Instanzen ohne eigene Punkte teilen sich ein Netz: neue Hülle um vorhandene Puffer
export const FORM = g => ({ rgba8: [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE], r8: [g.R8, g.RED, g.UNSIGNED_BYTE], rgba16: [g.RGBA16F, g.RGBA, g.HALF_FLOAT], rg16: [g.RG16F, g.RG, g.HALF_FLOAT], r16: [g.R16F, g.RED, g.HALF_FLOAT], rgba32: [g.RGBA32F, g.RGBA, g.FLOAT], srgb8: [g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE] });
export function textur(G, w, h, form, o = {}) {
  const { g } = G, t = g.createTexture(), [i, f, y] = FORM(g)[form]; g.bindTexture(g.TEXTURE_2D, t); const stufen = o.mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; g.texStorage2D(g.TEXTURE_2D, stufen, i, w, h);
  if (o.daten) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, !!o.kippen); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); o.daten instanceof HTMLCanvasElement || o.daten instanceof HTMLImageElement || typeof ImageBitmap !== 'undefined' && o.daten instanceof ImageBitmap ? g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, f, y, o.daten) : g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, f, y, o.daten); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); if (o.mip) g.generateMipmap(g.TEXTURE_2D); }
  const nah = o.punkt ? g.NEAREST : g.LINEAR; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, nah); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, o.mip ? g.LINEAR_MIPMAP_LINEAR : nah);
  const W = o.wieder ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, o.wiederS ? g.REPEAT : W); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, W);
  if (o.ani && G.ani) g.texParameterf(g.TEXTURE_2D, G.ani.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.ani, G.maxAni)); return t;
}
// Zeichenziel, auf Wunsch mit Kantenglättung und mehreren Farben
export function ziel(G, w, h, formen, o = {}) {
  const { g } = G, z = { w, h, tex: [], alles: [] }, F = FORM(g), ms = o.ms || 0; z.fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, z.fb);
  formen.forEach((f, i) => { const t = textur(G, w, h, f, o.tex?.[i] || o); z.tex.push(t); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); });
  if (o.tiefe && !ms) { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); z.alles.push(r); }
  if (formen.length > 1) g.drawBuffers(formen.map((_, i) => g.COLOR_ATTACHMENT0 + i));
  if (ms) { z.ms = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, z.ms); const rb = (f, a) => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, f, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, a, g.RENDERBUFFER, r); z.alles.push(r); }; formen.forEach((f, i) => rb(F[f][0], g.COLOR_ATTACHMENT0 + i)); rb(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT); g.drawBuffers(formen.map((_, i) => g.COLOR_ATTACHMENT0 + i)); }
  z.binde = () => { g.bindFramebuffer(g.FRAMEBUFFER, z.ms || z.fb); g.viewport(0, 0, w, h); };
  z.loese = () => { if (!z.ms) return; g.bindFramebuffer(g.READ_FRAMEBUFFER, z.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, z.fb); formen.forEach((_, i) => { g.readBuffer(g.COLOR_ATTACHMENT0 + i); g.drawBuffers(formen.map((_, k) => k === i ? g.COLOR_ATTACHMENT0 + i : g.NONE)); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST); }); g.drawBuffers(formen.map((_, i) => g.COLOR_ATTACHMENT0 + i)); g.bindFramebuffer(g.READ_FRAMEBUFFER, z.ms); g.invalidateFramebuffer?.(g.READ_FRAMEBUFFER, [...formen.map((_, i) => g.COLOR_ATTACHMENT0 + i), g.DEPTH_ATTACHMENT]); };
  z.weg = () => { z.tex.forEach(t => g.deleteTexture(t)); z.alles.forEach(r => g.deleteRenderbuffer(r)); g.deleteFramebuffer(z.fb); if (z.ms) g.deleteFramebuffer(z.ms); };
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('Zeichenziel unvollständig'); g.bindFramebuffer(g.FRAMEBUFFER, null); return z;
}
// ---------- Rechnen mit Matrizen (spaltenweise) ----------
export const mal = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4 + j]*b[i*4 + k]; r[i*4 + j] = s; } return r; };
export const projektion = (tx, ty, n, f) => new Float32Array([1/tx, 0, 0, 0, 0, 1/ty, 0, 0, 0, 0, -(f + n)/(f - n), -1, 0, 0, -2*f*n/(f - n), 0]);
export const sicht = (r, o, z) => new Float32Array([r[0], o[0], -z[0], 0, r[1], o[1], -z[1], 0, r[2], o[2], -z[2], 0, 0, 0, 0, 1]); // rechts, oben, vorwärts; das Auge sitzt im Ursprung
export const V = { plus: (a, b, k = 1) => [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k], minus: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mal: (a, k) => [a[0]*k, a[1]*k, a[2]*k], punkt: (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], kreuz: (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], norm: a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; } };
// Drehung um eine Achse, wirkt auf die drei Richtungen r, o, v
export const dreh = (v, k, w) => { const c = Math.cos(w), s = Math.sin(w), d = V.punkt(v, k)*(1 - c), q = V.kreuz(k, v); return [v[0]*c + q[0]*s + k[0]*d, v[1]*c + q[1]*s + k[1]*d, v[2]*c + q[2]*s + k[2]*d]; };

// Schattenkarten: mehrere Tiefenbilder in einer Textur, Vergleich beim Abtasten
export function schattenkarten(G, n, lagen) { const { g } = G, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.DEPTH_COMPONENT24, n, n, lagen); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D_ARRAY, a, b);
  const fb = Array.from({ length: lagen }, (_, i) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, t, 0, i); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return f; }); g.bindFramebuffer(g.FRAMEBUFFER, null); return { t, n, binde(i) { g.bindFramebuffer(g.FRAMEBUFFER, fb[i]); g.viewport(0, 0, n, n); g.clearDepth(1); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); } }; }
export const ortho = (r, h, n, f) => new Float32Array([1/r, 0, 0, 0, 0, 1/h, 0, 0, 0, 0, -2/(f - n), 0, 0, 0, -(f + n)/(f - n), 1]);
