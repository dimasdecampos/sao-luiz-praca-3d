// O jeito dos brinquedos da praça: lata esmaltada, faixa creme com filetes amarelos, flores de ipê, latão, molas e chave de corda.
// O helicóptero, o aviãozinho e o carrinho usam as mesmas tintas; cada um tem só a sua cor. O resto da cidade segue realista.
import * as THREE from 'three';

export const CORES = { heli: '#c4142f', aviao: '#1c68ad', carro: '#e2601a', jipe: '#2c7a45', fusca: '#5aa9d6', ipe: '#f7c21a', creme: '#fff1cf', agua: '#12a5a0' };
export const tela = (w, h, pinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const peca = (pai, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); pai.add(o); return o; };

// o que o metal reflete: céu, uma linha de casario e o chão, bem borrados
let ceu = null;
function reflexo() {
  if (ceu) return ceu; ceu = tela(256, 128, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, '#5f9fe0'], [.3, '#cfe6fa'], [.46, '#ffffff'], [.5, '#8a6a52'], [.56, '#5d4a40'], [1, '#2c2624']]) d.addColorStop(k, c); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (const x of [30, 118, 200]) { g.beginPath(); g.ellipse(x, 30, 26, 7, 0, 0, 7); g.fill(); }
  });
  ceu.mapping = THREE.EquirectangularReflectionMapping; return ceu;
}
export const esmalte = (cor, reflete = .1, mais) => new THREE.MeshPhongMaterial({ color: cor, specular: '#777777', shininess: 80, envMap: reflexo(), reflectivity: reflete, combine: THREE.MixOperation, ...mais });
let tintas_ = null; // uma de cada para os três: menos trabalho para o aparelho
export const tintas = () => (tintas_ ||= { IPE: esmalte(CORES.ipe), CREME: esmalte(CORES.creme, .06), LATAO: esmalte('#c9973a', .42), CROMO: esmalte('#e4e8ee', .6), AGUA: esmalte(CORES.agua, .12), PRETO: new THREE.MeshPhongMaterial({ color: '#1d1d20', specular: '#555555', shininess: 25 }), COURO: new THREE.MeshLambertMaterial({ color: '#b98652' }), PNEU: new THREE.MeshLambertMaterial({ color: '#232326' }), VIDRO: new THREE.MeshPhongMaterial({ color: '#fffbe6', emissive: '#7d7348', shininess: 100 }) });

export const flor = (g, x, y, r, giro = 0) => { g.save(); g.translate(x, y); g.rotate(giro); g.fillStyle = '#ffd22e'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -r * .62, r * .26, r * .42, 0, 0, 7); g.fill(); } g.fillStyle = '#e8641b'; g.beginPath(); g.arc(0, 0, r * .24, 0, 7); g.fill(); g.restore(); };
// a pintura vista de lado, da traseira (esquerda) à frente: a cor, a faixa creme embaixo e o ramo de flores
export const pintura = (cor, flores, faixa = .55) => tela(512, 384, (g, w, h) => {
  g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = CORES.creme; g.fillRect(0, h * faixa, w, h * .17); g.fillStyle = CORES.ipe; for (const y of [faixa - .015, faixa + .165]) g.fillRect(0, h * y, w, h * .022);
  for (const [x, y, r] of flores) { g.save(); g.translate(x * w, y * h); g.scale(flores.estica || 1, 1); flor(g, 0, 0, r); g.restore(); }
});
export const deLado = (geo, z0, z1, y0, y1) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) - z0) / (z1 - z0), (p.getY(i) - y0) / (y1 - y0)); return geo; };

// a chave de corda, com o eixo para +x
export function chave() {
  const { LATAO } = tintas(), g = new THREE.Group(), aba = new THREE.Shape(), furo = new THREE.Path(); aba.absarc(0, .12, .1, -Math.PI * .28, Math.PI * 1.28); aba.lineTo(-.04, 0); aba.lineTo(.04, 0); furo.absarc(0, .13, .042, 0, Math.PI * 2, true); aba.holes.push(furo);
  for (const a of [0, Math.PI]) peca(g, new THREE.ExtrudeGeometry(aba, { depth: .022, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 10 }).rotateZ(a).rotateY(Math.PI / 2), LATAO, .1);
  peca(g, new THREE.CylinderGeometry(.026, .026, .12, 10).rotateZ(Math.PI / 2), LATAO, .06); return g;
}
// uma pá ou asa de lata, deitada, crescendo para +x: creme com a ponta colorida. l0, l1: meia largura na raiz e na ponta; c: comprimento
export function pa(pai, l0, l1, c, grossa, creme, ponta, de = .05, corte = .68) {
  const chapa = (pts, m) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 2 ? s.lineTo(...q) : s.quadraticCurveTo(...q); return peca(pai, new THREE.ExtrudeGeometry(s, { depth: grossa, bevelSize: grossa * .6, bevelThickness: grossa * .5, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -grossa / 2).rotateX(Math.PI / 2), m); }, k = c * corte;
  chapa([[de, -l0], [k, -l1 * .85], [k, l1 * .85], [de, l0]], creme); chapa([[k, -l1 * .85], [c * .87, -l1], [c, -l1 * .87, c, 0], [c, l1 * .87, c * .87, l1], [k, l1 * .85]], ponta);
}
