// Os telhados dos casarões, um por um, como se veem do alto no vídeo do Nosy Drone (praça em obra, início de 2020; quadros guardados fora do
// site, em referencias/drone-2020): quase todos de duas águas, com a cumeeira ao longo da rua e emendada na do vizinho; as quatro águas ficam
// nas esquinas. As telhas vão do palha quase branco (Prefeitura) ao laranja novo (Bazar Salles) e ao barro velho (Smidi).
import * as THREE from 'three';
import { sorteio } from './tempo.js';

const QUEDA = .56; // quanto o telhado sobe a cada metro para dentro (uns 29 graus)
// fundo: o vão escuro entre as telhas; cores: de que tons são, com o peso de cada um; capa: a fiada da cumeeira
const TIPOS = {
  clara: { fundo: '#7d6241', cores: [['#d3b98d', 5], ['#dcc59c', 4], ['#c6a878', 3], ['#b98f63', 1]], capa: '#c9ae84' },
  palha: { fundo: '#6b4d31', cores: [['#c8a273', 5], ['#d2b185', 3], ['#b58a5c', 3], ['#a06f48', 1.5]], capa: '#b8936a' },
  mista: { fundo: '#553c29', cores: [['#cfae80', 4], ['#a97b52', 3], ['#80583c', 3], ['#5f4433', 1.5]], capa: '#a88560' },
  laranja: { fundo: '#7d3318', cores: [['#cf6a38', 6], ['#da7a46', 3], ['#c05c2e', 3], ['#a94f2a', 1]], capa: '#c4612f' },
  velha: { fundo: '#40291d', cores: [['#a5613f', 4], ['#bb7a50', 3], ['#84492f', 3], ['#cda07a', 1.4], ['#5d4234', 1.6]], capa: '#8f6a50' },
  escura: { fundo: '#38211b', cores: [['#7e4a38', 5], ['#8c5743', 3], ['#6b3d30', 3], ['#97694f', 1]], capa: '#7a4c3b' },
};
export const corDaCapa = tipo => TIPOS[tipo].capa;

const prontos = {};
// telhas de canal: 4 x 4 m que se repetem, 16 fiadas para o lado e 11 na descida, cada telha de um tom
export function materialDeTelha(tipo) {
  if (prontos[tipo]) return prontos[tipo];
  const PX = 512, { fundo, cores } = TIPOS[tipo], c = document.createElement('canvas'); c.width = c.height = PX;
  const g = c.getContext('2d'), r = sorteio(5 + Object.keys(TIPOS).indexOf(tipo)), soma = cores.reduce((s, [, p]) => s + p, 0), lx = PX / 16, ly = PX / 11;
  const ret = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  ret(0, 0, PX, PX, fundo);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 11; j++) {
    let k = r() * soma, n = 0; while (n < cores.length - 1 && (k -= cores[n][1]) > 0) n++;
    const x = i * lx, y = j * ly, L = lx * .84;
    ret(x, y, L, ly, cores[n][0]);
    ret(x, y, L * .16, ly, 'rgba(0,0,0,.24)'); ret(x + L * .3, y, L * .3, ly, 'rgba(255,240,215,.16)'); ret(x + L * .8, y, L * .2, ly, 'rgba(0,0,0,.26)'); // a telha é curva
    ret(x, y + ly * .9, L, ly * .1, 'rgba(25,12,5,.42)'); ret(x, y + ly * .8, L, ly * .1, 'rgba(255,240,215,.14)'); // a ponta, com a sombra na de baixo
  }
  for (let i = 0; i < 12; i++) { // manchas de tempo, que atravessam a beira da textura
    const x = r() * PX, y = r() * PX, q = 30 + r() * 70;
    for (const a of [-PX, 0, PX]) for (const b of [-PX, 0, PX]) { const d = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, q); d.addColorStop(0, 'rgba(50,42,30,.2)'); d.addColorStop(1, 'rgba(50,42,30,0)'); ret(x + a - q, y + b - q, q * 2, q * 2, d); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (prontos[tipo] = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
}

const malhar = (pos, uv) => {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals(); return geo;
};
// Um telhado com a cumeeira ao longo de x. esq/dir: a ponta desce em água (tacaniça); sem isso ela acaba em oitão, na parede.
// esticado: o quanto o grupo da casa já é esticado na altura. Devolve as geometrias: aguas (telha), oitoes (parede) e capas (fiadas de arremate)
export function aguas({ L, D, esq = false, dir = false, beira = .5, esticado = 1, queda = QUEDA, salto = 0 }) {
  const a = L / 2, b = D / 2 + beira, h = b * queda / esticado, recuo = Math.min(b, esq && dir ? a - .05 : a * 1.6);
  const p0 = -a + (esq ? recuo : 0), p1 = a - (dir ? recuo : 0), P = [p0, h, 0], Q = [p1, h, 0];
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], E = [-a, 0, b], pos = [], uv = [], oitoes = [], capas = [];
  const face = (pts, eixo, corre) => { const desce = Math.hypot(corre, h * esticado); for (const p of pts) { pos.push(...p); uv.push(p[eixo] / 4 + salto, p[1] / h * desce / 4 + salto * 3); } };
  face([E, C, Q, E, Q, P], 0, b); face([B, A, P, B, P, Q], 0, b);
  if (dir) face([C, B, Q], 2, recuo); if (esq) face([A, E, P], 2, recuo);
  const capa = (de, ate, grossa = .15) => {
    const u = new THREE.Vector3(...de), v = new THREE.Vector3(...ate), w = v.clone().sub(u), geo = new THREE.CylinderGeometry(grossa, grossa, w.length(), 6, 1, true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.normalize())); geo.translate((u.x + v.x) / 2, (u.y + v.y) / 2 + .02, (u.z + v.z) / 2); capas.push(geo);
  };
  if (p1 - p0 > .1) capa(P, Q);
  for (const [tem, x, ponta, frente, tras] of [[esq, -a, P, E, A], [dir, a, Q, C, B]]) {
    if (tem) { capa(frente, ponta, .12); capa(tras, ponta, .12); continue; }
    const s = Math.sign(x), xi = x - s * .07, m = [xi, h - .06, 0], f = [xi, 0, b - .1], t = [xi, 0, -b + .1]; // virado para fora
    oitoes.push(malhar(s > 0 ? [...f, ...t, ...m] : [...t, ...f, ...m], [0, 0, 1, 0, .5, 1]));
    capa([x - s * .1, 0, b], [x - s * .1, h, 0], .11); capa([x - s * .1, 0, -b], [x - s * .1, h, 0], .11);
  }
  return { aguas: malhar(pos, uv), oitoes, capas, h };
}
