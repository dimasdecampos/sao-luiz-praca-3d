// As touceiras de flores dos canteiros: margaridas brancas, marias-sem-vergonha de cinco pétalas e cravos-de-defunto dobrados, cada flor com o seu
// cabinho, por cima de um tufo de folhas. São quatro desenhos por quadro: um por tipo de flor e um para as folhas. Balançam com a brisa.
import * as THREE from 'three';
import { soOsVistos } from './vistos.js';
import { iluminar } from './noite.js';
import { BRISA, vento } from './vento.js';
import { melhoria, aoMudar } from './melhorias.js';

const GIRO = 2.39996, INCLINA = .5; // o ângulo das folhas em volta do pé; quanto a flor se vira para fora (radianos)

// guarda triângulos com a cor de cada ponta; propria: a cor é essa mesma, sem misturar com a da flor (o miolo e o cabinho): vai marcada com +2 no vermelho
function malha() {
  const pos = [], cor = [], nor = [];
  return {
    tri(pontos, cores, n, propria) { pontos.forEach((p, i) => { pos.push(...p); const [r, g, b] = cores[i]; cor.push(r + (propria ? 2 : 0), g, b); nor.push(...n); }); },
    pronta() { const g = new THREE.BufferGeometry(); for (const [nome, l] of [['position', pos], ['color', cor], ['normal', nor]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, 3)); return g; },
  };
}
const c3 = hex => new THREE.Color(hex).toArray(), cinza = v => [v, v, v];

// uma flor de raio 1, virada um pouco para +z. aneis: { n pétalas, r comprimento, w largura, base e ponta (alturas), pe e fim (claridade), redonda }
function flor(aneis, miolo, detalhe) {
  const m = malha(), s = Math.sin(INCLINA), c = Math.cos(INCLINA), vira = ([x, y, z]) => [x, y * c - z * s, z * c + y * s], cima = vira([0, 1, 0]);
  aneis.forEach(({ n, r, w, base, ponta, pe, fim, redonda }, k) => {
    for (let i = 0; i < n; i++) {
      const a = (i + k * .5) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), em = (l, d) => { const t = d / r; return vira([ca * d - sa * l, base + (ponta - base) * t * t, sa * d + ca * l]); };
      const nor = vira([ca * .35, .94, sa * .35]), claro = 1 - (i % 3) * .05;
      const p = redonda && detalhe ? [em(0, .06), em(-w, r * .6), em(-w * .72, r * .9), em(0, r), em(w * .72, r * .9), em(w, r * .6)] : [em(0, .06), em(-w, r * .6), em(0, r), em(w, r * .6)];
      const t = p.map((_, j) => cinza((j ? (j === 1 || j === p.length - 1 ? (pe + fim * 2) / 3 : fim) : pe) * claro));
      for (let j = 1; j < p.length - 1; j++) m.tri([p[0], p[j], p[j + 1]], [t[0], t[j], t[j + 1]], nor);
    }
  });
  if (miolo) { const { r, y, cor } = miolo, claro = c3(cor), escuro = claro.map(v => v * .6), N = detalhe ? 6 : 4; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; m.tri([[0, y + r * .5, 0], [Math.cos(b) * r, y, Math.sin(b) * r], [Math.cos(a) * r, y, Math.sin(a) * r]].map(vira), [claro, escuro, escuro], cima, true); } }
  const verde = c3('#4d7a2f'); m.tri([[-.07, -2.6, -.5], [.07, -2.6, -.5], [0, 0, 0]], [verde.map(v => v * .5), verde.map(v => v * .5), verde], [0, 1, 0], true); // o cabinho
  return m.pronta();
}
const TIPOS = {
  margarida: d => flor([{ n: d ? 12 : 7, r: 1, w: d ? .125 : .24, base: .05, ponta: .02, pe: .78, fim: 1 }], { r: .27, y: .1, cor: '#eeb21c' }, d),
  cinco: d => flor([{ n: 5, r: .96, w: .43, base: 0, ponta: .16, pe: .5, fim: 1, redonda: true }], { r: .13, y: .05, cor: '#f6e27a' }, d),
  cravo: d => flor(d ? [{ n: 9, r: .92, w: .26, base: 0, ponta: .05, pe: .5, fim: .9 }, { n: 8, r: .72, w: .24, base: .14, ponta: .34, pe: .55, fim: 1 }, { n: 6, r: .46, w: .2, base: .26, ponta: .58, pe: .6, fim: 1.08 }] : [{ n: 7, r: .92, w: .34, base: 0, ponta: .1, pe: .5, fim: .9 }, { n: 5, r: .55, w: .3, base: .15, ponta: .45, pe: .6, fim: 1.05 }], null, d),
};
// o tipo vem da cor pedida
const tipoDe = cor => { const h = {}; new THREE.Color(cor).getHSL(h, THREE.SRGBColorSpace); return h.l > .88 ? 'margarida' : h.h > .03 && h.h < .17 ? 'cravo' : 'cinco'; };

// o tufo de folhas, com raio e altura 1: folhas pontudas dobradas no meio, em voltas, das deitadas da beira às de pé no centro
function folhagem(detalhe) {
  const m = malha(), N = detalhe ? 96 : 34;
  for (let i = 0; i < N; i++) {
    const t = Math.sqrt((i + .5) / N), a = i * GIRO, ca = Math.cos(a), sa = Math.sin(a), d0 = t * .74, l = (detalhe ? .24 : .36) + .06 * (i % 3), w = (detalhe ? .068 : .13) + .012 * (i % 4), y0 = .82 * (1 - t * t) + .04, sobe = .5 * (1 - t) + .22;
    const em = (lado, k, alto) => [ca * (d0 + l * k) - sa * lado, y0 + sobe * alto, sa * (d0 + l * k) + ca * lado], n = [ca * t * .6, .85, sa * t * .6], claro = .82 + (i % 5) * .09;
    const pe = em(0, 0, 0), e = em(-w, .5, .85), f = em(w, .5, .85), meio = em(0, .55, .6), ponta = em(0, 1, .55), C = v => [v * claro, v * claro, v * claro * .92];
    m.tri([pe, e, meio], [C(.42), C(.9), C(.72)], n); m.tri([pe, meio, f], [C(.42), C(.72), C(.95)], n); m.tri([e, ponta, meio], [C(.9), C(1.15), C(.72)], n); m.tri([meio, ponta, f], [C(.72), C(1.15), C(.95)], n);
  }
  return m.pronta();
}

const material = solto => {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    iluminar(sh, false); sh.uniforms.vento = vento;
    sh.vertexShader = BRISA + sh.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\n  if (color.r > 1.9) vColor.rgb = color.rgb - vec3(2., 0., 0.); // o miolo e o cabinho têm cor própria')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${solto ? 'transformed *= 1. + smoothstep(6., 30., distance(cameraPosition, instanceMatrix[3].xyz)); // de longe, um pouco maiores: não cintilam' : ''}
      transformed += brisa(instanceMatrix[3].xyz, ${solto ? '.5' : '.07 * position.y'});`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // os dois lados com a mesma luz
  };
  mat.customProgramCacheKey = () => 'flores' + solto; return mat;
};

// touceiras: [x, y do chão, z, cor]; cores: a paleta das que nascem misturadas
export function porFlores(touceiras, cores, instancias, celular) {
  let s = 57; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, listas = { margarida: [], cinco: [], cravo: [] }, folhas = [], tom = new THREE.Color();
  for (const [x, y, z, cor] of touceiras) {
    const raio = .4 + r() * .12, alto = .19 + r() * .05; folhas.push([x, y, z, r() * 6.283, [raio, alto, raio], tom.set(['#5f9a3c', '#4f8a35', '#74a544'][Math.floor(r() * 3)]).getHex()]);
    for (let i = 0, n = celular ? 20 : 32; i < n; i++) {
      const t = Math.sqrt((i + r()) / n), a = i * GIRO + r() * .7, qual = r() < .86 ? cor : cores[Math.floor(r() * cores.length)], tipo = tipoDe(qual), tam = (tipo === 'cravo' ? .046 : .052) * (.8 + r() * .4);
      tom.set(qual).multiplyScalar(.86 + r() * .2);
      listas[tipo].push([x + Math.sin(a) * t * raio * .95, y + alto * (1.28 - .75 * t * t) + .03 + r() * .05, z + Math.cos(a) * t * raio * .95, a + (r() - .5) * 1.4, tam, tom.getHex()]);
    }
  }
  const petalas = material(true), malhas = [[instancias(folhagem(true), material(false), folhas, false), folhagem]];
  for (const [tipo, l] of Object.entries(listas)) if (l.length) malhas.push([instancias(TIPOS[tipo](true), petalas, l, false), TIPOS[tipo]]);
  for (const m of malhas) { m[0].name = 'flores'; m.push([m[1](false), m[0].geometry]); soOsVistos(m[0], m[2][0], 45); }
  aoMudar(() => { for (const [m, , jogo] of malhas) m.geometry = jogo[melhoria.flores.value]; });
}

// as folhas de uma moita podada em bola, de raio 1: cada uma nasce na casca e se abre para fora e um pouco para cima; as de baixo, mais escuras
function casca(detalhe) {
  const m = malha(), N = detalhe ? 210 : 64, l0 = detalhe ? .25 : .42, w0 = detalhe ? .085 : .16;
  for (let i = 0; i < N; i++) {
    const y = 1 - 1.5 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * GIRO, n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), sorte = Math.sin(i * 12.9898) * 43758.5453 % 1, torto = sorte * 2.6;
    const lado = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), sobe = new THREE.Vector3().crossVectors(n, lado); if (sobe.y < 0) sobe.negate();
    const vai = sobe.multiplyScalar(Math.cos(torto)).addScaledVector(lado, Math.sin(torto)).multiplyScalar(.8).addScaledVector(n, .62).normalize(), larga = new THREE.Vector3().crossVectors(vai, n).normalize();
    const l = l0 * (1 + sorte * .3), pe = n.clone().multiplyScalar(.84 + sorte * .05), em = (s, k, alto) => pe.clone().addScaledVector(vai, l * k).addScaledVector(larga, s).addScaledVector(n, alto).toArray();
    const claro = (.66 + .34 * (y + .5) / 1.5) * (.9 + (i % 5) * .06), C = v => [v * claro, v * claro, v * claro * .9], nor = [n.x, n.y * .8 + .35, n.z], p = em(0, 0, 0), e = em(-w0, .5, .03), d = em(w0, .5, .03), meio = em(0, .55, 0), ponta = em(0, 1, 0);
    m.tri([p, e, meio], [C(.5), C(.92), C(.72)], nor); m.tri([p, meio, d], [C(.5), C(.72), C(1)], nor); m.tri([e, ponta, meio], [C(.92), C(1.2), C(.72)], nor); m.tri([meio, ponta, d], [C(.72), C(1.2), C(1)], nor);
  }
  return m.pronta();
}
// podados: a lista das moitas redondas (praca.js), por cima do miolo escuro
export function porMoitas(podados, instancias) {
  if (!podados.length) return; const perto = casca(true), simples = casca(false), m = instancias(perto, material(false), podados, false); m.name = 'moitas'; soOsVistos(m, simples, 16);
  aoMudar(() => { m.geometry = melhoria.flores.value ? perto : simples; });
}
