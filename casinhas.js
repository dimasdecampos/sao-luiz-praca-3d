// O bairro no morro atrás da Matriz (fotos do usuário, 24/12/2026): casas pequenas e coloridas, de telha, subindo a encosta. De propósito sem detalhe: só se vê de longe.
// As posições vêm das plantas de verdade (data/vista.json); onde a foto mostra o morro cheio e a planta não tem casa, entram outras no espaço que sobra.
// Dois desenhos (paredes e telhados) para as de perto; as de longe só são desenhadas para a foto do fundo e para o drone.
import * as THREE from 'three';

const CORES = ['#e9e2d3', '#e6c9a0', '#d99a72', '#d8b25c', '#cf8f86', '#b9c7a4', '#8fb7b3', '#efe9dd', '#c77f58', '#dcc7b4', '#a9bccb', '#e3d08f'], TELHAS = ['#a85f42', '#b8704d', '#96553c', '#c08560', '#8d5a45'];

// a parede: reboco claro (a cor é de cada casa), duas janelas e uma porta
function parede() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = 'rgba(70,55,45,.25)'; g.fillRect(0, 54, 128, 10); g.fillRect(0, 0, 128, 4);
  g.fillStyle = '#4d4a4a'; g.fillRect(16, 20, 20, 17); g.fillRect(92, 20, 20, 17); g.fillStyle = '#6d4c3a'; g.fillRect(56, 20, 17, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// raio: além dele as casas vão para a lista `longe` (fundo.js)
// livre(x, z, r): se ali cabe uma casa de raio r. Devolve os lugares das casas [{ x, z }]
export function* casinhas({ cena, casas, lotes, sup, centro, plano, livre, raio, longe }) {
  let s = 77; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const postas = [], grade = new Map(), chave = (x, z) => Math.floor(x / 12) * 1000 + Math.floor(z / 12);
  const vizinha = (x, z, r) => { for (const a of [-12, 0, 12]) for (const b of [-12, 0, 12]) for (const c of grade.get(chave(x + a, z + b)) || []) if (Math.hypot(c.x - x, c.z - z) < (c.r + r) * .86) return true; return false; };
  const onde = (x, z) => { const dx = x - centro.x, dz = z - centro.z; return [Math.hypot(dx, dz), Math.atan2(dz, dx) * 180 / Math.PI]; };
  const por = c => {
    c.r = Math.hypot(c.L, c.D) / 2; if (vizinha(c.x, c.z, c.r) || !livre(c.x, c.z, c.r)) return;
    const k = chave(c.x, c.z); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(c); postas.push(c);
  };
  // as da planta: atrás da Matriz e, à direita, só as do pé do morro
  for (const p of casas) {
    yield; const [d, g] = onde(p[0], p[1]); if (d < 60 || d > 340 || g < -52 || g > 76) continue;
    for (const l of lotes(p, sorte)) { const [d2, g2] = onde(l.x, l.z); if (d2 < 335 && (g2 < 15 || (g2 > 24 && sup(l.x, l.z) < plano + 11))) por({ x: l.x, z: l.z, giro: Math.atan2(-l.uz, l.ux), L: Math.min(l.L, 11), D: Math.min(l.D, 9) }); }
  }
  // as que completam o morro da esquerda, de frente para a praça
  for (let x = 40; x < 345; x += 10) for (let z = -270; z < 110; z += 10) {
    yield;
    const px = x + (sorte() - .5) * 5, pz = z + (sorte() - .5) * 5, [d, g] = onde(px, pz), vai = sorte();
    if (d < 105 || d > 325 || g < -46 || g > 13 || vai > .8) continue;
    por({ x: px, z: pz, giro: Math.PI / 2 - g * Math.PI / 180 + (sorte() - .5) * .5, L: 6.5 + sorte() * 3.5, D: 5.5 + sorte() * 2 });
  }
  const caixa = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); caixa.setIndex([...caixa.index.array].filter((_, i) => i < 12 || i >= 24)); // sem tampa nem fundo
  const agua = new THREE.BufferGeometry(), P = [[-.56, 0, .58], [.56, 0, .58], [.56, 0, -.58], [-.56, 0, -.58], [-.28, 1, 0], [.28, 1, 0]];
  agua.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 1, 2, 5, 3, 0, 4].flatMap(i => P[i]), 3)); agua.computeVertexNormals();
  const reboco = new THREE.MeshLambertMaterial({ map: parede() }), telha = new THREE.MeshLambertMaterial(), o = new THREE.Object3D(), cor = new THREE.Color(), ate = c => onde(c.x, c.z)[0];
  for (const fora of [false, true]) {
  const lista = postas.filter(c => ate(c) > raio === fora), paredes = new THREE.InstancedMesh(caixa, reboco, lista.length), telhados = new THREE.InstancedMesh(agua, telha, lista.length);
  lista.forEach((c, i) => {
    const cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => sup(c.x + Math.cos(c.giro) * a * c.L / 2 + Math.sin(c.giro) * b * c.D / 2, c.z - Math.sin(c.giro) * a * c.L / 2 + Math.cos(c.giro) * b * c.D / 2)), pe = Math.min(...cantos) - .3, alto = Math.max(...cantos) + (sorte() < .3 ? 5 : 2.8);
    o.rotation.y = c.giro; o.position.set(c.x, pe, c.z); o.scale.set(c.L, alto - pe, c.D); o.updateMatrix(); paredes.setMatrixAt(i, o.matrix); paredes.setColorAt(i, cor.set(CORES[Math.floor(sorte() * CORES.length)]));
    o.position.y = alto; o.scale.set(c.L, 1.5 + c.D * .08, c.D); o.updateMatrix(); telhados.setMatrixAt(i, o.matrix); telhados.setColorAt(i, cor.set(TELHAS[Math.floor(sorte() * TELHAS.length)]));
  });
  paredes.name = telhados.name = 'bairro'; cena.add(paredes, telhados); if (fora) longe.push(paredes, telhados);
  }
  return postas;
}
