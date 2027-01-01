// O pneu e a pista: as marcas de borracha, a fumacinha de quem derrapa e as faíscas de quem raspa a guia. Cada um é um desenho só por quadro; tudo some aos poucos.
import * as THREE from 'three';

const tom = q => Math.min(.82, q * 1.25); // quão escura fica a borracha
const N = 420, DURA = 14, PUFES = 26, FAISCAS = 40, PASSO = .09;
export function pneus(cena, altura) {
  // as marcas: uma fila de pedacinhos que dá a volta e apaga os mais velhos
  const pos = new Float32Array(N * 12), cor = new Float32Array(N * 16), idx = [], nasceu = new Float32Array(N).fill(-99), forca = new Float32Array(N); for (let i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cor, 4)); geo.setIndex(idx);
  const marcas = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 })); marcas.frustumCulled = false; marcas.renderOrder = 1.6; marcas.visible = false; cena.add(marcas);
  const bola = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#e9e5dc', transparent: true, opacity: .34, depthWrite: false }), PUFES), pufes = Array.from({ length: PUFES }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vz: 0, r: 1 })), M = new THREE.Matrix4(); bola.frustumCulled = false; bola.renderOrder = 3; bola.visible = false; cena.add(bola);
  const fp = new Float32Array(FAISCAS * 3).fill(-999), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); const pontos = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffc45a', size: .035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), faiscas = Array.from({ length: FAISCAS }, () => ({ t: 9 })); pontos.frustumCulled = false; pontos.visible = false; cena.add(pontos);
  let t = 0, proxima = 0, pufe = 0, faisca = 0, refaz = 0, falta = 0; const antes = new Map();
  function marcar(chave, x, z, larga, q) { // q: a força da marca, de 0 a 1; 0 levanta o pneu do chão
    const a = antes.get(chave); if (!(q > .02)) { antes.delete(chave); return; } const y = altura(x, z) + .03; if (!Number.isFinite(y)) { antes.delete(chave); return; }
    if (!a) { antes.set(chave, { x, y, z }); return; } const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz); if (l < PASSO) return; if (l > 1 || Math.abs(y - a.y) > .1) { antes.set(chave, { x, y, z }); return; } // pulou, ou desceu a guia
    const px = dz / l * larga / 2, pz = -dx / l * larga / 2, e = a.px === undefined ? [px, pz] : [a.px, a.pz], i = proxima++ % N;
    pos.set([a.x - e[0], a.y, a.z - e[1], a.x + e[0], a.y, a.z + e[1], x - px, y, z - pz, x + px, y, z + pz], i * 12); nasceu[i] = t; forca[i] = q; for (let k = 0; k < 4; k++) cor.set([.007, .006, .006, tom(q)], i * 16 + k * 4); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; marcas.visible = true; antes.set(chave, { x, y, z, px, pz });
  }
  return {
    marcas, desenhos: [marcas, bola, pontos], marcar, soltar() { antes.clear(); },
    fumaca(x, y, z, quanto, dt) { falta -= dt * quanto; if (falta > 0) return; falta = .05; const p = pufes[pufe++ % PUFES]; Object.assign(p, { t: 0, x, y: y + .04, z, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, r: .09 + Math.random() * .09 }); bola.visible = true; },
    faiscar(x, y, z, vx, vz, n) { for (let i = 0; i < n; i++) Object.assign(faiscas[faisca++ % FAISCAS], { t: 0, x, y, z, vx: vx * (.3 + Math.random() * .5) + (Math.random() - .5) * 1.6, vy: .5 + Math.random() * 1.5, vz: vz * (.3 + Math.random() * .5) + (Math.random() - .5) * 1.6 }); pontos.visible = true; },
    quadro(dt) {
      t += dt; if (marcas.visible && (refaz -= dt) < 0) { refaz = .25; let tem = false; for (let i = 0; i < N; i++) { const v = Math.max(0, 1 - (t - nasceu[i]) / DURA); if (v) tem = true; const a = tom(forca[i]) * Math.min(1, v * 2); for (let k = 0; k < 4; k++) cor[i * 16 + k * 4 + 3] = a; } geo.attributes.color.needsUpdate = true; marcas.visible = tem; }
      if (bola.visible) { let tem = false; pufes.forEach((p, i) => { p.t += dt * 1.5; const k = p.t; if (k < 1) { tem = true; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * .28; } const r = k < 1 ? p.r * (.5 + k * 1.4) * Math.min(1, (1 - k) * 3) : 0; M.makeScale(r, r, r).setPosition(p.x, p.y, p.z); bola.setMatrixAt(i, M); }); bola.instanceMatrix.needsUpdate = true; bola.visible = tem; }
      if (pontos.visible) { let tem = false; faiscas.forEach((f, i) => { f.t += dt; if (f.t < .4) { tem = true; f.vy -= 7 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; fp.set([f.x, f.y, f.z], i * 3); } else fp[i * 3 + 1] = -999; }); fg.attributes.position.needsUpdate = true; pontos.visible = tem; }
    },
  };
}
