// O miolo das quadras: as casas e os quintais atrás da primeira fileira, que só se veem do alto (pedido em 28/12/2026).
// As plantas são as de verdade (data/vista.json), repartidas em casas de tamanho comum; nada entra onde já há construção, rua ou rio.
// De propósito sem detalhe: paredes numa malha só, telhados numa malha por tipo de telha e as árvores dos quintais num desenho.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { telhado } from './casario.js';
import { materialDeTelha } from './telhados.js';
import { retangulo, dentro } from './entorno.js';
import { telhadosDoAlto, arvoresDoAlto, naQuadraDoAlto, chaoDosQuintais } from './quintais.js';

const RAIO = 178, CELA = .5; // até onde vai (metros do coreto); lado do quadradinho do mapa do que já está ocupado
const CORES = ['#f4f0e6', '#f4f0e6', '#ece5d6', '#e9dcc0', '#efe3c4', '#dfe5dc', '#e6d2c2', '#d9d6cd'];
const MISTURA = ['laranja', 'laranja', 'laranja', 'mista', 'mista', 'palha', 'palha', 'velha', 'velha', 'escura'];

// a parede de fundos: reboco claro com uma janela a cada 5 m
function parede() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(80,66,52,.22)'; g.fillRect(0, 56, 64, 8); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, 64, 3);
  g.fillStyle = '#ded8cc'; g.fillRect(22, 17, 20, 22); g.fillStyle = '#4b4e50'; g.fillRect(24, 19, 16, 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// uma árvore vista de cima: quatro moitas juntas, mais escuras embaixo
function copa() {
  const moitas = [[0, .1, 0, .72], [.5, -.12, .18, .52], [-.38, -.05, .42, .55], [-.12, -.15, -.52, .54]].map(([x, y, z, q]) => new THREE.IcosahedronGeometry(q, 1).translate(x, y, z)), g = mergeGeometries(moitas), p = g.attributes.position, cor = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + Math.sin(x * 9.3 + z * 4) * Math.cos(z * 8.1 + y * 6) * .13; p.setXYZ(i, x * f, y * f, z * f); const c = .62 + .42 * Math.min(1, Math.max(0, (y + .6) / 1.2)); cor.push(c, c, c); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); return g;
}

// prontas: malhas já montadas (o lugar delas fica reservado); livre(x, z): fora de rua, rio e das casas que saíram a pedido;
// quintal(x, z): se ali pode haver quintal (2: mesmo longe das casas daqui); perto(x, z): aquém do fundo embaçado. O que fica além vai para `longe` (fundo.js).
// Devolve { casas: [{ x, z, r }], quintais: [{ x, z, r }] }
// Vai aos poucos: cada yield é um ponto onde dá para parar e desenhar um quadro (cidade.js)
export function* miolo({ cena, casas, sup, centro, prontas, livre: livreFora, quintal, perto: pertoFora, longe }) {
  const livre = (x, z) => !naQuadraDoAlto(x, z) && livreFora(x, z), perto = (x, z) => naQuadraDoAlto(x, z) || pertoFora(x, z); // nos quarteirões lidos do alto (quintais.js) entra só o que está lá
  let s = 1931; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const N = Math.ceil((RAIO + 15) * 2 / CELA), x0 = centro.x - RAIO - 15, z0 = centro.z - RAIO - 15, mapa = new Uint8Array(N * N);
  const cela = (x, z) => { const i = Math.floor((x - x0) / CELA), k = Math.floor((z - z0) / CELA); return i < 0 || k < 0 || i >= N || k >= N ? -1 : k * N + i; };
  // o que já está de pé, visto de cima: cada triângulo marca os quadradinhos que cobre
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (const raiz of prontas) { raiz.updateMatrixWorld(true); const pecas = []; raiz.traverse(o => { if (o.isMesh && !o.isInstancedMesh) pecas.push(o); }); for (const o of pecas) {
    const p = o.geometry.attributes.position, t = o.geometry.index, n = t ? t.count : p.count;
    for (let a = 0; a < n; a += 3) {
      if (a % 1500 === 0) yield;
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, t ? t.getX(a + k) : a + k).applyMatrix4(o.matrixWorld);
      const [A, B, C] = v, area = (B.x - A.x) * (C.z - A.z) - (B.z - A.z) * (C.x - A.x); if (Math.abs(area) < .02) continue;
      const i0 = Math.max(0, Math.floor((Math.min(A.x, B.x, C.x) - x0) / CELA)), i1 = Math.min(N - 1, Math.floor((Math.max(A.x, B.x, C.x) - x0) / CELA)), k0 = Math.max(0, Math.floor((Math.min(A.z, B.z, C.z) - z0) / CELA)), k1 = Math.min(N - 1, Math.floor((Math.max(A.z, B.z, C.z) - z0) / CELA));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + .5) * CELA, z = z0 + (k + .5) * CELA, u = ((B.x - x) * (C.z - z) - (B.z - z) * (C.x - x)) / area, w = ((C.x - x) * (A.z - z) - (C.z - z) * (A.x - x)) / area;
        if (u >= 0 && w >= 0 && u + w <= 1) mapa[k * N + i] = 1;
      }
    }
  } }
  const vago = (x, z) => { const c = cela(x, z); return c >= 0 && !mapa[c]; };
  // os pontos de um retângulo, de metro em metro
  const pontos = (r, f) => { const l = [], nu = Math.max(2, Math.round(r.L)), nv = Math.max(2, Math.round(r.D)); for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) { const a = (i / nu - .5) * (r.L + f), b = (k / nv - .5) * (r.D + f); l.push([r.x + r.ux * a - r.uz * b, r.z + r.uz * a + r.ux * b]); } return l; };
  const postas = telhadosDoAlto(), arvores = arvoresDoAlto(), quintais = [];
  const plantas = casas.map(p => ({ p, r: retangulo(p) })).filter(({ r }) => r && Math.hypot(r.x - centro.x, r.z - centro.z) < RAIO + 25);
  plantas.sort((a, b) => Math.hypot(a.r.x - centro.x, a.r.z - centro.z) - Math.hypot(b.r.x - centro.x, b.r.z - centro.z));
  // duas passadas: primeiro as casas de tamanho comum; depois os puxados e as edículas, nos vãos que sobraram
  for (const [largo, fundo, sobra] of [[8.2, 9, .12], [4.6, 5, .4]]) for (const { p, r } of plantas) {
    yield; const segunda = largo < 6;
    // o lado comprido em fatias de uns 8 m e o fundo em corpos de uns 9 m
    const nu = Math.max(1, Math.round(r.L / largo)), nv = Math.max(1, Math.round(r.D / fundo)), cortes = Array.from({ length: nu + 1 }, (_, i) => i === 0 ? 0 : i === nu ? 1 : (i + (sorte() - .5) * .4) / nu);
    for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
      const a = ((cortes[i] + cortes[i + 1]) / 2 - .5) * r.L, b = ((k + .5) / nv - .5) * r.D, vira = sorte(), acerto = [sorte(), sorte(), sorte(), sorte()];
      const base = { x: r.x + r.ux * a - r.uz * b, z: r.z + r.uz * a + r.ux * b, ux: r.ux, uz: r.uz, L: (cortes[i + 1] - cortes[i]) * r.L - .1, D: r.D / nv - (nv > 1 && !segunda ? acerto[0] * .8 : 0) };
      if (Math.hypot(base.x - centro.x, base.z - centro.z) > RAIO) continue;
      if (segunda && vira < .15) continue;
      if (!segunda && nu * nv > 4 && vira < .07) { if (!livre(base.x, base.z)) continue; /* a planta da Matriz também passa por aqui: nasciam duas árvores entre os bancos */ quintais.push({ x: base.x, z: base.z, r: 5 }); arvores.push([base.x, base.z, 1.7 + acerto[1] * 1.6, acerto[2]]); continue; } // um quintal no meio das casas
      // não cabendo inteira, tenta menor
      for (const f of [1, .8, .62]) {
        const c = { ...base, L: base.L * f, D: base.D * f }; if (Math.min(c.L, c.D) < 3) break;
        const l = pontos(c, 0); if (l.filter(([x, z]) => !dentro(p, x, z)).length > l.length * sobra || l.some(([x, z]) => !vago(x, z) || !livre(x, z))) continue;
        for (const [x, z] of pontos(c, .2)) { const q = cela(x, z); if (q >= 0) for (const j of [q, q + 1, q + N, q + N + 1]) mapa[j] = 1; }
        postas.push({ ...c, r: Math.hypot(c.L, c.D) / 2, alto: segunda ? 2.7 + acerto[2] * .6 : acerto[1] < .14 ? 5.9 : 3.3 + acerto[2] * .9, telha: MISTURA[Math.floor(acerto[3] * MISTURA.length)], cor: CORES[Math.floor(vira * 997) % CORES.length] }); break;
      }
    }
  }
  // o resto da quadra é quintal: árvores soltas
  for (let x = centro.x - RAIO; x < centro.x + RAIO; x += 5.2) for (let z = centro.z - RAIO; z < centro.z + RAIO; z += 5.2) {
    yield;
    const px = x + sorte() * 5, pz = z + sorte() * 5, q = 1.4 + sorte() * 1.9, k = sorte(), vai = sorte(), d = Math.hypot(px - centro.x, pz - centro.z);
    if (d > RAIO || !quintal(px, pz) || (d > 80 && quintal(px, pz) !== 2 && !postas.some(c => Math.hypot(c.x - px, c.z - pz) < 24))) continue;
    let cabe = true; for (let a = 0; a < 6.28 && cabe; a += .785) cabe = [q * .55, q].every(e => { const X = px + Math.cos(a) * e, Z = pz + Math.sin(a) * e; return vago(X, Z) && livre(X, Z); });
    if (!cabe) continue; quintais.push({ x: px, z: pz, r: 4.5 + k * 3 }); if (vai < .72) arvores.push([px, pz, q, k]);
  }
  const reboco = new THREE.MeshLambertMaterial({ map: parede(), vertexColors: true, side: THREE.DoubleSide }), cor = new THREE.Color();
  for (const fora of [false, true]) {
    const lista = postas.filter(c => perto(c.x, c.z) !== fora), malhas = [], pos = [], uv = [], col = [], tetos = {};
    for (const c of lista) {
      yield;
      const cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c.x + c.ux * a * c.L / 2 - c.uz * b * c.D / 2, c.z + c.uz * a * c.L / 2 + c.ux * b * c.D / 2]), chao = cantos.map(q => sup(...q)), pe = Math.min(...chao) - .3, cume = Math.max(...chao) + c.alto; cor.set(c.cor);
      cantos.forEach(([ax, az], i) => { const [bx, bz] = cantos[(i + 1) % 4], n = Math.max(1, Math.round((i % 2 ? c.D : c.L) / 5)); for (const [x, y, z, u, w] of [[ax, pe, az, 0, 0], [bx, cume, bz, n, 1], [bx, pe, bz, n, 0], [ax, pe, az, 0, 0], [ax, cume, az, 0, 1], [bx, cume, bz, n, 1]]) { pos.push(x, y, z); uv.push(u, w); col.push(cor.r, cor.g, cor.b); } });
      if (c.telha[0] === '#') { // laje ou cobertura lisa: um tampo por dentro da mureta
        cor.set(c.telha); for (const i of [0, 3, 2, 0, 2, 1]) { pos.push(cantos[i][0], cume - .12, cantos[i][1]); uv.push(.06, .45); col.push(cor.r, cor.g, cor.b); } continue;
      }
      const deita = c.L >= c.D, t = telhado((deita ? c.L : c.D) + .6, (deita ? c.D : c.L) + .6, Math.min(c.L, c.D) * .27); // a cumeeira vai no lado comprido
      t.rotateY(Math.atan2(-c.uz, c.ux) + (deita ? 0 : Math.PI / 2)); t.translate(c.x, cume - .02, c.z); (tetos[c.telha] ||= []).push(t);
    }
    if (pos.length) { const g = new THREE.BufferGeometry(); for (const [nome, l, n] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, n)); g.computeVertexNormals(); malhas.push(new THREE.Mesh(g, reboco)); }
    for (const [tipo, l] of Object.entries(tetos)) { yield; malhas.push(new THREE.Mesh(mergeGeometries(l), materialDeTelha(tipo))); }
    // as copas: a mesma bola amassada, cada uma de um verde
    const pes = arvores.filter(([x, z]) => perto(x, z) !== fora), bola = copa();
    const copas = new THREE.InstancedMesh(bola, new THREE.MeshLambertMaterial({ vertexColors: true }), pes.length), o = new THREE.Object3D(), VERDES = ['#54703a', '#486433', '#5f7b41', '#6c8150', '#3f5a2f'];
    pes.forEach(([x, z, q, k], i) => { o.position.set(x, sup(x, z) + q * .8, z); o.rotation.set(0, k * 40, 0); o.scale.set(q, q * (.85 + k * .3), q); o.updateMatrix(); copas.setMatrixAt(i, o.matrix); copas.setColorAt(i, cor.set(VERDES[Math.floor(k * 997) % 5])); });
    if (pes.length) malhas.push(copas);
    for (const m of malhas) { m.name = 'miolo'; m.receiveShadow = !fora; m.castShadow = !fora; cena.add(m); if (fora) longe.push(m); }
  }
  { const chao = chaoDosQuintais(sup); chao.name = 'miolo'; chao.receiveShadow = true; cena.add(chao); }
  return { casas: postas, quintais };
}
