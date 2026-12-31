// Mapa de alturas das construções em volta da praça, tirado das próprias malhas (paredes, telhados, torres): serve para o aviãozinho bater nelas
// ou passar por cima. Cada quadradinho guarda o ponto mais alto. Montado na primeira vez que alguém voa, e refeito se aparecer casa nova.
import * as THREE from 'three';

const CEL = .4;

// limites: o contorno da praça; margem: quantos metros além dele; predios(): [[objeto, nome da batida], ...]
// alem: pontos mais longe que também entram no mapa
export function alturas({ limites, margem, predios, alem = [] }) {
  const xs = [...limites, ...alem].map(p => p[0]), zs = [...limites, ...alem].map(p => p[1]), X0 = Math.min(...xs) - margem, Z0 = Math.min(...zs) - margem, NX = Math.ceil((Math.max(...xs) + margem - X0) / CEL), NZ = Math.ceil((Math.max(...zs) + margem - Z0) / CEL);
  let topo = null, qual = null, nomes = [], feitas = new Set();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m4 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
  function triangulo(n) {
    const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - X0) / CEL - .5)), i1 = Math.min(NX - 1, Math.floor((Math.max(a.x, b.x, c.x) - X0) / CEL - .5)), k0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - Z0) / CEL - .5)), k1 = Math.min(NZ - 1, Math.floor((Math.max(a.z, b.z, c.z) - Z0) / CEL - .5));
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(d) < 1e-6) return; // de pé: quem conta é o que ela segura
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + .5) * CEL - c.x, z = Z0 + (k + .5) * CEL - c.z, u = ((b.z - c.z) * x + (c.x - b.x) * z) / d, v = ((c.z - a.z) * x + (a.x - c.x) * z) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue;
      const y = u * a.y + v * b.y + (1 - u - v) * c.y, j = k * NX + i; if (y > topo[j]) { topo[j] = y; qual[j] = n; }
    }
  }
  function montar(ms = Infinity) { // ms: quanto tempo pode gastar agora; o resto fica para a próxima chamada. Só entra no mapa o que ainda não está nele
    const lista = predios().filter(([o]) => o), agora = new Set(lista.map(([o]) => o)), ate = performance.now() + ms;
    if (!topo || [...feitas].some(o => !agora.has(o))) { topo = new Float32Array(NX * NZ).fill(-Infinity); qual = new Uint8Array(NX * NZ); nomes = []; feitas = new Set(); } // alguma coisa saiu de cena: do começo
    for (const [raiz, nome] of lista) {
      if (feitas.has(raiz)) continue; if (performance.now() > ate) return; feitas.add(raiz);
      let n = nomes.indexOf(nome); if (n < 0) n = nomes.push(nome) - 1; raiz.updateWorldMatrix(true, true);
      raiz.traverse(o => {
        if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, t = ix ? ix.count : p.count;
        for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
          m4.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, m1); m4.multiply(m1); }
          for (let i = 0; i + 2 < t; i += 3) { [a, b, c].forEach((v, j) => v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(m4)); triangulo(n); }
        }
      });
    }
  }
  const em = (x, z) => { const i = Math.floor((x - X0) / CEL), k = Math.floor((z - Z0) / CEL); return i < 0 || k < 0 || i >= NX || k >= NZ || !topo ? -1 : k * NX + i; };
  return {
    montar,
    altura(x, z) { const j = em(x, z); return j < 0 ? -Infinity : topo[j]; }, // o ponto mais alto da construção ali; -Infinity onde não há nenhuma
    nome(x, z) { const j = em(x, z); return j < 0 ? '' : nomes[qual[j]]; },
  };
}
