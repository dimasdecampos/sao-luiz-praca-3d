// Bonequinhos dançando na Praça Oswaldo Cruz: um para cada visitante com o site aberto.
import * as THREE from 'three';

const MAXIMO = 60; // acima disso a praça fica cheia e o celular sofre
const ROUPAS = ['#e5243b', '#1d4fb8', '#ffc21a', '#22a45d', '#ff5d8f', '#7b2cbf', '#f77f00', '#2ec4b6'];
const PELES = ['#f1c7a3', '#d9a066', '#a86b43', '#6f4327'];

// centro: o coreto; chao(x, z): altura do terreno
export function folioes(cena, centro, chao) {
  // todas as peças iguais são desenhadas de uma vez só (InstancedMesh): 5 desenhos por quadro, com 1 ou 60 foliões
  const grupo = (geo, porBoneco) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), MAXIMO * porBoneco);
    m.count = 0; m.frustumCulled = false; m.userData.por = porBoneco; cena.add(m); return m;
  };
  const pernas = grupo(new THREE.BoxGeometry(.22, .7, .22), 2), troncos = grupo(new THREE.CylinderGeometry(.24, .38, .8, 8), 1);
  const cabecas = grupo(new THREE.SphereGeometry(.28, 8, 6), 1), chapeus = grupo(new THREE.ConeGeometry(.22, .4, 8), 1);
  const bracos = grupo(new THREE.BoxGeometry(.14, .65, .14).translate(0, .3, 0), 2);
  const grupos = [pernas, troncos, cabecas, chapeus, bracos], tinta = new THREE.Color();
  const turma = Array.from({ length: MAXIMO }, (_, i) => {
    const g = new THREE.Group();
    const peca = (malha, k, cor, x, y) => {
      const o = new THREE.Object3D(); o.position.set(x, y, 0); g.add(o);
      const n = i * malha.userData.por + k; malha.setColorAt(n, tinta.set(cor));
      return { o, malha, n };
    };
    const pele = PELES[(i * 3) % PELES.length];
    const pecas = [peca(pernas, 0, '#33302c', -.17, .35), peca(pernas, 1, '#33302c', .17, .35), peca(troncos, 0, ROUPAS[i % ROUPAS.length], 0, 1.1),
      peca(cabecas, 0, pele, 0, 1.76), peca(chapeus, 0, ROUPAS[(i + 3) % ROUPAS.length], 0, 2.18)];
    const maos = [-1, 1].map((lado, k) => peca(bracos, k, pele, lado * .34, 1.35));
    // espalhados em volta do coreto, em espiral (o primeiro perto, os seguintes mais para fora)
    const a = i * 2.39996 + 2.6, r = 9 + 17 * Math.sqrt((i + .5) / MAXIMO), x = centro.x + Math.cos(a) * r, z = centro.y + Math.sin(a) * r;
    return { g, pecas: [...pecas, ...maos], maos, x, z, y: chao(x, z) + .3, fase: i * 1.7, ritmo: 1 + (i % 5) * .04 };
  });
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let quantas = 0;
  return {
    quantos(n) {
      quantas = Math.min(MAXIMO, Math.max(0, n));
      for (const m of grupos) m.count = quantas * m.userData.por;
    },
    // t em milissegundos; escala cresce com a câmera longe, para continuarem visíveis
    dancar(t, escala) {
      for (const f of turma.slice(0, quantas)) {
        const p = parado ? 0 : t / 1000 * Math.PI * 2 * f.ritmo + f.fase; // um pulo por segundo, cada um no seu tempo
        f.g.scale.setScalar(escala);
        f.g.position.set(f.x, f.y + Math.abs(Math.sin(p)) * .45 * escala, f.z);
        f.g.rotation.set(0, f.fase + Math.sin(p / 4) * 1.4, Math.sin(p) * .16);
        f.maos.forEach(({ o }, i) => { o.rotation.z = (i ? -1 : 1) * (.7 + Math.sin(p + i * Math.PI) * .55); });
        f.g.updateMatrixWorld(true);
        for (const { o, malha, n } of f.pecas) malha.setMatrixAt(n, o.matrixWorld);
      }
      for (const m of grupos) m.instanceMatrix.needsUpdate = true;
    },
  };
}
