// As luminárias da praça, pelo Street View (jul. 2025): duas lanternas coloniais de seis lados, largas em cima e finas embaixo, de vidro leitoso, com a
// saia recortada em arco, o chapéu com pináculo e um pingente; o poste, verde quase preto, é mais grosso até uns 90 cm e fica numa base de concreto.
import * as THREE from 'three';
import { soOsVistos } from './vistos.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { brilho } from './noite.js';
import { melhoria, aoMudar } from './melhorias.js';

export const LANTERNA = { lado: .36, y: 3.36, topo: 4 }; // onde ficam as lanternas: a distância do poste, o meio do vidro e o alto do pináculo (metros)
const FERRO = '#2b3733', CONCRETO = '#97948b';
const VIDRO = [[.128, 3.13], [.262, 3.56]], ABA = .295; // o vidro: [raio, altura] embaixo e em cima; a aba do chapéu

const pintar = (g, cor, claro = () => 1) => { // sem uv, com a cor em cada ponta
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new THREE.Color(cor), l = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = claro(p.getY(i)); l.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); return g;
};
const torno = (perfil, lados) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados);
const facetado = g => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
// uma barra fina de a até b
const vara = (a, b, r, lados) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(); return new THREE.CylinderGeometry(r, r, l, lados, 1, true).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(p.x, p.y, p.z); };
const quina = (k, r, y) => [Math.sin(k * Math.PI / 3) * r, y, Math.cos(k * Math.PI / 3) * r];

function ferragem(detalhe) {
  const n = detalhe ? 10 : 6, partes = [
    pintar(new THREE.BoxGeometry(.4, .2, .4).translate(0, .1, 0), CONCRETO),
    pintar(torno(detalhe
      ? [[.15, .19], [.15, .25], [.115, .3], [.1, .36], [.092, .9], [.118, .93], [.118, .98], [.078, 1.03], [.066, 1.1], [.054, 2.6], [.088, 2.64], [.088, 2.7], [.058, 2.74], [.074, 2.82], [.074, 2.9], [.04, 2.95], [.058, 3], [.02, 3.08], [0, 3.15]]
      : [[.14, .19], [.1, .3], [.092, .95], [.066, 1.05], [.054, 2.7], [.07, 2.85], [0, 3.12]], n), FERRO, y => (y > 1.05 && y < 2.6 ? 1 : 1.12)),
  ];
  for (const s of [-1, 1]) {
    const la = g => partes.push(pintar(g.translate(s * LANTERNA.lado, 0, 0), FERRO));
    // o chapéu: a aba, a cúpula, a chaminé com o seu chapeuzinho e o pináculo
    la(facetado(torno([[ABA - .03, 3.555], [ABA, 3.56], [ABA, 3.585], [.2, 3.63], [.125, 3.69], [.1, 3.73], [.1, 3.755], [.165, 3.765], [.13, 3.795], [.04, 3.825], [.03, 3.84]], 6)));
    la(torno([[.026, 3.82], [.042, 3.862], [.02, 3.892], [.018, 3.94], [0, LANTERNA.topo]], detalhe ? 6 : 4));
    la(facetado(torno([[0, 2.99], [.045, 3], [.06, 3.06], [.12, 3.1], [.14, 3.135], [.12, 3.14]], 6))); // o copo de baixo
    if (detalhe) {
      la(torno([[0, 2.72], [.016, 2.75], [.042, 2.8], [.022, 2.85], [.03, 2.88], [.066, 2.92], [.05, 2.97], [.03, 3.01]], 8)); // o pingente
      for (let k = 0; k < 6; k++) la(vara(quina(k, VIDRO[0][0] + .004, VIDRO[0][1]), quina(k, VIDRO[1][0] + .004, VIDRO[1][1]), .0125, 4)); // as quinas de ferro
      const pos = []; // a saia: desce nas quinas e sobe em arco no meio de cada vidro
      for (let k = 0; k < 6; k++) for (let i = 0, N = 6; i < N; i++) {
        const ponto = (t, baixo) => { const a = quina(k, ABA - .006, 3.565), b = quina(k + 1, ABA - .006, 3.565), desce = baixo ? .022 + .07 * Math.abs(2 * t - 1) ** 2.2 : 0; return [(a[0] + (b[0] - a[0]) * t) * (1 - desce * .9), a[1] - desce, (a[2] + (b[2] - a[2]) * t) * (1 - desce * .9)]; };
        const [a, b, c, d] = [ponto(i / N, 1), ponto((i + 1) / N, 1), ponto((i + 1) / N, 0), ponto(i / N, 0)]; pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      const saia = new THREE.BufferGeometry(); saia.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); saia.computeVertexNormals(); la(saia);
    }
    // o braço, que desce do poste e sobe até a lanterna, com a voluta embaixo
    const braco = (pontos, r) => { const c = new THREE.CatmullRomCurve3(pontos.map(([x, y]) => new THREE.Vector3(x * s, y, 0))); partes.push(pintar(new THREE.TubeGeometry(c, detalhe ? 9 : 3, r, detalhe ? 5 : 4), FERRO)); };
    braco([[.05, 2.86], [.14, 2.84], [.24, 2.9], [.36, 2.93]], .021);
    if (detalhe) braco([[.06, 2.68], [.16, 2.71], [.235, 2.79], [.215, 2.85], [.17, 2.83], [.185, 2.79]], .012);
  }
  return mergeGeometries(partes);
}

// o vidro leitoso, encardido nas beiras; à noite a lâmpada aparece como uma mancha mais forte no meio de cada face
function leite() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64;
  g.fillStyle = '#d2d1c9'; g.fillRect(0, 0, 64, 64);
  const m = g.createRadialGradient(32, 36, 3, 32, 36, 38); m.addColorStop(0, '#ffffff'); m.addColorStop(.35, '#faf8f1'); m.addColorStop(1, 'rgba(200,197,184,0)'); g.fillStyle = m; g.fillRect(0, 0, 64, 64);
  const s = g.createLinearGradient(0, 0, 0, 16); s.addColorStop(0, 'rgba(70,66,56,.55)'); s.addColorStop(1, 'rgba(70,66,56,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 16); // a sombra do chapéu
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t;
}

// lista: [x, y, z, giro] de cada poste; instancias: a de praca.js
export function porLuminarias(lista, instancias) {
  const t = leite(), vidro = facetado(torno(VIDRO, 6));
  const ferro = instancias(ferragem(true), new THREE.MeshLambertMaterial({ vertexColors: true }), lista); ferro.name = 'luminárias';
  instancias(mergeGeometries([-1, 1].map(s => vidro.clone().translate(s * LANTERNA.lado, 0, 0))), brilho(new THREE.MeshLambertMaterial({ map: t, emissive: '#ffdca0', emissiveMap: t }), .09, 1.05), lista, false).name = 'vidros das luminárias';
  const jogos = [ferragem(false), ferro.geometry];
  soOsVistos(ferro, jogos[0], 60); aoMudar(() => { ferro.geometry = jogos[melhoria.luminarias.value]; });
}
