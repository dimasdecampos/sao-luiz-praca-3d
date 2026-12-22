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

// raiz: grupo cujas malhas não se mexem umas em relação às outras (o próprio grupo pode se mexer); soFilhas: só as que estão direto nele.
// Troca as malhas por outras já juntadas, no mesmo lugar. Ficam como estão as que têm vários materiais ou são instanciadas
export function fundir(raiz, soFilhas = false) {
  raiz.updateMatrixWorld(true);
  const volta = raiz.matrixWorld.clone().invert(), lotes = new Map(), velhas = [], m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const ver = o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const cor = lisa(o.material) ? o.material.color : null, material = cor ? corPorVertice(o.material) : o.material, g = o.geometry;
    if (!cor && (g.attributes.color || !g.attributes.uv)) return;
    if (!lotes.has(material)) lotes.set(material, { pos: [], nor: [], uv: cor ? null : [], cor: cor ? [] : null, faz: false, recebe: false, ordem: o.renderOrder });
    const l = lotes.get(material), { position, normal, uv } = g.attributes, n = g.index ? g.index.count : position.count;
    m4.multiplyMatrices(volta, o.matrixWorld); m3.getNormalMatrix(m4); const avesso = m4.determinant() < 0; // espelhada: inverte a ordem dos cantos
    for (let i = 0; i < n; i++) {
      const k = avesso && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i, j = g.index ? g.index.getX(k) : k;
      v.fromBufferAttribute(position, j).applyMatrix4(m4); l.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, j).applyMatrix3(m3).normalize(); l.nor.push(v.x, v.y, v.z);
      if (cor) l.cor.push(cor.r, cor.g, cor.b); else l.uv.push(uv.getX(j), uv.getY(j));
    }
    l.faz ||= o.castShadow; l.recebe ||= o.receiveShadow; velhas.push(o);
  };
  if (soFilhas) raiz.children.forEach(ver); else raiz.traverse(ver);
  for (const o of velhas) o.removeFromParent();
  if (!soFilhas) for (const o of [...raiz.children]) { let tem = false; o.traverse(x => { tem ||= !x.isGroup; }); if (!tem) raiz.remove(o); } // grupos que ficaram vazios
  for (const [material, l] of lotes) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(l.nor, 3));
    if (l.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2)); else g.setAttribute('color', new THREE.Float32BufferAttribute(l.cor, 3));
    const o = new THREE.Mesh(g, material); o.castShadow = l.faz; o.receiveShadow = l.recebe; o.renderOrder = l.ordem; raiz.add(o);
  }
  return raiz;
}
