// As marcas do tempo e as sombras de contato: umidade no pé das paredes, tinta desbotada, escorridos, o escuro sob os beirais e em volta de
// tudo o que encosta no chão. É pintado uma vez, ao montar a praça, nas texturas que já existem: não pesa a cada quadro.
import * as THREE from 'three';

export const sorteio = s => { s = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const semente = texto => [...texto].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7);
const TERRA = '52,38,26', MUSGO = '58,62,38', SOMBRA = '26,20,16';

const bolha = (g, x, y, rx, ry, cor, a) => {
  g.save(); g.translate(x, y); g.scale(rx, ry); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  d.addColorStop(0, `rgba(${cor},${a})`); d.addColorStop(.55, `rgba(${cor},${a * .55})`); d.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore();
};
const degrade = (g, x, y0, w, y1, cor, a) => { const d = g.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, `rgba(${cor},${a})`); d.addColorStop(.4, `rgba(${cor},${a * .45})`); d.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = d; g.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0)); };
// só por cima do que já está pintado, sem mexer na transparência (é ela que marca os vidros que acendem à noite: noite.js)
const porCima = (g, f) => { g.save(); g.globalCompositeOperation = 'source-atop'; f(); g.restore(); };

// parede de L x H metros (y para baixo): pe = altura do barrado, topo = onde acaba a cimalha. Antes de desenhar portas e janelas
export function desgastar(g, L, H, { pe, topo, forca = 1, r }) {
  porCima(g, () => {
    for (let i = 0; i < L * H / 5; i++) bolha(g, r() * L, topo + r() * (H - topo), .7 + r() * 1.8, .5 + r() * 1.3, r() < .5 ? '255,250,238' : TERRA, (.05 + r() * .07) * forca); // desbotado
    for (let i = 0; i < L * 1.1; i++) { const y = topo + .02; degrade(g, r() * L, y, .03 + r() * .1, y + .4 + r() ** 2 * 2, TERRA, (.08 + r() * .14) * forca); } // escorridos da cimalha
    for (let i = 0; i < L * 2.4; i++) bolha(g, r() * L, H - pe + .08, .3 + r() * .6, .15 + r() * r() * .85, r() < .3 ? MUSGO : TERRA, (.1 + r() * .16) * forca); // umidade que sobe
    for (let i = 0; i < L / 4 * forca; i++) { // tinta que soltou e mostra o reboco
      const x = r() * L, y = H - pe - .1 - r() * .5, t = .07 + r() * .14; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = t * (.55 + r() * .7); g.lineTo(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d); } g.fillStyle = 'rgba(176,158,132,.55)'; g.fill();
    }
    degrade(g, 0, topo, L, topo + 1.15, SOMBRA, .36); // sombra do beiral
    degrade(g, 0, H, L, H - .55, SOMBRA, .5); // encontro com o chão
  });
}
// um vão pronto: a parede faz sombra dentro dele e a chuva escorre das pontas do peitoril
export function marcarVao(g, x, y, w, base, reto, r) {
  porCima(g, () => {
    if (reto) degrade(g, x, y, w, y + .5, SOMBRA, .5);
    const d = g.createLinearGradient(x, 0, x + .16, 0); d.addColorStop(0, `rgba(${SOMBRA},.4)`); d.addColorStop(1, `rgba(${SOMBRA},0)`); g.fillStyle = d; g.fillRect(x, y, .16, base - y);
    for (const k of [x - .22, x + w + .1]) degrade(g, k + r() * .06, base + .1, .05 + r() * .06, base + .5 + r() * .7, TERRA, .16 + r() * .14);
  });
}

// ---------- tiras escuras para as paredes de uma cor só (laterais das casas, igreja): um plano rente à parede, com a mesma textura ----------
let tinta = null;
function nodoa() {
  if (tinta) return tinta;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = sorteio(91); g.scale(64, 64); // 8 x 4 m: em cima só a sombra lisa (tiras altas), embaixo a umidade
  degrade(g, 0, 0, 8, 1.9, SOMBRA, .4); for (let i = 0; i < 40; i++) degrade(g, r() * 8, 0, .04 + r() * .12, .5 + r() * 1.3, TERRA, .1 + r() * .12);
  g.save(); g.beginPath(); g.rect(0, 2, 8, 2); g.clip(); g.translate(0, 2);
  const volta = f => { for (const k of [-8, 0, 8]) { g.save(); g.translate(k, 0); f(); g.restore(); } }; // emenda sem costura
  degrade(g, 0, 2, 8, .9, SOMBRA, .42);
  for (let i = 0; i < 26; i++) { const x = r() * 8, rx = .3 + r() * .8, ry = .3 + r() * 1.1, a = .08 + r() * .16, cor = r() < .3 ? MUSGO : TERRA; volta(() => bolha(g, x, 2, rx, ry, cor, a)); }
  g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return (tinta = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
}
// w x h metros, virada para +z, com o meio na origem; alto: o escuro fica em cima (sob beiral ou cornija) em vez de embaixo
export function tira(w, h, alto = false, salto = 0) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 8 + salto, alto ? .52 + uv.getY(i) * .48 : uv.getY(i) * .48);
  return new THREE.Mesh(geo, nodoa());
}

// ---------- no chão (canvas em metros) ----------
// cada coisa: { x, z, r } redonda (raio dela; vai: até onde escurece) ou { p: contorno fechado, vai }; f: força, 0 a 1
export function assentar(g, coisas) {
  for (const { x, z, r, p, vai = .8, f = .45 } of coisas) {
    if (!p) {
      const d = g.createRadialGradient(x, z, r * .7, x, z, r + vai); d.addColorStop(0, `rgba(${SOMBRA},${f})`); d.addColorStop(.4, `rgba(${SOMBRA},${f * .42})`); d.addColorStop(1, `rgba(${SOMBRA},0)`);
      g.fillStyle = d; g.beginPath(); g.arc(x, z, r + vai, 0, 7); g.fill(); continue;
    }
    // sem desfoque de canvas (o Safari não tem): vários traços, do mais largo ao mais fino
    g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.lineJoin = 'round';
    const n = 7; g.strokeStyle = `rgba(${SOMBRA},${1 - (1 - f) ** (1 / n)})`; for (let k = n; k > 0; k--) { g.lineWidth = 2 * vai * (k / n) ** 1.6; g.stroke(); }
  }
}
// contorno de um retângulo: centro, direção (ux, uz) do lado de comprimento L, fundo D
export const planta = (x, z, ux, uz, L, D) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ux * a * L / 2 - uz * b * D / 2, z + uz * a * L / 2 + ux * b * D / 2]);

// quem se mexe: as sombras de verdade são calculadas uma vez só, ao montar a praça; pessoas e cachorros levam uma mancha suave embaixo
let suave = null;
export function sombraMole(w, d) {
  if (!suave) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d'), g = p.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(20,14,10,.5)'); g.addColorStop(.55, 'rgba(20,14,10,.26)'); g.addColorStop(1, 'rgba(20,14,10,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64);
    suave = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), suave); o.position.y = .025; o.renderOrder = 2; return o; // depois do piso, que é transparente na borda
}
