// A pista de brinquedo pelas ruas: os loopings, que se fazem nos dois sentidos, e o lugar das rampas, uma de cada lado da rua, para quem vai e para quem vem.
// Quem entra pelas setas é puxado para o meio da faixa e ganha velocidade: ninguém fica no meio do caminho. Só aparecem para quem está dirigindo (brinquedos.js).
import * as THREE from 'three';
import { emBarao, naGioia, CRUZA } from './barao.js';
import { em as naLadeira, noCarvalho } from './ladeira-relevo.js';
import { doQuadro } from './sinais.js';

const R = 1.9, LARGO = 1.05, PASSA = .68, SETAS = 2.6, MINIMO = 10.2, BEIRA = .13, G = 8; // raio; largura da faixa; do meio à entrada (e à saída, do outro lado); metros de setas antes e depois; velocidade de entrada; altura da beirada
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// num ponto da rua, com o rumo tirado de um ponto mais adiante. lado: metros para a direita de quem vai; dono: 0 praça, 1 Rosário, 2 centro
const lugar = (f, s, dono, lado) => { const [x, z] = f(s), [a, b] = f(s + 1); return { x, z, giro: Math.atan2(a - x, b - z), dono, lado }; };
const naBarao = s => emBarao(s, 0), naDomingues = t => emBarao(CRUZA, t), gioia = s => naGioia(s, 0), ladeira = s => naLadeira(s, 0), carvalho = s => noCarvalho(s, 0), daPraca = a => doQuadro(a, 56.6);
export const LOOPINGS = [lugar(naBarao, 44, 2, 2.05), lugar(naDomingues, 46, 2, 1.85), lugar(gioia, 56, 2, 1.95), lugar(daPraca, 17, 0, 0)];
export const RAMPAS_DE_RUA = [[naBarao, 22, 2, 1.75], [naBarao, 67, 2, 1.75], [naDomingues, 19, 2, 1.65], [naDomingues, 82, 2, 1.65], [gioia, 80, 2, 1.7], [gioia, 34, 2, 1.7], [ladeira, 28, 1, 1.4], [ladeira, 66, 1, 1.4], [carvalho, 30, 1, 1.6], [carvalho, 72, 1, 1.6]]
  .flatMap(([f, s, dono, l]) => [[-2.2, 0], [2.2, Math.PI]].map(([d, meia]) => { const q = lugar(f, s + d, dono, 0), giro = q.giro + meia; return { x: q.x - Math.cos(giro) * l, z: q.z + Math.sin(giro) * l, giro, dono, comp: 2.1, largo: dono === 1 ? 1.15 : 1.3, alto: .55, curva: 1.25 }; }));

function faixa() { // a fita do looping: laranja, com as beiradas azuis, numa malha só para todos
  const pos = [], cor = [], idx = [], N = 72, P = [[-.5, BEIRA], [-.5, 0], [.5, 0], [.5, BEIRA], [.44, BEIRA], [.44, .02], [-.44, .02], [-.44, BEIRA]], laranja = new THREE.Color('#ff7a1a'), claro = new THREE.Color('#ffb03a'), azul = new THREE.Color('#1c63c9');
  for (let i = 0; i < N; i++) for (let k = 0; k < P.length; k++) {
    const a = P[k], b = P[(k + 1) % P.length], n = pos.length / 3; for (const [t, [l, h]] of [[i / N, a], [i / N, b], [(i + 1) / N, b], [(i + 1) / N, a]]) { const g = t * Math.PI * 2, r = R - h + .02; pos.push(PASSA * (2 * t - 1) + l * LARGO, R + .02 - r * Math.cos(g), r * Math.sin(g)); const c = k === 5 ? (i % 6 < 3 ? laranja : claro) : k === 1 ? laranja : azul; cor.push(c.r, c.g, c.b); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function pintura() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#1c63c9'; g.fillRect(0, 0, 5, 128); g.fillRect(59, 0, 5, 128); g.strokeStyle = '#fff3c4'; g.lineWidth = 9; for (const y of [18, 60, 102]) { g.beginPath(); g.moveTo(14, y + 18); g.lineTo(32, y); g.lineTo(50, y + 18); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// no quadro de cada looping: f, metros para a frente; l, para a esquerda de quem vai. Quem vai entra pela direita (l = -PASSA) e sai pela esquerda; quem vem, ao contrário
export function loopings({ altura, pronta }) {
  let cena = null, geo = null, tinta = null, seta = null, ligados = false;
  const lista = LOOPINGS.map(q => { const s = Math.sin(q.giro), c = Math.cos(q.giro); return { ...q, s, c, x: q.x - c * q.lado, z: q.z + s * q.lado, g: null }; });
  const em = (q, f, l) => [q.x + q.s * f + q.c * l, q.z + q.c * f - q.s * l], daqui = (q, x, z) => { const dx = x - q.x, dz = z - q.z; return [dx * q.s + dz * q.c, dx * q.c - dz * q.s]; };
  function desenhar(q) {
    geo ||= faixa(); tinta ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#30160a' }); seta ||= new THREE.MeshLambertMaterial({ map: pintura(), side: THREE.DoubleSide, emissive: '#30160a', polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    q.y = altura(q.x, q.z); const g = new THREE.Group(), arco = new THREE.Mesh(geo, tinta); arco.castShadow = arco.receiveShadow = true; arco.position.set(q.x, q.y + .02, q.z); arco.rotation.y = q.giro; g.add(arco);
    const pos = [], uv = [], idx = []; for (const [l, lado] of [[-PASSA, -1], [PASSA, 1]]) for (const parte of [-1, 1]) { const n = pos.length / 3; for (let i = 0; i <= 6; i++) for (const e of [-.5, .5]) { const f = parte * i / 6 * SETAS, [x, z] = em(q, f, l + e * LARGO); pos.push(x, altura(x, z) + .04, z); uv.push(e + .5, (lado < 0 ? f : -f) / SETAS); if (i && e > 0) { const k = n + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } }
    const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gs.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gs.setIndex(idx); gs.computeVertexNormals(); const { normal } = gs.attributes; for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0); seta.map.wrapT = THREE.RepeatWrapping; g.add(new THREE.Mesh(gs, seta)); cena.add(g); q.g = g;
  }
  return {
    lista, montar(c) { cena = c; },
    mostrar(sim) { ligados = sim; for (const q of lista) { const ve = sim && pronta(q.dono); if (ve && !q.g) desenhar(q); if (q.g) q.g.visible = ve; } },
    // chegando pelas setas, endireita o carro: quanto falta para o lado e para o rumo. null: não está chegando
    puxar(x, z, rumo) { if (!ligados) return null; for (const q of lista) { if (!q.g?.visible || Math.abs(x - q.x) > 5 || Math.abs(z - q.z) > 5) continue; const [f, l] = daqui(q, x, z), vai = Math.cos(rumo - q.giro) > 0 ? 1 : -1, falta = volta(q.giro + (vai < 0 ? Math.PI : 0) - rumo), e = -PASSA * vai - l; if (f * vai < 0 && f * vai > -SETAS - .6 && Math.abs(e) < .75 && Math.abs(falta) < .6) return { x: q.c * e, z: -q.s * e, falta }; } return null; },
    entrar(x0, z0, x, z, rumo, vel) { if (!ligados || vel < 1.5) return null; for (const q of lista) { if (!q.g?.visible || Math.abs(x - q.x) > 4 || Math.abs(z - q.z) > 4) continue; const [f0] = daqui(q, x0, z0), [f, l] = daqui(q, x, z), vai = Math.cos(rumo - q.giro) > 0 ? 1 : -1; if (f0 * vai < 0 && f * vai >= 0 && Math.abs(l + PASSA * vai) < .5 && Math.abs(Math.cos(rumo - q.giro)) > .8) return { q, vai, a: 0, v0: Math.max(vel, MINIMO), l0: l }; } return null; },
    // um pedaço da volta: põe o carro na fita e devolve a velocidade; k.a passa de 0 a 2 pi
    andar(k, dt, pos) { const { q, vai } = k, v = Math.max(5.4, Math.sqrt(Math.max(0, k.v0 ** 2 - 2 * G * R * (1 - Math.cos(k.a))))); k.a = Math.min(Math.PI * 2, k.a + v * dt / R); const t = k.a / (Math.PI * 2), entra = -PASSA * vai, l = entra + (k.l0 - entra) * lim(1 - t * 6, 0, 1) - 2 * entra * t, [x, z] = em(q, Math.sin(k.a) * R * vai, l); pos.set(x, q.y + .06 + R * (1 - Math.cos(k.a)), z); k.rumo = q.giro + (vai < 0 ? Math.PI : 0); return v; },
  };
}
