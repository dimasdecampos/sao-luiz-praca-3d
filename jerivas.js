// Os jerivás (Syagrus romanzoffiana) ao lado da Matriz, na Polícia e na esquina da Smidi, pelo Street View de jul. 2025: tronco liso e cinza com anéis,
// folhas compridas e plumosas que se curvam até embaixo, uma ou outra seca encostada no tronco e, nos altos, os cachos alaranjados pendurados.
// Todos juntos são duas malhas: a madeira (tronco, talos e cachos) e as folhas (tiras curvas com os folíolos recortados na textura).
import * as THREE from 'three';
import { folhaAoSol } from './arvores.js';

const V = THREE.Vector3, CIMA = new V(0, 1, 0);

// meia folha: o talo embaixo (v = 0) e os folíolos saindo dele, inclinados para a ponta. Em cinza: a cor vem de cada folha
function foliolos() {
  const L = 512, A = 128, c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d', { willReadFrequently: true });
  let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 66; i++) {
    const u = i / 66, x = 6 + u * (L - 40), alto = A * (.5 + .5 * Math.min(1, u * 5)) * (1 - .55 * Math.max(0, u - .6) / .4) * (.66 + r() * .32), vai = 8 + 30 * u + r() * 26, v = 165 + Math.floor(r() * 90), w = 2.5 + r() * 1.5;
    g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - w, A); g.quadraticCurveTo(x + vai * .3 - w, A - alto * .6, x + vai, A - alto); g.quadraticCurveTo(x + vai * .3 + w, A - alto * .5, x + w, A); g.fill();
  }
  g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, A - 5, L - 14, 5);
  const d = g.getImageData(0, 0, L, A).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 190; // sem isso a beira ficava preta de longe
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), L, A); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// lista: { x, y, z, H (altura do tronco) }; sol: os valores que as copas usam para a luz (arvores.js)
export function jerivas(cena, lista, sol) {
  const pau = { p: [], n: [], c: [], i: [] }, folha = { p: [], n: [], c: [], uv: [], i: [] }, cor = new THREE.Color(), n = new V(), a = new V(), b = new V();
  const por = (d, p, nn, k = 1) => { d.p.push(p.x, p.y, p.z); d.n.push(nn.x, nn.y, nn.z); d.c.push(cor.r * k, cor.g * k, cor.b * k); };
  lista.forEach(({ x, y, z, H }, qual) => {
    let s = 101 + qual * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r();
    const porte = Math.min(1, .5 + H / 18), torto = r() * 6.28, pende = .02 * H * (.5 + r()), eixo = t => new V(x + Math.cos(torto) * pende * t * t, y - .15 + (H + .15) * t, z + Math.sin(torto) * pende * t * t);
    // o tronco: anéis claros e escuros, o pé mais grosso e, no alto, o palmito verde
    const N = Math.round(H * 3), LADOS = 9, grosso = t => (.135 + .075 * Math.exp(-t * H * 1.6) + .02 * Math.sin(t * 3.1)) * (.75 + .35 * porte);
    const tubo = (de, ate, voltas, raio, pinta) => { const q0 = pau.p.length / 3; for (let k = 0; k <= voltas; k++) { const t = de + (ate - de) * k / voltas, c = eixo(t), R = raio(t); pinta(t, k); for (let l = 0; l <= LADOS; l++) { const g = l / LADOS * 6.2832; n.set(Math.cos(g), 0, Math.sin(g)); por(pau, a.copy(c).addScaledVector(n, R), n, .93 + .1 * Math.sin(l * 5 + k)); } if (k) for (let l = 0; l < LADOS; l++) { const q = q0 + (k - 1) * (LADOS + 1) + l; pau.i.push(q, q + LADOS + 1, q + 1, q + 1, q + LADOS + 1, q + LADOS + 2); } } };
    tubo(0, 1, N, grosso, (t, k) => cor.set(k % 2 ? '#8f8778' : '#776f62').lerp(new THREE.Color('#5d5546'), t < .06 ? .5 : 0));
    const palmito = .75 * porte / H; tubo(1, 1 + palmito, 4, t => { const k = (t - 1) / palmito; return grosso(1) * (1.25 + .35 * Math.sin(k * 3.14)) * (1 - .55 * k); }, t => cor.set('#8b7a4e').lerp(new THREE.Color('#7d9a4a'), (t - 1) / palmito));
    // as folhas: tiras curvas, com duas abas caídas de cada lado do talo e mais duas para cima (o jeito de pluma)
    const topo = eixo(1 + palmito * .7), DOBRAS = 7, tira = (rumo, sobe, cai, comp, larg, tom, seca) => {
      const fora = new V(Math.cos(rumo), 0, Math.sin(rumo)), lado = new V(-fora.z, 0, fora.x), torce = (r() - .5) * .7, pts = [], p = topo.clone().addScaledVector(fora, .06); if (seca) p.y -= .35 * porte;
      for (let k = 0; k <= DOBRAS; k++) { const t = k / DOBRAS, g = sobe - cai * t ** 1.25; const d = fora.clone().multiplyScalar(Math.cos(g)).addScaledVector(CIMA, Math.sin(g)); pts.push([p.clone(), d]); p.addScaledVector(d, comp / DOBRAS); }
      for (const [m, abre, tam] of seca ? [[1, -1, .7], [-1, -1, .7]] : [[1, -.62, 1], [-1, -.62, 1], [1, .3, .8], [-1, .3, .8]]) {
        const q0 = folha.p.length / 3;
        pts.forEach(([c, d], k) => {
          const t = k / DOBRAS, l = lado.clone().applyAxisAngle(d, torce * t), alto = b.crossVectors(l, d).clone(); if (alto.y < 0 && !seca) alto.negate();
          const aba = l.clone().multiplyScalar(m * Math.cos(abre)).addScaledVector(alto, Math.sin(abre)).addScaledVector(CIMA, -.25 - .55 * t).normalize();
          n.copy(alto).multiplyScalar(.7).addScaledVector(l, m * .45).addScaledVector(CIMA, .35).normalize();
          cor.set(tom); const luz = (.62 + .42 * t) * (abre > 0 ? 1.08 : .92);
          por(folha, c, n, luz * .85); folha.uv.push(t, 1); por(folha, a.copy(c).addScaledVector(aba, larg * tam), n, luz * 1.08); folha.uv.push(t, 0);
          if (k) { const q = q0 + (k - 1) * 2; folha.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
        });
      }
    };
    const quantas = H > 8 ? 21 : 15, comp = 4.1 * porte; let giro = r() * 6.28;
    for (let k = 0; k < quantas; k++) { // das novas, quase em pé, às velhas, que pendem
      const idade = k / (quantas - 1); giro += 2.4;
      tira(giro + (r() - .5) * .3, 1.4 - 1.15 * idade + (r() - .5) * .25, 1.35 + .95 * idade + r() * .45, comp * (.82 + .25 * Math.sin(idade * 3.14) + r() * .1), .92 * porte, ['#8aa35c', '#7b9850', '#97ad68', '#6f8c4a'][Math.floor(r() * 4)]);
    }
    for (let k = 0; k < (H > 8 ? 3 : 1); k++) tira(r() * 6.28, -.75 - r() * .3, .75, comp * (.6 + r() * .2), .42 * porte, r() < .5 ? '#a08a5c' : '#8b7348', true); // secas
    // os cachos: um cabo curto e os coquinhos pendurados
    if (H > 8) for (let k = 0; k < 2; k++) {
      const g = giro + 1.3 + k * 2.6, c = eixo(1).add(new V(Math.cos(g) * .36, -.1, Math.sin(g) * .36)), dura = 1 + r() * .35, bola = new THREE.OctahedronGeometry(1, 0), bp = bola.attributes.position, bn = bola.attributes.normal;
      for (let q = 0; q < 46; q++) {
        const t = Math.sqrt((q + .5) / 46), R = .17 * Math.sin(Math.min(1, t * 1.15 + .12) * 2.75) + .02, h = q * 2.4, m = .052 + r() * .025; cor.set(['#d99a35', '#c9842b', '#e0ad4a', '#a9a045'][Math.floor(r() * 4)]);
        const q0 = pau.p.length / 3; for (let e = 0; e < bp.count; e++) { a.fromBufferAttribute(bp, e).multiplyScalar(m); a.x += c.x + Math.cos(h) * R; a.y += c.y - t * dura; a.z += c.z + Math.sin(h) * R; n.fromBufferAttribute(bn, e); por(pau, a, n); pau.i.push(q0 + e); }
      }
    }
  });
  const malha = (d, mat) => { const g = new THREE.BufferGeometry(); for (const [nome, l, t] of [['position', d.p, 3], ['normal', d.n, 3], ['color', d.c, 3], ['uv', d.uv, 2]]) if (l) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, t)); g.setIndex(d.i); const o = new THREE.Mesh(g, mat); o.castShadow = true; cena.add(o); return o; };
  malha(pau, new THREE.MeshLambertMaterial({ vertexColors: true })).receiveShadow = true;
  const verde = new THREE.MeshLambertMaterial({ map: foliolos(), vertexColors: true, alphaTest: .35, side: THREE.DoubleSide });
  verde.onBeforeCompile = sh => folhaAoSol(sh, sol, 'vec3 transformed = position + brisa(position, .42 * uv.x * uv.x);', '', '1. - vMapUv.y');
  malha(folha, verde).name = 'jerivas';
}
