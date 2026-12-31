// Peças repetidas (bancos, luminárias, flores): vão para a placa só as que a câmera vê, e as de longe na versão simples, que ali dá a mesma imagem.
// Uma malha instanciada é desenhada inteira mesmo com quase tudo atrás da câmera; aqui a lista é refeita quando alguma peça entra na tela, com folga para não ser a cada quadro.
import * as THREE from 'three';

const QUADRA = 5, FOLGA = 2.5, SOBRA = .25; // metros de cada grupinho de vizinhas; quanto se olha além da tela; que parte sobrando faz valer a pena refazer
const todas = [], funil = new THREE.Frustum(), m4 = new THREE.Matrix4(), bola = new THREE.Sphere();
let espera = 0; // o quadro das sombras, com tudo no lugar

// malha: InstancedMesh parada, já com matrizes e cores; simples: a geometria de longe; ate: a que distância (metros) ela entra
export function soOsVistos(malha, simples, ate) {
  const n = malha.count, matrizes = malha.instanceMatrix.array.slice(), cores = malha.instanceColor ? malha.instanceColor.array.slice() : null, quadras = new Map(), raioGeo = Math.max(...[malha.geometry, simples].map(g => { g.computeBoundingSphere(); return g.boundingSphere.center.length() + g.boundingSphere.radius; }));
  if (!malha.boundingSphere) malha.computeBoundingSphere();
  const longe = new THREE.InstancedMesh(simples, malha.material, n); longe.name = malha.name; longe.castShadow = malha.castShadow; longe.receiveShadow = malha.receiveShadow; longe.boundingSphere = malha.boundingSphere; longe.count = 0;
  if (cores) longe.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cores.length), 3);
  for (const m of [malha, longe]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor?.setUsage(THREE.DynamicDrawUsage); }
  malha.parent.add(longe);
  for (let i = 0; i < n; i++) { const x = matrizes[i * 16 + 12], z = matrizes[i * 16 + 14], k = `${Math.floor(x / QUADRA)} ${Math.floor(z / QUADRA)}`; if (!quadras.has(k)) quadras.set(k, []); quadras.get(k).push(i); }
  const grupos = [...quadras.values()].map(quais => {
    const meio = new THREE.Vector3(), p = new THREE.Vector3(); for (const i of quais) meio.add(p.fromArray(matrizes, i * 16 + 12)); meio.divideScalar(quais.length);
    let raio = 0; for (const i of quais) { m4.fromArray(matrizes, i * 16); raio = Math.max(raio, p.setFromMatrixPosition(m4).distanceTo(meio) + raioGeo * m4.getMaxScaleOnAxis() * 2); } // o dobro: de longe as flores crescem (flores.js)
    return { quais, meio, raio, onde: 1 }; // onde: 0 fora da lista, 1 na de perto, 2 na de longe
  });
  todas.push({ malha, longe, simples, ate, n, matrizes, cores, grupos, inteira: true });
}

const enviar = (m, n) => { for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } m.count = n; };
function montar(t) {
  const conta = [0, 0, 0], alvo = [null, t.malha, t.longe];
  for (const g of t.grupos) { if (!g.onde) continue; const m = alvo[g.onde]; for (const i of g.quais) { const n = conta[g.onde]++; m.instanceMatrix.array.set(t.matrizes.subarray(i * 16, i * 16 + 16), n * 16); if (t.cores) m.instanceColor.array.set(t.cores.subarray(i * 3, i * 3 + 3), n * 3); } }
  enviar(t.malha, conta[1]); enviar(t.longe, conta[2]); t.inteira = false;
}
// a cada quadro, com a câmera já no lugar dela
export function verVistos(camera) {
  if (espera) { espera--; return; }
  camera.updateMatrixWorld(); funil.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const olho = camera.position, aumento = camera.projectionMatrix.elements[5] / 1.92; // com lente fechada, o longe fica mais longe (1,92: a lente normal)
  for (const t of todas) {
    const ate = t.malha.geometry === t.simples ? Infinity : t.ate * Math.max(1, aumento); let falta = t.inteira, sobra = 0;
    for (const g of t.grupos) {
      bola.center.copy(g.meio); bola.radius = g.raio; const d = g.meio.distanceTo(olho) - g.raio, ve = funil.intersectsSphere(bola); g.d = d; bola.radius += FOLGA; g.quase = ve || funil.intersectsSphere(bola);
      if (ve && (!g.onde || (g.onde === 2 && d < ate))) falta = true; else if (g.onde && (!g.quase || (g.onde === 1 && d > ate + FOLGA * 2))) sobra += g.quais.length;
    }
    if (!falta && sobra <= t.n * SOBRA) continue;
    for (const g of t.grupos) g.onde = !g.quase ? 0 : g.d < ate + FOLGA ? 1 : 2;
    montar(t);
  }
}
// antes de refazer as sombras, ou da foto ultrarrealista: tudo de volta, porque o sol vê o que a câmera não vê
export function todosVistos() {
  espera = 1; for (const t of todas) if (!t.inteira) { for (const g of t.grupos) g.onde = 1; montar(t); t.inteira = true; }
}

// As pecinhas de um brinquedo parado longe (molas, calotas, volante): menores que um ponto e meio da tela, saem do desenho.
// Pela camada, e não pelo visible, que é de quem cuida do brinquedo
const medidas = new WeakMap(), PONTO = 1.5;
export function semMiudos(grupo, camera, altura, perto) { // altura: da imagem, em pontos; perto: é o que a pessoa está usando
  let l = medidas.get(grupo); if (!l) { l = []; const e = new THREE.Vector3(); grupo.updateWorldMatrix(true, true); grupo.traverse(o => { if (!o.isMesh || !o.layers.mask) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); l.push({ o, camada: o.layers.mask, raio: o.geometry.boundingSphere.radius * e.setFromMatrixScale(o.matrixWorld).length() / 1.732 }); }); medidas.set(grupo, l); }
  const k = camera.projectionMatrix.elements[5] * altura / Math.max(1, grupo.position.distanceTo(camera.position)); // pontos por metro
  for (const q of l) q.o.layers.mask = perto || q.raio * k > PONTO ? q.camada : 0;
}
