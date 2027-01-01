// O segredo da Matriz: dez truques de helicóptero por cima dela e uma megarrampa sai do telhado, passa entre as torres e joga o carrinho na praça.
// Tudo em linha reta, no eixo da igreja: k, metros do meio dela para a frente; l, para o lado. Quem chama é brinquedos.js.
import * as THREE from 'three';
import { fundir } from './leve.js';

export const TRUQUES = 10; const AREA = [27, 12], ALTURA = 17, ESFRIA = 25; // até onde vale, para a frente e para o lado; a altura mínima; segundos sem truque que zeram a conta
const LARGO = 3.2, PESO = 8, LADO = 1.9, DO_LADO = LARGO / 2 - .45;
// as duas pistas. nos: k, altura e inclinação; l: o meio dela, para o lado; larga: onde o carro espera; beira: até onde quem manda é a pessoa; fundo: daí em diante ele se acerta para o salto;
// puxa, max: o embalo e a velocidade (o segundo, com turbo); salto, turbo: a velocidade ao sair da ponta
const PISTAS = [
  { nome: 'MEGARRAMPA', l: 0, nos: [[10, 25, 0], [25.5, 25, 0], [33, 14, -1.9], [39.5, 3.4, 0], [44.5, 6.8, 1.03]], larga: 19, beira: 25.5, plana: 25.5, fundo: 39.5, puxa: [0, 22], max: [26, 38], placa: 22.5, pes: [11, 15, 19, 23, 29, 32.5, 36, 39.5, 43], setas: [41, 42.1, 43.2], azul: 40.4, cor: '#1c63c9', salto: { vx: 14.6, vy: 13 }, turbo: { vx: 11.9, vy: 17 } }, // passa entre as torres e por cima do coreto; com turbo, sobe até a altura delas
  { nome: 'RAMPA DO CÉU', l: 3.6, nos: [[-8, 25, 0], [8, 25, 0], [17, 36, 2.9]], larga: -5, beira: -2, plana: 8, fundo: 13.5, puxa: [24, 40], max: [30, 42], placa: 3, pes: [-7, -2, 3, 8, 12, 16.5], setas: [13.6, 14.6, 15.6], azul: 12.9, cor: '#7b3fa0', salto: { vx: 5.73, vy: 22 }, turbo: { vx: 4.81, vy: 28 } }, // quase reto para o alto, e cai no meio da praça, antes do coreto
];
for (const p of PISTAS) { p.inicio = p.nos[0][0]; p.ponta = p.nos[p.nos.length - 1][0]; }
const lim = (v, a, b) => Math.min(b, Math.max(a, v));

function trilho({ nos: NOS }, k) { // altura e inclinação em k
  let i = 0; while (i < NOS.length - 2 && k > NOS[i + 1][0]) i++; const [a, ya, sa] = NOS[i], [b, yb, sb] = NOS[i + 1], h = b - a, t = lim((k - a) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  return [(2 * t3 - 3 * t2 + 1) * ya + (t3 - 2 * t2 + t) * h * sa + (3 * t2 - 2 * t3) * yb + (t3 - t2) * h * sb, ((6 * t2 - 6 * t) * ya + (3 * t2 - 4 * t + 1) * h * sa + (6 * t - 6 * t2) * yb + (3 * t2 - 2 * t) * h * sb) / h];
}

// igreja: { x, z, fora(k, l), F }; altura(x, z): o chão; telhado(x, z): o alto das construções
export function megaRampa({ igreja, altura, telhado }) {
  const [x1, z1] = igreja.fora(1, 0), [x0, z0] = igreja.fora(0, 0), ux = x1 - x0, uz = z1 - z0, rumo = Math.atan2(ux, uz), onde = (x, z) => [(x - x0) * ux + (z - z0) * uz, -(x - x0) * uz + (z - z0) * ux];
  let g = null, indo = null, conta = 0, ultima = -99, t = 0, nasce = 0;

  function letreiro(nome) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const p = c.getContext('2d'); p.fillStyle = '#c4142f'; p.fillRect(0, 0, 1024, 192); p.strokeStyle = '#f7c21a'; p.lineWidth = 14; p.strokeRect(12, 12, 1000, 168);
    p.fillStyle = '#fff1cf'; p.font = '900 118px system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(nome, 512, 102, 920); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m;
  }
  function desenhar(cena) {
    g = new THREE.Group(); g.name = 'megarrampa'; const pos = [], cor = [], c = new THREE.Color(), P = (k, l, y) => { const [x, z] = igreja.fora(k, l); return [x, y, z]; };
    const face = (a, b, d, e, tinta) => { pos.push(...a, ...b, ...d, ...a, ...d, ...e); c.set(tinta); for (let i = 0; i < 6; i++) cor.push(c.r, c.g, c.b); }, M = LARGO / 2;
    for (const r of PISTAS) { const L = r.l, passo = .25; for (let k = r.inicio, n = 0; k < r.ponta - .01; k += passo, n++) { // as tábuas, com faixas que mostram o caminho, e as bordas altas
      const a = trilho(r, k)[0], k2 = k + passo, b = trilho(r, k2)[0], N = Math.floor(n / 2), listra = N % 6 === 0 && k > r.placa;
      face(P(k, L - M, a), P(k, L + M, a), P(k2, L + M, b), P(k2, L - M, b), k > r.azul - .01 ? r.cor : listra ? '#fff3c4' : N % 2 ? '#ff7a1a' : '#f56a10'); face(P(k, L - M, a - .22), P(k2, L - M, b - .22), P(k2, L + M, b - .22), P(k, L + M, a - .22), '#8a4a1c');
      for (const s of [-1, 1]) { const l = L + s * M, f = L + s * (M + .14), y = N % 2 ? '#1c63c9' : '#f7c21a'; face(P(k, l, a), P(k2, l, b), P(k2, l, b + .34), P(k, l, a + .34), y); face(P(k, f, a - .22), P(k2, f, b - .22), P(k2, f, b + .34), P(k, f, a + .34), y); face(P(k, l, a + .34), P(k2, l, b + .34), P(k2, f, b + .34), P(k, f, a + .34), '#fff1cf'); }
    }
    for (const k of r.setas) for (const s of [-1, 1]) { const q = (d, l) => P(k + d, L + s * l, trilho(r, k + d)[0] + .05); face(q(.55, 0), q(0, 1.15), q(.42, 1.15), q(.97, 0), '#ffd21f'); } } // as setas da rampa de salto
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#241006' })));
    const ferro = new THREE.MeshLambertMaterial({ color: '#12a5a0' }), pau = (a, b, r = .09) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), ferro); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); };
    const pes = [], placas = []; for (const r of PISTAS) { for (const k of r.pes) { const y = trilho(r, k)[0] - .2, l = M + .05, chao = s => { const [x, z] = igreja.fora(k, r.l + s * l), h = k < igreja.F ? telhado(x, z) : altura(x, z); if (k > 30) pes.push({ x, z, r: .2 }); return Number.isFinite(h) ? h - .2 : 0; }, e = chao(-1), d = chao(1), E = r.l - l, D = r.l + l; // no telhado ou no chão da escadaria
      pau(P(k, E, e), P(k, E, y)); pau(P(k, D, d), P(k, D, y)); pau(P(k, E, y - .1), P(k, D, y - .1), .07); for (let h = Math.max(e, d) + .6; h + 2.6 < y; h += 2.6) { pau(P(k, E, h), P(k, D, h + 2.6), .045); pau(P(k, D, h), P(k, E, h + 2.6), .045); } }
      for (const s of [-1, 1]) pau(P(r.placa, r.l + s * (M + .1), 25), P(r.placa, r.l + s * (M + .1), 28.1), .08); // o arco com o nome
      const placa = new THREE.Mesh(new THREE.PlaneGeometry(3.5, .66), new THREE.MeshBasicMaterial({ map: letreiro(r.nome), side: THREE.DoubleSide })); placa.position.set(...P(r.placa, r.l, 27.8)); placa.rotation.y = rumo + Math.PI; placas.push(placa); }
    fundir(g); g.add(...placas);
    const B = 46, bandeiras = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[-.13, 0], [.13, 0], [.13, -.34], [0, -.22], [-.13, -.34]].map(q => new THREE.Vector2(...q)))), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#1a1208' }), B * 2 * PISTAS.length), m = new THREE.Object3D(); // as bandeirinhas da festa, dos dois lados
    PISTAS.forEach((r, n) => { for (let i = 0; i < B * 2; i++) { const k = r.inicio + .4 + Math.floor(i / 2) * (r.ponta - r.inicio - .8) / (B - 1), s = i % 2 ? 1 : -1; m.position.set(...P(k, r.l + s * (M + .18), trilho(r, k)[0] - .24)); m.rotation.set(0, rumo + Math.PI / 2, 0); m.updateMatrix(); bandeiras.setMatrixAt(n * B * 2 + i, m.matrix); bandeiras.setColorAt(n * B * 2 + i, c.set(['#f7c21a', '#c4142f', '#12a5a0', '#7b3fa0', '#ffffff'][Math.floor(i / 2) % 5])); } }); bandeiras.frustumCulled = false; g.add(bandeiras);
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.scale.y = .01; cena.add(g); return pes;
  }

  return {
    get pronta() { return !!g; }, get grupo() { return g || indo; }, rumo, chegada: () => igreja.fora(56, 0),
    // um truque de helicóptero em p: quantos já foram aqui em cima, ou 0 se não vale
    truque(p) { const [k, l] = onde(p.x, p.z); if (g || p.y < ALTURA || Math.abs(k) > AREA[0] || Math.abs(l) > AREA[1]) return 0; if (t - ultima > ESFRIA) conta = 0; ultima = t; return ++conta; },
    sumir() { if (!g) return; indo?.removeFromParent(); indo = g; g = null; conta = 0; }, // recolhe; com outros dez truques, volta
    erguer(cena) { nasce = 0; return desenhar(cena); },
    quadro(dt) { t += dt; if (indo && (indo.scale.y -= dt * 1.4) < .02) { indo.removeFromParent(); indo.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); indo = null; } if (g && nasce < 1) { nasce = Math.min(1, nasce + dt / 1.6); const u = nasce - 1; g.scale.y = Math.max(.01, 1 + 2.2 * u * u * u + 1.2 * u * u); } }, // sobe, passa um pouco do ponto e assenta
    // a tábua embaixo de (x, z), para quem está na altura y: { h, s: a inclinação, ux, uz: para onde ela desce, plana }, ou null (fora dela, ou passando por baixo)
    piso(x, z, y) { if (!g || nasce < .9) return null; const [k, l] = onde(x, z); for (const r of PISTAS) { if (k < r.inicio || k > r.ponta || Math.abs(l - r.l) > LARGO / 2 + .1) continue; const [h, s] = trilho(r, k); if (y > h - Math.max(.7, Math.abs(s) * .7)) return { h, s, ux, uz, plana: k < r.plana }; } return null; },
    vaga: () => igreja.fora(PISTAS[0].larga, 0), ALTO: 25,
    // onde o carro começa: na pista em que já estava (p) ou na n
    lugar(p, n = 0) { let k = null; if (p) { const [a, l] = onde(p.x, p.z); n = PISTAS.findIndex(r => Math.abs(l - r.l) < LARGO / 2 + .1 && a >= r.inicio && a <= r.ponta); if (n < 0) n = 0; else k = lim(a, PISTAS[n].inicio + 1, PISTAS[n].beira - .5); } const r = PISTAS[n]; return { n, r, k: k ?? r.larga, l: r.l, v: 0, y: 25, topo: 25, incl: 0, voa: false, turbo: false, truques: 0, t: 0 }; },
    espera: m => !m.voa && m.k < m.r.beira, // ainda dá para trocar de pista
    // um pedaço do caminho: anda(0 a 1), re e vira são o que a pessoa manda. Devolve 'caiu' quando chega perto do chão
    andar(m, dt, { anda, re, vira }, pos) {
      m.t += dt; const { r } = m, u = m.turbo ? 1 : 0; if (!m.voa) {
        const [, s] = trilho(r, m.k), c = 1 / Math.hypot(1, s);
        if (m.k < r.beira) m.v += lim((re ? -3 : 9 * anda) - m.v, -12 * dt, 9 * dt); // em cima, quem manda é a pessoa
        else if (m.k < r.fundo) m.v = re && !u ? Math.max(0, m.v - 22 * dt) /* o freio segura o carro */ : lim(m.v + (r.puxa[u] - 20 * Math.min(0, s) * c) * dt, 1, r.max[u]);
        else { const q = u ? r.turbo : r.salto, v = Math.hypot(q.vx, q.vy); m.v += (v - m.v) * Math.min(1, dt * 9); }
        m.k += m.v * c * dt; if (m.k < r.inicio + .8) { m.k = r.inicio + .8; m.v = Math.max(0, m.v); } m.l = r.l + lim(m.l - r.l - vira * Math.min(2.2, Math.abs(m.v) * .5) * dt, -DO_LADO, DO_LADO);
        if (m.k >= r.ponta) { m.k = r.ponta; m.voa = true; Object.assign(m, u ? r.turbo : r.salto); m.y = trilho(r, r.ponta)[0]; } else { const [y, s2] = trilho(r, m.k); m.y = y; m.incl = Math.atan(s2); }
      } else {
        m.vy -= PESO * dt; m.y += m.vy * dt; m.k += m.vx * dt; m.topo = Math.max(m.topo, m.y); m.l = Math.abs(m.l) > LADO ? m.l - Math.sign(m.l) * Math.min(2 * dt, Math.abs(m.l) - LADO + .01) /* volta para o eixo da praça */ : lim(m.l - vira * 2 * dt, -LADO, LADO); m.v = m.vx; m.incl += (Math.atan2(m.vy, m.vx) * .7 - m.incl) * Math.min(1, dt * 5);
      }
      const [x, z] = igreja.fora(m.k, m.l); pos.set(x, m.y + (m.voa ? 0 : .03), z); if (!m.voa || m.vy > 0) return ''; const h = altura(x, z); return Number.isFinite(h) && m.y < h + 1 ? 'caiu' : '';
    },
    ponta: (m = null) => { const r = m?.r || PISTAS[0]; return igreja.fora(r.ponta, r.l); },
  };
}
