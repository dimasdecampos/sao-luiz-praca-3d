// Junta malhas paradas para o jogo fazer poucos desenhos por quadro, sem mudar a aparência: as de uma cor só viram uma malha com a cor
// em cada vértice; as com textura são juntadas por material.
import * as THREE from 'three';

const deCor = new Map(); // materiais com a cor nos vértices, um por jeito de desenhar
const lisa = m => m.isMeshLambertMaterial && !m.map && !m.transparent && !m.vertexColors && !m.polygonOffset && m.emissive.getHex() === 0;
const corPorVertice = m => {
  const chave = `${m.side} ${m.flatShading}`;
  if (!deCor.has(chave)) deCor.set(chave, new THREE.MeshLambertMaterial({ vertexColors: true, side: m.side, flatShading: m.flatShading }));
  return deCor.get(chave);
};

// As pinturas pequenas (placas, portas, janelas) de materiais iguais vão lado a lado numa folha só, e tudo o que as usa vira um desenho.
// Ficam de fora as que se repetem na parede, as que acendem à noite e as de material com conta própria
const GRANDE = 360, BEIRA = 8;
const pequena = (m, l) => { const t = m.map, i = t?.image; return !!i && l.uv && typeof HTMLCanvasElement !== 'undefined' && i instanceof HTMLCanvasElement && i.width <= GRANDE && i.height <= GRANDE && m.isMeshLambertMaterial && !Object.hasOwn(m, 'onBeforeCompile') && !m.emissive.getHex() && !m.emissiveMap && !m.alphaMap && !m.vertexColors && t.flipY && t.wrapS === THREE.ClampToEdgeWrapping && t.wrapT === THREE.ClampToEdgeWrapping && t.repeat.x === 1 && t.repeat.y === 1 && !t.offset.x && !t.offset.y && !t.rotation && l.uv.every(v => v > -.001 && v < 1.001); };
function numaFolha(lotes) {
  const jeitos = new Map();
  for (const [m, l] of lotes) { if (!pequena(m, l)) continue; const t = m.map, k = [m.color.getHex(), m.side, m.transparent, m.opacity, m.alphaTest, m.flatShading, m.depthWrite, m.polygonOffset && m.polygonOffsetFactor, m.toneMapped, t.colorSpace, t.anisotropy, t.minFilter, t.magFilter, l.faz, l.recebe, l.ordem].join(); if (!jeitos.has(k)) jeitos.set(k, []); jeitos.get(k).push([m, l]); }
  for (const lista of jeitos.values()) {
    if (lista.length < 2) continue;
    lista.sort((a, b) => b[0].map.image.height - a[0].map.image.height); let x = 0, y = 0, linha = 0, larga = 0;
    const lugar = lista.map(([m]) => { const c = m.map.image, w = c.width + BEIRA * 2, h = c.height + BEIRA * 2; if (x && x + w > 1024) { x = 0; y += linha; linha = 0; } const q = { c, x: x + BEIRA, y: y + BEIRA }; x += w; linha = Math.max(linha, h); larga = Math.max(larga, x); return q; });
    const folha = document.createElement('canvas'), alta = y + linha; folha.width = larga; folha.height = alta; const g = folha.getContext('2d');
    for (const { c, x, y } of lugar) { // a beirada de cada pintura repetida em volta: de longe uma não vaza na outra
      const { width: w, height: h } = c; g.drawImage(c, x, y);
      for (const [sx, sy, sw, sh, dx, dy, dw, dh] of [[0, 0, 1, h, x - BEIRA, y, BEIRA, h], [w - 1, 0, 1, h, x + w, y, BEIRA, h], [0, 0, w, 1, x, y - BEIRA, w, BEIRA], [0, h - 1, w, 1, x, y + h, w, BEIRA], [0, 0, 1, 1, x - BEIRA, y - BEIRA, BEIRA, BEIRA], [w - 1, 0, 1, 1, x + w, y - BEIRA, BEIRA, BEIRA], [0, h - 1, 1, 1, x - BEIRA, y + h, BEIRA, BEIRA], [w - 1, h - 1, 1, 1, x + w, y + h, BEIRA, BEIRA]]) g.drawImage(c, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    const [modelo, junto] = lista[0], mapa = modelo.map.clone(), material = modelo.clone(); mapa.source = new THREE.Source(folha); mapa.needsUpdate = true; material.map = mapa;
    const todos = { ...junto, pos: [], nor: [], uv: [], idx: [] };
    lista.forEach(([m, l], n) => {
      const { c, x, y } = lugar[n], base = todos.pos.length / 3; for (const v of l.pos) todos.pos.push(v); for (const v of l.nor) todos.nor.push(v); for (const v of l.idx) todos.idx.push(v + base);
      for (let i = 0; i < l.uv.length; i += 2) todos.uv.push((x + Math.min(1, Math.max(0, l.uv[i])) * c.width) / larga, 1 - (y + (1 - Math.min(1, Math.max(0, l.uv[i + 1]))) * c.height) / alta);
      lotes.delete(m);
    });
    lotes.set(material, todos);
  }
}

// raiz: grupo cujas malhas não se mexem umas em relação às outras (o próprio grupo pode se mexer); soFilhas: só as que estão direto nele.
// Troca as malhas por outras já juntadas, no mesmo lugar. Ficam como estão as que têm vários materiais ou são instanciadas
export function fundir(raiz, soFilhas = false) {
  raiz.updateMatrixWorld(true);
  const volta = raiz.matrixWorld.clone().invert(), lotes = new Map(), velhas = [], m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const ver = o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const cor = lisa(o.material) ? o.material.color : null, material = cor ? corPorVertice(o.material) : o.material, g = o.geometry;
    if (!cor && (g.attributes.color || !g.attributes.uv)) return;
    if (!lotes.has(material)) lotes.set(material, { pos: [], nor: [], uv: cor ? null : [], cor: cor ? [] : null, idx: [], faz: false, recebe: false, ordem: o.renderOrder });
    const l = lotes.get(material), { position, normal, uv } = g.attributes, n = g.index ? g.index.count : position.count;
    m4.multiplyMatrices(volta, o.matrixWorld); m3.getNormalMatrix(m4); const avesso = m4.determinant() < 0; // espelhada: inverte a ordem dos cantos
    const base = l.pos.length / 3, lugar = new Int32Array(position.count).fill(-1); let novos = base; // cada canto entra uma vez só, e os triângulos o repetem pelo número
    for (let i = 0; i < n; i++) {
      const k = avesso && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i, j = g.index ? g.index.getX(k) : k;
      if (lugar[j] >= 0) { l.idx.push(lugar[j]); continue; }
      l.idx.push(lugar[j] = novos++);
      v.fromBufferAttribute(position, j).applyMatrix4(m4); l.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, j).applyMatrix3(m3).normalize(); l.nor.push(v.x, v.y, v.z);
      if (cor) l.cor.push(cor.r, cor.g, cor.b); else l.uv.push(uv.getX(j), uv.getY(j));
    }
    l.faz ||= o.castShadow; l.recebe ||= o.receiveShadow; velhas.push(o);
  };
  if (soFilhas) raiz.children.forEach(ver); else raiz.traverse(ver);
  for (const o of velhas) o.removeFromParent();
  if (!soFilhas) for (const o of [...raiz.children]) { let tem = false; o.traverse(x => { tem ||= !x.isGroup; }); if (!tem) raiz.remove(o); } // grupos que ficaram vazios
  numaFolha(lotes);
  for (const [material, l] of lotes) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(l.nor, 3));
    if (l.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2)); else g.setAttribute('color', new THREE.Float32BufferAttribute(l.cor, 3));
    g.setIndex(l.idx); const o = new THREE.Mesh(g, material); o.castShadow = l.faz; o.receiveShadow = l.recebe; o.renderOrder = l.ordem; raiz.add(o);
  }
  return raiz;
}
