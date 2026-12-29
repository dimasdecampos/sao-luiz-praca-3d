// Construções em 3D por cima do mapa inclinado: as igrejas históricas, os coretos e os trios elétricos dos blocos.
// O mapa (SVG) é inclinado com CSS (perspective + rotateX); aqui um canvas transparente do three.js desenha
// os modelos com uma câmera igual à perspectiva do CSS, então cada prédio fica em cima da própria planta.
import * as THREE from 'three';
import { fundir as juntar } from './leve.js';
import { brilho, iluminar } from './noite.js';
import { tira } from './tempo.js';
import { paredesEmRelevo } from './relevo.js';
import { materialDeTelha } from './telhados.js';
import { colunasDeFerro, maoFrancesa, pinturaLaranja, renda, ALTO_RENDA, LARGO_RENDA, GROSSURA } from './coreto-ferro.js';

const EXAGERO = 1.5; // altura um pouco exagerada para as construções aparecerem no mapa afastado

const mat = (cor, extra = {}) => new THREE.MeshLambertMaterial({ color: cor, flatShading: true, ...extra });
const caixa = (w, h, d, cor) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof cor === 'string' ? mat(cor) : cor);

// telhado de duas águas ao longo de x, com os oitões (triângulos das pontas) na cor da parede
function telhado(L, W, h, corTelha, corParede) {
  const g = new THREE.Group(), x = L / 2, z = W / 2;
  const agua = (lado) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-x, 0, lado * z, x, 0, lado * z, x, h, 0, -x, 0, lado * z, x, h, 0, -x, h, 0], 3));
    geo.computeVertexNormals();
    const p = geo.attributes.position, uv = [], queda = Math.hypot(z, h); for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 4, p.getY(i) / h * queda / 4); // 4 m por repetição
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return new THREE.Mesh(geo, materialDeTelha('laranja'));
  };
  const oitao = (px) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([px, 0, -z * .96, px, 0, z * .96, px, h * .96, 0], 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat(corParede, { side: THREE.DoubleSide }));
  };
  g.add(agua(1), agua(-1), oitao(x - .05), oitao(-x + .05));
  return g;
}

function torre(lado, alt, cor, detalhe) {
  const g = new THREE.Group();
  const corpo = caixa(lado, alt, lado, cor); corpo.position.y = alt / 2; g.add(corpo);
  for (const y of [alt * .62, alt - .4]) { const c = caixa(lado + .5, .7, lado + .5, '#ffffff'); c.position.y = y; g.add(c); } // cornijas
  const barra = caixa(lado + .2, 1, lado + .2, detalhe); barra.position.y = .5; g.add(barra);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = caixa(.45, alt, .45, detalhe); c.position.set(sx * lado / 2, alt / 2, sz * lado / 2); g.add(c); } // cunhais
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { // sineiras
    const s = caixa(lado * .38, lado * .6, .3, '#3b2a20'); s.position.set(Math.cos(rot) * (lado / 2 + .02), alt * .8, Math.sin(rot) * (lado / 2 + .02)); s.rotation.y = -rot + Math.PI / 2; g.add(s);
  }
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(lado * .74, lado * 1.3, 4), mat('#8a5a3c')); ponta.rotation.y = Math.PI / 4; ponta.position.y = alt + lado * .65; g.add(ponta);
  const cruzV = caixa(.25, 2.2, .25, '#5b4a3a'); cruzV.position.y = alt + lado * 1.3 + 1.1; g.add(cruzV);
  const cruzH = caixa(1.1, .25, .25, '#5b4a3a'); cruzH.position.y = alt + lado * 1.3 + 1.5; g.add(cruzH);
  return g;
}

// peça de fachada com o alto em arco (porta, janela ou nicho), de frente para +x; y0 é a base
function emArco(w, h, flecha, esp, cor) {
  const f = new THREE.Shape();
  f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h - flecha);
  f.absellipse(0, h - flecha, w / 2, flecha, 0, Math.PI, false);
  f.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(f, { depth: esp, bevelEnabled: false, curveSegments: 10 }); geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, mat(cor));
}

// Capela das Mercês, desenhada a partir de fotos: sem torre, fachada branca com cunhais azuis, frontão com a borda de telhas,
// porta em arco, duas janelas e um óculo, e à esquerda uma ala menor, com o sino num nicho, sob a continuação do telhado.
function merces(m) {
  const g = new THREE.Group(), L = m.comp, W = m.larg, AZUL = m.detalhe, BRANCO = m.cor, TELHA = '#a95535';
  const por = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  // z positivo = esquerda de quem olha a fachada
  const zD = -W / 2, zE = W / 2, zJ = zD + W * .67, zC = (zD + zJ) / 2;
  const hC = 7.4, hA = hC + (zJ - zC) * .4, hE = hC - (zE - zJ) * .4, F = L / 2;
  const perfil = new THREE.Shape([[zD, 0], [zD, hC], [zC, hA], [zJ, hC], [zE, hE], [zE, 0]].map(([z, y]) => new THREE.Vector2(-z, y)));
  const corpo = new THREE.ExtrudeGeometry(perfil, { depth: L, bevelEnabled: false }); corpo.rotateY(Math.PI / 2); corpo.translate(-F, 0, 0);
  g.add(new THREE.Mesh(corpo, mat(BRANCO)));
  // um trecho inclinado entre dois pontos (z, y) do perfil: telhado, moldura azul do frontão
  const aba = (z1, y1, z2, y2, comp, esp, x, cor, sobe) => {
    const o = caixa(comp, esp, Math.hypot(z2 - z1, y2 - y1), cor); por(o, x, (y1 + y2) / 2 + sobe, (z1 + z2) / 2); o.rotation.x = -Math.atan2(y2 - y1, z2 - z1);
  };
  const bordas = [[zD, hC, zC, hA], [zC, hA, zJ, hC], [zJ, hC, zE, hE]];
  bordas.forEach(([z1, y1, z2, y2], i) => {
    const beiral = i === 0 ? [zD - .6, y1 - .24] : [z1, y1], fim = i === 2 ? [zE + .6, y2 - .24] : [z2, y2];
    aba(...beiral, ...fim, L - .3, .22, -.15, TELHA, .16);
    aba(z1, y1, z2, y2, .4, .34, F + .1, AZUL, .05);
    const n = Math.round(Math.hypot(z2 - z1, y2 - y1) / .34); // fileira de telhas claras por cima da moldura
    for (let k = 0; k < n; k++) {
      const q = (k + .5) / n, t = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .55, 7), mat('#cfc9bf'));
      por(t, F + .1, y1 + (y2 - y1) * q + .32, z1 + (z2 - z1) * q).rotation.z = Math.PI / 2;
    }
  });
  // cunhais com base mais larga e os pináculos em cima
  for (const [z, h] of [[zD, hC], [zJ, hC], [zE, hE]]) {
    por(caixa(.42, h, .42, AZUL), F + .02, h / 2, z);
    por(caixa(.62, .9, .62, AZUL), F + .02, .45, z);
    por(new THREE.Mesh(new THREE.ConeGeometry(.3, .75, 4), mat(AZUL)), F + .05, h + .8, z).rotation.y = Math.PI / 4;
    por(caixa(.42, h, .42, AZUL), -F + .02, h / 2, z);
  }
  por(caixa(.12, 1.3, .12, '#33302c'), F + .1, hA + 1.05, zC); por(caixa(.12, .12, .75, '#33302c'), F + .1, hA + 1.35, zC); // cruz
  // porta
  por(emArco(2.2, 4, .55, .18, AZUL), F - .04, 0, zC);
  por(emArco(1.6, 3.65, .45, .06, '#231a15'), F + .13, 0, zC);
  // janelas do coro, com os caixilhos brancos
  for (const z of [zC - 1.2, zC + 1.2]) {
    por(emArco(1.25, 1.95, .32, .18, AZUL), F - .04, 4.45, z);
    por(emArco(.86, 1.6, .24, .05, '#4a6275'), F + .13, 4.63, z);
    for (const dz of [-.15, .15]) por(caixa(.04, 1.45, .06, '#f4f4f0'), F + .2, 5.38, z + dz);
    for (const y of [4.98, 5.34, 5.7]) por(caixa(.04, .06, .86, '#f4f4f0'), F + .2, y, z);
  }
  // óculo
  for (const [r, x, cor] of [[.36, .06, AZUL], [.22, .1, '#7d93a6']]) por(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .16, 16), mat(cor)), F + x, 6.98, zC).rotation.z = Math.PI / 2;
  // nicho do sino, na ala da esquerda
  const zS = (zJ + zE) / 2;
  por(emArco(1.15, 1.6, .5, .18, AZUL), F - .04, 4.05, zS);
  por(emArco(.74, 1.25, .37, .05, '#2a2420'), F + .13, 4.25, zS);
  por(new THREE.Mesh(new THREE.CylinderGeometry(.1, .26, .45, 10), mat('#9a7b3c')), F + .25, 4.75, zS);
  // laterais: barrado, beiral e janelas azuis
  for (const [z, lado] of [[zD, -1], [zE, 1]]) {
    por(caixa(L, .6, .12, AZUL), 0, .3, z + lado * .03);
    for (const x of [-L * .27, 0, L * .27]) { por(caixa(1.15, 1.9, .14, AZUL), x, 3.6, z + lado * .03); por(caixa(.78, 1.52, .06, '#4a6275'), x, 3.6, z + lado * .11); }
  }
  g.position.set(m.x, 0, m.y);
  g.rotation.y = Math.atan2(-m.uy, m.ux);
  return g;
}


// tira de uma peça sem índice as faces deitadas no chão (y = 0): no vão da porta elas ficavam na mesma altura do piso e piscavam
export function semSoleira(geo) {
  const p = geo.attributes.position, fica = []; for (let i = 0; i < p.count; i += 3) if (Math.max(Math.abs(p.getY(i)), Math.abs(p.getY(i + 1)), Math.abs(p.getY(i + 2))) > 1e-4) fica.push(i, i + 1, i + 2);
  for (const n in geo.attributes) { const a = geo.attributes[n], k = a.itemSize; geo.setAttribute(n, new THREE.Float32BufferAttribute(fica.flatMap(i => Array.from(a.array.subarray(i * k, i * k + k))), k)); }
  geo.clearGroups(); return geo;
}

// Igreja Matriz São Luís de Tolosa, a partir de fotos da fachada reconstruída: toda branca (molduras e pilastras brancas, Street View 2025), base cinza,
// porta e cinco janelas em arco, duas imagens em nichos, frontão com nicho entre volutas e duas torres com cúpula (relógio na da esquerda).
function matriz(m) {
  const g = new THREE.Group(), L = m.comp, W = m.larg, e = W / 19; // e: escala em relação à largura medida nas fotos
  const BRANCO = m.cor, CREME = m.detalhe, SOMBRA = '#e2e1dc', VIDRO = '#2d3532', MADEIRA = '#7a5638', PEDRA = '#77736d', F = L / 2;
  const H = 10.6, TOPO = 17.4, T = 4.1 * e; // cornija principal, cornija das torres, lado da torre
  const por = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  const bloco = (dx, dy, dz, cor, x, y, z) => por(caixa(dx, dy, dz, cor), x, y, z);
  const disco = (r, esp, cor, x, y, z, n = 14) => { const d = por(new THREE.Mesh(new THREE.CylinderGeometry(r, r, esp, n), mat(cor)), x, y, z); d.rotation.z = Math.PI / 2; return d; };
  // a frente e as laterais têm relevo (relevo.js): o maciço recua R, e a pele, com os vãos abertos, fica no lugar da parede. Medidas de quem olha de fora
  const R = .26, frente = { paredes: [], vaos: [] }, lados = { 1: { paredes: [], vaos: [] }, [-1]: { paredes: [], vaos: [] } };
  const vao = (pele, w, h, x, y, cor, barras, porta) => pele.vaos.push({ x, y, w, h, cor, larg: .21, sai: .12, corMoldura: CREME, barras, corBarras: porta ? '#4f3726' : CREME, peitoril: !porta });
  const arco = (w, h, x, y, z, miolo, giro = 0) => { // moldura creme com o vão dentro, virada para giro (0 = frente)
    const a = new THREE.Group(), fora = emArco(w + .42, h + .24, (w + .42) / 2, .14, CREME), dentro = emArco(w, h, w / 2, .06, miolo);
    dentro.position.x = .13; a.add(fora, dentro); a.rotation.y = giro; por(a, x, y, z);
  };
  const cruz = (x, y, z, h) => { bloco(.13, h, .13, '#5b5348', x, y + h / 2, z); bloco(.13, .13, h * .55, '#5b5348', x, y + h * .68, z); };
  const imagem = (x, y, z) => { por(new THREE.Mesh(new THREE.CylinderGeometry(.16, .3, 1.15, 7), mat('#cfc8b8')), x, y + .58, z); por(new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), mat('#cfc8b8')), x, y + 1.33, z); };

  // nave, telhado, base e cornija; a frente é uma parede à parte, com o vão da porta aberto (dá para entrar: igreja-dentro.js)
  const PW = 2.1 * e, PH = 4.3; // vão da porta
  // caixa sem a face +x (e sem a de cima: a da base de pedra apareceria lá dentro, por cima do piso)
  const semFrente = (w, h, d, cor, x, y, z, semTopo = false) => {
    const b = bloco(w, h, d, cor, x, y, z), i = [...b.geometry.index.array];
    b.geometry.setIndex(semTopo ? [...i.slice(6, 12), ...i.slice(18)] : i.slice(6)); return b;
  };
  semFrente(L, H, W - R * 2, BRANCO, 0, H / 2, 0);
  frente.paredes.push({ x0: -W / 2, x1: W / 2, y0: 0, y1: H, cor: BRANCO, cimalha: [H - .86, .25] }); frente.vaos.push({ x: 0, y: 0, w: PW, h: PH });
  for (const lado of [1, -1]) lados[lado].paredes.push({ x0: -F, x1: F, y0: 0, y1: H, cor: BRANCO, cimalha: [H - .25, .35] });
  const arcoForma = (w, h, f = new THREE.Path()) => { f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h - w / 2); f.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); f.lineTo(-w / 2, 0); return f; };
  const comVao = (esp, cor, x, y, contorno) => { // peça plana de frente para +x com o vão da porta
    contorno.holes.push(arcoForma(PW, PH));
    const geo = new THREE.ExtrudeGeometry(contorno, { depth: esp, bevelEnabled: false, curveSegments: 5 }); geo.rotateY(Math.PI / 2); semSoleira(geo); // 5: o three dobra nos arcos, e dá os 10 lados da pele (relevo.js)
    return por(new THREE.Mesh(geo, mat(cor)), x, y, 0);
  };
  { const f = new THREE.Shape(); f.moveTo(-W / 2, 0); f.lineTo(W / 2, 0); f.lineTo(W / 2, H); f.lineTo(-W / 2, H); f.lineTo(-W / 2, 0); comVao(.3, BRANCO, F - .6, 0, f); }
  comVao(.14, CREME, F - .02, 0, arcoForma(PW + .42, PH + .24, new THREE.Shape())); // moldura da porta
  const t = telhado(L - 1.2, W + .5, 3.5, '#a84d2c', BRANCO); por(t, -.7, H + .25, 0);
  const telha = materialDeTelha('laranja').clone(); // a luz da fachada não chega ao telhado: à noite, só o luar
  telha.onBeforeCompile = sh => { iluminar(sh); sh.fragmentShader = sh.fragmentShader.replace('* perto * noite * 1.45', '* 0.'); };
  for (const o of t.children) if (o.material.map) o.material = telha;
  bloco(.3, 1.05, W + .3, PEDRA, -F, .52, 0); // a base de pedra: atrás e dos lados, com a passagem da porta lateral
  const portaLado = L * .04, meiaPorta = .75 + .21;
  for (const lado of [1, -1]) for (const [a, b] of [[-F - .15, portaLado - meiaPorta], [portaLado + meiaPorta, F + .15]]) bloco(b - a, 1.05, .3, PEDRA, (a + b) / 2, .52, lado * W / 2);
  for (const lado of [1, -1]) { const a = PW / 2 + .21, b = (W + .3) / 2; bloco(.3, 1.05, b - a, PEDRA, F, .52, lado * (a + b) / 2); } // a base da frente, dos lados da porta
  bloco(L + .7, .5, W + .7, CREME, 0, H, 0);
  bloco(.3, .22, W + .2, CREME, F + .1, H - .75, 0);
  // pilastras da fachada, com o capitel
  for (const z of [-9.2, -6.1, -5.2, -2.5, 2.5, 5.2, 6.1, 9.2]) {
    bloco(.26, H - 1.3, .46 * e, SOMBRA, F + .1, (H - 1.3) / 2 + 1.05, z * e);
    bloco(.4, .34, .66 * e, CREME, F + .12, H - .5, z * e);
    bloco(.34, 1.1, .6 * e, PEDRA, F + .14, .55, z * e);
  }
  // janelas do coro e nichos com imagens
  vao(frente, 1.95 * e, 2.8, 0, 5.5, VIDRO, [[0, 0, .1, 2.79], [0, 1.35, 1.95 * e, .1]]);
  for (const z of [-7.45, -4, 4, 7.45]) vao(frente, 1.05 * e, 2.4, z * e, 5.5, VIDRO, [[0, 0, .08, 2.39]]);
  for (const z of [-4, 4]) { vao(frente, 1.05 * e, 2.3, z * e, 1.9, '#b9b2a2'); bloco(.5, .25, .72, CREME, F + .03, 2.02, z * e); imagem(F + .06, 2.15, z * e); }
  // laterais (Street View jul. 2025, R. da Floresta e R. Cônego Costa Bueno): duas fileiras de janelas em arco, uma porta e pilastras entre elas
  for (const lado of [1, -1]) {
    [-.38, -.24, -.1, .04, .18, .3].forEach((k, i) => {
      const pele = lados[lado], x = lado * L * k; vao(pele, 1.1, 2.4, x, 5.9, VIDRO);
      if (i === 3) vao(pele, 1.5, 3.1, x, .1, MADEIRA, [[0, 0, .05, 3.09]], true); else vao(pele, 1.1, 2.1, x, 1.75, VIDRO);
    });
    for (const k of [-.45, -.31, -.17, -.03, .11, .24, .36]) { bloco(.5, H - 1.3, .2, SOMBRA, L * k, (H - 1.3) / 2 + 1.05, lado * (W / 2 + .02)); bloco(.66, 1.1, .3, PEDRA, L * k, .55, lado * (W / 2 + .1)); }
  }

  // torres
  for (const lado of [1, -1]) {
    const z = lado * (W / 2 - T / 2), x = F - T / 2;
    bloco(T - R, TOPO - H, T - R, BRANCO, x - R / 2, (H + TOPO) / 2, z - lado * R / 2);
    frente.paredes.push({ x0: -z - T / 2, x1: -z + T / 2, y0: H, y1: TOPO, cor: BRANCO, cimalha: [TOPO - .22, .35] }); lados[lado].paredes.push({ x0: lado * x - T / 2, x1: lado * x + T / 2, y0: H, y1: TOPO, cor: BRANCO, cimalha: [TOPO - .22, .35] });
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bloco(.42, TOPO - H, .42, SOMBRA, x + sx * (T / 2 - .12), (H + TOPO) / 2, z + sz * (T / 2 - .12));
    bloco(T + .7, .45, T + .7, CREME, x, TOPO, z);
    vao(frente, 1.15, 2.2, -z, 13.5, MADEIRA); vao(lados[lado], 1.15, 2.2, lado * x, 13.5, MADEIRA); // sineiras da frente e de fora
    arco(1.15, 2.2, x - T / 2 + .02, 13.5, z, MADEIRA, Math.PI);                   // de trás
    por(new THREE.Mesh(new THREE.CylinderGeometry(T * .36, T * .4, .55, 8), mat(SOMBRA)), x, TOPO + .5, z);
    por(new THREE.Mesh(new THREE.SphereGeometry(T * .35, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat('#c4bcaa')), x, TOPO + .75, z);
    por(new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, 1, 8), mat(BRANCO)), x, TOPO + 2.55, z);
    por(new THREE.Mesh(new THREE.ConeGeometry(.52, .6, 8), mat('#c4bcaa')), x, TOPO + 3.35, z);
    cruz(x, TOPO + 3.6, z, 1.7);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) por(new THREE.Mesh(new THREE.ConeGeometry(.2, .75, 6), mat(CREME)), x + sx * T / 2, TOPO + .6, z + sz * T / 2);
  }
  // relógio na torre da esquerda de quem olha
  const zr = W / 2 - T / 2;
  disco(.68, .14, CREME, F + .05, 12.15, zr); disco(.52, .18, '#fdfcf8', F + .07, 12.15, zr);
  bloco(.05, .4, .07, '#33302c', F + .18, 12.32, zr); bloco(.05, .07, .3, '#33302c', F + .18, 12.15, zr - .12);

  // corpo central acima da cornija: nicho, volutas e frontão triangular
  const LC = 5 * e, HC = 14.9;
  bloco(1.1 - R, HC - H, LC, BRANCO, F - .55 - R / 2, (H + HC) / 2, 0); frente.paredes.push({ x0: -LC / 2, x1: LC / 2, y0: H, y1: HC, cor: BRANCO, cimalha: [HC - .18, .15], quinas: true });
  for (const z of [-LC / 2 + .22, LC / 2 - .22]) bloco(.28, HC - H, .42, SOMBRA, F + .08, (H + HC) / 2, z);
  bloco(1.4, .36, LC + .6, CREME, F - .55, HC, 0);
  const triangulo = (w, h, esp, cor, x, y) => {
    const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const geo = new THREE.ExtrudeGeometry(f, { depth: esp, bevelEnabled: false }); geo.rotateY(Math.PI / 2);
    por(new THREE.Mesh(geo, mat(cor)), x, y, 0);
  };
  triangulo(LC + .7, 2.05, 1.2, CREME, F - 1, HC + .16);
  triangulo(LC - .5, 1.45, .12, BRANCO, F + .18, HC + .36);
  cruz(F - .4, HC + 2.15, 0, 1.35);
  vao(frente, 1.2, 2.2, 0, 11.75, '#b9b2a2'); bloco(.5, .25, .72, CREME, F + .03, 11.87, 0); imagem(F + .06, 12, 0);
  const fim = W / 2 - T;
  for (const lado of [1, -1]) {
    const f = new THREE.Shape(); // voluta: sobe em curva da torre até o corpo central
    f.moveTo(LC / 2, 0); f.lineTo(fim, 0); f.lineTo(fim, .75); f.quadraticCurveTo(LC / 2 + .5, .7, LC / 2, 2.9); f.lineTo(LC / 2, 0);
    const geo = new THREE.ExtrudeGeometry(f, { depth: .55, bevelEnabled: false, curveSegments: 8 }); geo.rotateY(Math.PI / 2);
    const v = por(new THREE.Mesh(geo, mat(BRANCO)), F - .5, H + .25, 0);
    if (lado > 0) v.geometry.rotateY(Math.PI), v.geometry.translate(.55, 0, 0);
    disco(.42, .22, CREME, F + .1, H + .85, lado * (fim - .35), 10);
    disco(.3, .22, CREME, F + .1, H + 2.7, lado * (LC / 2 + .2), 10);
  }

  // marcas do tempo e sombra das cornijas, rentes às paredes
  for (const lado of [1, -1]) {
    // a umidade do pé da parede, que para embaixo de cada vão: senão ficaria no ar, na frente dele
    const pe = (x0, x1, y0, h, salto, vaos, onde) => {
      let x = x0; const parte = (a, b, topo) => { if (b - a > .02 && topo > .02) { const o = tira(b - a, topo, false, salto + (a - x0) / 8), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * topo / h); onde(o, (a + b) / 2, y0 + topo / 2); } };
      for (const [c, w, y] of vaos.sort((p, q) => p[0] - q[0])) { parte(x, c - w / 2, h); parte(c - w / 2, c + w / 2, Math.min(h, y - y0)); x = c + w / 2; } parte(x, x1, h);
    };
    const a = PW / 2 + .4, b = W / 2, baixos = p => p.vaos.filter(v => v.y < 3 && v.cor).map(v => [v.x, v.w + .42, v.y]);
    pe(lado > 0 ? a : -b, lado > 0 ? b : -a, 1.05, 1.5, lado, baixos(frente).filter(v => v[0] * lado > 0), (o, x, y) => { por(o, F + .02, y, -x).rotation.y = Math.PI / 2; });
    pe(-F, F, 1.05, 2, lado * 2, baixos(lados[lado]), (o, x, y) => { por(o, lado * x, y, lado * (W / 2 + .02)).rotation.y = lado > 0 ? 0 : Math.PI; });
    por(tira(L, 1.3, true, lado * 3), 0, H - .9, lado * (W / 2 + .02)).rotation.y = lado > 0 ? 0 : Math.PI;
    por(tira(T, .8, true, lado * 4), F + .02, TOPO - .62, lado * (W / 2 - T / 2)).rotation.y = Math.PI / 2; por(tira(T, .8, false, lado * 5), F + .02, H + .65, lado * (W / 2 - T / 2)).rotation.y = Math.PI / 2;
  }
  por(tira(W, 1.1, true), F + .02, H - 1.4, 0).rotation.y = Math.PI / 2; por(tira(LC, .8, true, 6), F + .02, HC - .58, 0).rotation.y = Math.PI / 2;

  juntar(g);
  for (const [pele, x, z, giro] of [[frente, F, 0, Math.PI / 2], [lados[1], 0, W / 2, 0], [lados[-1], 0, -W / 2, Math.PI]]) por(paredesEmRelevo(pele), x, 0, z).rotation.y = giro;
  // as duas folhas da porta, de madeira avermelhada (Street View), presas nos lados do vão: abrem para dentro
  // g.userData.porta(t): t = 0 fechada, 1 aberta
  const folha = new THREE.Shape(), r = PW / 2;
  folha.moveTo(0, 0); folha.lineTo(r - .01, 0); // de 0 (dobradiça) até o meio do vão; o alto acompanha o arco
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; folha.lineTo(Math.min(r - .01, r - Math.sin(a) * r), PH - r + Math.cos(a) * r); }
  folha.lineTo(0, 0);
  const geoFolha = new THREE.ExtrudeGeometry(folha, { depth: .1, bevelEnabled: false }); geoFolha.rotateY(-Math.PI / 2);
  const madeira = mat('#7a3b24', { side: THREE.DoubleSide }), friso = mat('#5e2c1a', { side: THREE.DoubleSide });
  const folhas = [-1, 1].map(s => {
    const eixo = new THREE.Group(); eixo.position.set(F - .22, .015, s * r); // um dedo acima do piso
    const f = new THREE.Mesh(geoFolha, madeira); f.scale.z = -s; eixo.add(f);
    for (const y of [1.1, 2.6]) { const p = caixa(.03, 1.1, r * .62, friso); p.position.set(.01, y, -s * r * .5); eixo.add(p); } // almofadas
    g.add(eixo); return { eixo, s };
  });
  g.userData.porta = t => { for (const { eixo, s } of folhas) eixo.rotation.y = s * t * 1.75; };
  g.position.set(m.x, 0, m.y);
  g.rotation.y = Math.atan2(-m.uy, m.ux);
  return g;
}

// Igreja de Nossa Senhora do Rosário, a partir de fotos: neogótica, azul bem claro com molduras brancas, torre central com
// agulha dourada cercada de pináculos, grande janela em arco sobre o portal com frontão e janelas com rosácea nas laterais.
function rosario(m) {
  const g = new THREE.Group(), L = m.comp, W = m.larg, e = W / 10.1;
  const AZUL = m.cor, BRANCO = m.detalhe, OURO = '#c7a04c', VIDRO = '#2c3a48', VIDRO_CLARO = '#90a8bd', MADEIRA = '#4a3022', CINZA = '#77767a', F = L / 2;
  const HL = 7.5, HC = 10, LC = 4.9 * e; // altura das alas, ombros e largura do corpo central
  const por = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  const bloco = (dx, dy, dz, cor, x, y, z) => por(caixa(dx, dy, dz, cor), x, y, z);
  const arco = (w, h, x, y, z, miolo, giro = 0, borda = .22) => {
    const a = new THREE.Group(), fora = emArco(w + borda * 2, h + borda, (w + borda * 2) / 2, .14, BRANCO), dentro = emArco(w, h, w / 2, .06, miolo);
    dentro.position.x = .13; a.add(fora, dentro); a.rotation.y = giro; por(a, x, y, z);
  };
  const aro = (r, x, y, z) => por(new THREE.Mesh(new THREE.TorusGeometry(r, .07, 5, 14), mat(BRANCO)), x, y, z).rotation.y = Math.PI / 2;
  const triangulo = (w, h, esp, cor, x, y, z = 0, giro = 0) => {
    const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const geo = new THREE.ExtrudeGeometry(f, { depth: esp, bevelEnabled: false }); geo.rotateY(Math.PI / 2); geo.translate(-esp / 2, 0, 0);
    por(new THREE.Mesh(geo, mat(cor)), x, y, z).rotation.y = giro;
  };
  // linha inclinada de (z1, y1) a (z2, y2) na fachada
  const friso = (x, z1, y1, z2, y2, esp, cor) => { por(caixa(.28, esp, Math.hypot(z2 - z1, y2 - y1), cor), x, (y1 + y2) / 2, (z1 + z2) / 2).rotation.x = -Math.atan2(y2 - y1, z2 - z1); };
  const cone = (r, h, lados, cor, x, y, z) => por(new THREE.Mesh(new THREE.ConeGeometry(r, h, lados), mat(cor)), x, y + h / 2, z);
  // pináculo: fuste, capitel e ponta dourada
  const pinaculo = (x, y, z, lado, fuste, ponta) => {
    bloco(lado, fuste, lado, BRANCO, x, y + fuste / 2, z);
    bloco(lado * .5, fuste * .6, lado + .04, AZUL, x, y + fuste * .45, z);
    bloco(lado + .22, .18, lado + .22, BRANCO, x, y + fuste, z);
    cone(lado * .58, ponta, 6, OURO, x, y + fuste, z);
    por(new THREE.Mesh(new THREE.SphereGeometry(lado * .16, 6, 5), mat(OURO)), x, y + fuste + ponta, z);
  };

  // nave e telhado
  bloco(L, HL, W, AZUL, 0, HL / 2, 0);
  por(telhado(L - 1.4, W - .2, 2.7, '#a3543a', AZUL), -.8, HL + .15, 0);
  bloco(L + .3, .8, W + .3, CINZA, 0, .4, 0);
  bloco(L + .5, .3, W + .5, BRANCO, 0, HL, 0);
  // alas da fachada: cunhais, platibanda, janela com rosácea e pináculo no canto
  for (const lado of [1, -1]) {
    const zc = lado * (W / 2 - .25), zj = lado * (LC / 2 + W / 2) / 2;
    bloco(.4, HL, .55, BRANCO, F + .08, HL / 2, zc);
    bloco(.34, .22, (W - LC) / 2, CINZA, F + .05, HL + .5, zj);
    for (let k = -1; k <= 1; k++) triangulo(.55, .45, .2, BRANCO, F + .12, HL - .65, zj + k * .65);
    arco(1.35 * e, 3.5, F - .02, 1.3, zj, VIDRO_CLARO);
    aro(.47 * e, F + .22, 3.95, zj); aro(.17 * e, F + .22, 3.95, zj);
    bloco(.05, 2.2, .08, BRANCO, F + .2, 2.4, zj); bloco(.05, .08, 1.35 * e, BRANCO, F + .2, 3.35, zj);
    pinaculo(F - .15, HL, zc, .72, 1.45, 1.4);
    for (const x of [-L * .28, -L * .07, L * .14, L * .33]) arco(1.05, 3.3, x, 2, lado * (W / 2 - .02), VIDRO, -lado * Math.PI / 2, .16);
  }
  // corpo central, um pouco saliente, com a empena
  bloco(1.3, HC, LC, AZUL, F - .35, HC / 2, 0);
  const FC = F + .3, HA = 12.3;
  triangulo(LC, HA - HC, 1.3, AZUL, F - .35, HC);
  for (const lado of [1, -1]) {
    friso(FC + .06, lado * (LC / 2 + .15), HC - .05, 0, HA + .08, .24, BRANCO);
    for (let k = 1; k < 6; k++) bloco(.12, .3, .14, BRANCO, FC + .06, HC - .38 + (HA - HC) * k / 6, lado * (LC / 2) * (1 - k / 6));
    bloco(.5, HC, .5, BRANCO, FC, HC / 2, lado * (LC / 2 - .05));
    pinaculo(FC - .05, HC, lado * (LC / 2 - .05), .78, 1.75, 1.75);
  }
  // grande janela em arco com a rosácea
  arco(2.25 * e, 4.1, FC - .02, 5.35, 0, VIDRO, 0, .3);
  aro(.66 * e, FC + .22, 8.1, 0); aro(.24 * e, FC + .22, 8.1, 0);
  for (const z of [-.42, .42]) bloco(.05, 2.1, .07, '#8394a3', FC + .19, 6.4, z * e);
  // portal: arco, tímpano dourado, porta e frontão
  arco(2.2 * e, 3.75, FC + .12, 0, 0, '#9b7440', 0, .34);
  bloco(.08, 2.6, 1.9 * e, MADEIRA, FC + .33, 1.3, 0);
  for (const lado of [1, -1]) {
    friso(FC + .4, lado * 1.75 * e, 3.55, 0, 5.75, .2, BRANCO);
    bloco(.4, 3.9, .32, BRANCO, FC + .2, 1.95, lado * 1.65 * e);
    cone(.17, .8, 6, OURO, FC + .2, 3.9, lado * 1.65 * e);
  }
  cone(.2, .55, 6, OURO, FC + .4, 5.75, 0);

  // torre central: sineiras, empenas em cada face, quatro pináculos e a agulha dourada
  const T = 2.75 * e, xt = FC - T / 2 - .15, TOPO = 15.3;
  bloco(T, TOPO - HC, T, AZUL, xt, (HC + TOPO) / 2, 0);
  bloco(T + .35, .26, T + .35, BRANCO, xt, 12.35, 0);
  bloco(T + .3, .22, T + .3, BRANCO, xt, TOPO, 0);
  for (const [dx, dz, giro] of [[1, 0, 0], [0, 1, -Math.PI / 2], [0, -1, Math.PI / 2], [-1, 0, Math.PI]]) {
    arco(.85, 2.3, xt + dx * (T / 2 - .02), 12.6, dz * (T / 2 - .02), VIDRO, giro, .16);
    triangulo(T, 1.45, .2, BRANCO, xt + dx * T / 2, TOPO, dz * T / 2, giro);
  }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    bloco(.34, TOPO - HC, .34, BRANCO, xt + sx * T / 2, (HC + TOPO) / 2, sz * T / 2);
    pinaculo(xt + sx * T / 2, TOPO, sz * T / 2, .46, .75, 1.15);
  }
  cone(T * .43, 5.4, 8, OURO, xt, TOPO + .1, 0);
  por(new THREE.Mesh(new THREE.CylinderGeometry(T * .24, T * .27, .28, 8), mat(OURO)), xt, 17.6, 0);
  por(new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), mat(OURO)), xt, 20.9, 0);
  bloco(.13, 1.5, .13, '#4f473c', xt, 21.75, 0); bloco(.13, .13, .8, '#4f473c', xt, 21.95, 0);

  juntar(g);
  g.position.set(m.x, 0, m.y);
  g.rotation.y = Math.atan2(-m.uy, m.ux);
  return g;
}

export function igreja(m) {
  if (/ros[aá]rio/i.test(m.nome)) return rosario(m);
  if (/matriz/i.test(m.nome)) return matriz(m);
  if (/merc[eê]s/i.test(m.nome)) return merces(m);
  const g = new THREE.Group(), L = m.comp, W = m.larg, h = m.altura, cor = m.cor, det = m.detalhe;
  const nave = caixa(L, h, W, cor); nave.position.y = h / 2; g.add(nave);
  const barrado = caixa(L + .2, 1.1, W + .2, det); barrado.position.y = .55; g.add(barrado);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = caixa(.6, h, .6, det); c.position.set(sx * L / 2, h / 2, sz * W / 2); g.add(c); }
  const cimalha = caixa(L + .6, .6, W + .6, '#ffffff'); cimalha.position.y = h; g.add(cimalha);
  const t = telhado(L + 1, W + 1.2, Math.min(W * .38, 6), '#a84d2c', cor); t.position.y = h + .3; g.add(t);
  // fachada (+x): porta, janelas do coro e frontão
  const porta = caixa(.3, Math.min(5, h * .45), Math.min(3, W * .2), '#5a3a26'); porta.position.set(L / 2 + .05, Math.min(5, h * .45) / 2, 0); g.add(porta);
  for (const z of [-W * .22, W * .22]) { const j = caixa(.3, 2.2, 1.3, '#3b5a78'); j.position.set(L / 2 + .05, h * .7, z); g.add(j); }
  for (let i = -2; i <= 2; i++) for (const lado of [1, -1]) { const j = caixa(1.2, 2.4, .3, '#3b5a78'); j.position.set(i * L / 6, h * .6, lado * (W / 2 + .05)); g.add(j); } // janelas laterais
  const ts = Math.max(3.2, Math.min(W * .26, 5));
  if (m.torres === 2) for (const lado of [1, -1]) { const tw = torre(ts, m.alturaTorre, cor, det); tw.position.set(L / 2 - ts / 2, 0, lado * (W / 2 - ts / 2)); g.add(tw); }
  else { const tw = torre(ts, m.alturaTorre, cor, det); tw.position.set(L / 2 + ts * .2, 0, 0); g.add(tw); }
  g.position.set(m.x, 0, m.y);
  g.rotation.y = Math.atan2(-m.uy, m.ux);
  return g;
}

// Coretos da praça, desenhados a partir de fotos. O Elpídio dos Santos é oitavado, com base alta de pedra, escadaria em
// meia-lua, colunas azuis com anéis laranja, grade e rendilhado claros e lanternas; o Coretinho é sextavado, amarelo e azul.
// giro: para onde ficam os degraus (os do grande, de frente para a alameda que vai à Matriz, a 23°: ver EIXO em praca.js)
const ELPIDIO = { lados: 8, base: 1.65, colunas: 4, telhado: 1.75, giro: -23 * Math.PI / 180, lanternas: true,
  pedra: '#928b7d', pedras: ['#a39b8b', '#857e72', '#9b9283'], anel: '#dd652b', grade: '#f2ead6', corrimao: '#f2ead6', renda: '#f2ead6', beiral: '#f4ecd6', ponta: '#c8472b', forro: '#7e93ad',
  telhas: ['#e3ddce', '#e3ddce', '#cfc7b5'], simples: true, metal: '#b5a77c' }; // metal: a grade de ferro; com ela, o piso de tábuas e as colunas azuis até o chão (foto de dentro do coreto)
const CORETINHO = { lados: 6, base: 1.1, colunas: 3.3, telhado: 1.5, giro: Math.PI / 2, lanternas: false,
  pedra: '#625e59', pedras: ['#716c66', '#55524e', '#68635d'], coluna: '#e9ae1c', anel: '#e9ae1c', grade: '#e9ae1c', corrimao: '#25489a', renda: '#25489a', beiral: '#f5f4ee', ponta: '#8f918f', forro: '#4d5f86',
  telhas: ['#c9c9c3', '#d8d7d1', '#a9a9a3'] };

// assoalho de tábuas corridas (12 cm), gastas pelo tempo: 4,8 m x 1,92 m que se repetem, com as emendas desencontradas, veios e pregos
function assoalho() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const p = c.getContext('2d'), cores = ['#8f8070', '#84766a', '#998a78', '#7b6d5f', '#a09281', '#8a7a68'];
  let s = 7; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647; // sempre o mesmo desenho
  for (let l = 0; l < 16; l++) {
    const y = l * 32, emenda = 60 + sorte() * 440;
    for (const [x0, x1] of [[emenda, emenda + 512], [emenda + 512, emenda + 1024]]) for (const d of [0, -1024]) { // a que passa da borda volta do outro lado
      const cor = cores[(l * 5 + (x0 === emenda ? 0 : 2)) % 6];
      p.fillStyle = cor; p.fillRect(x0 + d, y, x1 - x0, 32);
      p.fillStyle = '#40362d'; p.fillRect(x0 + d - 1, y, 2, 32);
      for (const px of [x0 + 7, x1 - 9]) for (const py of [8, 22]) p.fillRect(px + d, y + py, 2, 2);
    }
    for (let k = 0; k < 9; k++) { p.fillStyle = k % 3 ? 'rgba(50,38,28,.15)' : 'rgba(255,240,215,.13)'; const x = sorte() * 1024, w = 80 + sorte() * 300, yy = y + 3 + sorte() * 26; for (const d of [0, -1024]) p.fillRect(x + d, yy, w, 1.2); }
    p.fillStyle = '#40362d'; p.fillRect(0, y, 1024, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

// a parede da base: pedras miúdas de granito em fiadas desencontradas, como nas fotos; 2,4 m x 1,2 m que se repetem
function granito() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const p = c.getContext('2d'), cores = ['#a39c8e', '#938c7f', '#aea698', '#898378', '#9c9689', '#b5ad9c'];
  let s = 11; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  p.fillStyle = '#6b665d'; p.fillRect(0, 0, 1024, 512);
  for (let l = 0; l < 8; l++) {
    const ini = sorte() * 150; let x = ini;
    while (x < ini + 1024) {
      let w = 110 + sorte() * 130; if (ini + 1024 - x - w < 90) w = ini + 1024 - x;
      const cor = cores[Math.floor(sorte() * 6)];
      for (const d of [0, -1024]) { p.fillStyle = cor; p.fillRect(x + d + 2, l * 64 + 2, w - 4, 60); p.fillStyle = 'rgba(255,250,235,.16)'; p.fillRect(x + d + 2, l * 64 + 2, w - 4, 4); p.fillStyle = 'rgba(30,25,20,.16)'; p.fillRect(x + d + 2, l * 64 + 56, w - 4, 6); }
      x += w;
    }
  }
  for (let k = 0; k < 5000; k++) { p.fillStyle = k % 2 ? 'rgba(40,36,30,.13)' : 'rgba(255,250,238,.13)'; const t = 2 + sorte() * 5; p.fillRect(sorte() * 1024, sorte() * 512, t, t * .7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t });
}

// o granito cinza dos degraus: salpicado, com as emendas das pedras no espelho; 1,2 m que se repetem
function pedraDegrau(cor, emendas) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const p = c.getContext('2d'); let s = emendas ? 17 : 29; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  p.fillStyle = cor; p.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { p.fillStyle = k % 2 ? 'rgba(30,28,26,.2)' : 'rgba(255,252,245,.16)'; const t = 1 + sorte() * 3; p.fillRect(sorte() * 256, sorte() * 256, t, t); }
  if (emendas) for (const x of [40, 150]) { p.fillStyle = 'rgba(35,32,28,.5)'; p.fillRect(x, 0, 2, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: t });
}

// a grade de ferro: barras com arcos nas pontas entre duas faixas de argolas, desenhada num trecho de 48 cm que se repete (o resto é vazado)
function gradil(cor) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; // 48 cm x 96 cm
  const p = c.getContext('2d'); p.strokeStyle = p.fillStyle = cor;
  p.globalAlpha = .012; p.fillRect(0, 0, 256, 512); p.globalAlpha = 1; // o vazado já na cor do ferro: sem isso, de longe a beirada escurecia
  for (const y of [6, 78, 434, 506]) p.fillRect(0, y - 6, 256, 12);
  for (let k = 0; k <= 4; k++) for (const y of [42, 470]) { p.lineWidth = 12; p.beginPath(); p.ellipse(k * 64 + 32, y, 23, 26, 0, 0, 7); p.stroke(); p.fillRect(k * 64 - 4, y - 5, 8, 10); }
  for (let k = 0; k < 4; k++) {
    p.fillRect(k * 64 + 24, 84, 16, 346);
    p.lineWidth = 12; for (const [y, a] of [[116, Math.PI], [396, 0]]) { p.beginPath(); p.arc(k * 64 + 64, y, 32, a, a + Math.PI); p.stroke(); p.beginPath(); p.arc(k * 64, y, 32, a, a + Math.PI); p.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .05, side: THREE.DoubleSide }); // de beirada suave: cortada no alphaTest, tremia no celular
}

// a pintura do forro, vista de baixo: o sol de raios laranja e amarelos no meio do octógono e, nos panos inclinados, frisos paralelos
// aos lados. As medidas são frações do raio do coreto; o desenho vai até FORRO dele
const FORRO = 1.12, FORRO_MEIO = .66; // FORRO_MEIO: o octógono plano do centro
function pintarForro(N) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const p = c.getContext('2d'), e = 512 / FORRO, a = Math.PI / N, CEU = '#86bdd2', AZUL = '#1f3f8c', LARANJA = '#fb5a12', AMARELO = '#ffc010';
  p.fillStyle = CEU; p.fillRect(0, 0, 1024, 1024); p.translate(512, 512); p.scale(e, e);
  const lados = r => { p.beginPath(); for (let i = 0; i < N; i++) p.lineTo(Math.cos(a + i * a * 2) * r, Math.sin(a + i * a * 2) * r); p.closePath(); };
  const disco = (r, cor, x = 0, y = 0) => { p.fillStyle = cor; p.beginPath(); p.arc(x, y, r, 0, 7); p.fill(); };
  p.lineWidth = .011; for (let k = 1; k < 11; k++) { p.strokeStyle = k % 2 ? LARANJA : AMARELO; lados(FORRO_MEIO + k * .043); p.stroke(); }
  p.strokeStyle = AZUL; p.lineWidth = .02; lados(FORRO_MEIO); p.stroke();
  for (let i = 0; i < N; i++) { const x = Math.cos(a + i * a * 2), y = Math.sin(a + i * a * 2); p.beginPath(); p.moveTo(x * FORRO_MEIO, y * FORRO_MEIO); p.lineTo(x * 1.2, y * 1.2); p.stroke(); disco(.032, LARANJA, x * .598, y * .598); disco(.023, '#f3ead6', x * .598, y * .598); disco(.016, '#8d8371', x * .598, y * .598); }
  disco(.54, AZUL); p.strokeStyle = LARANJA; p.lineWidth = .009; p.setLineDash([.012, .012]); p.beginPath(); p.arc(0, 0, .53, 0, 7); p.stroke(); p.setLineDash([]);
  disco(.518, CEU);
  for (let k = 0; k < 64; k++) { const g = k * Math.PI / 32, m = .036; p.fillStyle = k % 2 ? LARANJA : AMARELO; p.beginPath(); p.moveTo(0, 0); p.arc(0, 0, .514, g - m, g + m); p.fill(); }
  disco(.085, AZUL); disco(.066, CEU); disco(.054, AZUL); disco(.03, '#f3ead6');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return brilho(new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t }), .85, .8); // um pouco de luz própria: virado para baixo, ficaria escuro
}

export function coreto(m) {
  const E = /coretinho/i.test(m.nome) ? CORETINHO : ELPIDIO, R = m.raio, N = E.lados, meio = Math.PI / N;
  const g = new THREE.Group();
  const por = (pai, o, x, y, z) => { o.position.set(x, y, z); pai.add(o); return o; };
  const cil = (r1, r2, h, c, n = 8) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), typeof c === 'string' ? mat(c) : c);
  // prisma com os lados do coreto; um lado fica virado para +x, onde estão os degraus. y é a base
  const prisma = (r1, r2, h, cor, y, aberto = false) => por(g, new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, N, 1, aberto, Math.PI / 2 - meio), mat(cor)), 0, y + h / 2, 0);
  const vertice = (i, r, y) => new THREE.Vector3(Math.cos(meio + i * meio * 2) * r, y, Math.sin(meio + i * meio * 2) * r);
  // um grupo por lado: dentro dele x aponta para fora (a face fica em x = ap) e z corre ao longo da face
  const faces = (r, fazer) => { for (let i = 0; i < N; i++) { const f = new THREE.Group(); f.rotation.y = -i * meio * 2; g.add(f); fazer(f, r * Math.cos(meio), 2 * r * Math.sin(meio), i); } };
  const vara = (a, b, r, cor) => { const d = b.clone().sub(a), o = cil(r, r, d.length(), cor, 5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); por(g, o, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };

  // base de pedra: rodapé, blocos em fiadas desencontradas, medalhões e a cornija do piso
  const HB = E.base, fiadas = Math.round(HB / .45), alt = HB / fiadas;
  if (!E.metal) prisma(R * 1.035, R * 1.045, .28, E.pedras[1], 0);
  prisma(R * .985, R * .985, HB, E.pedra, 0);
  faces(R * .985, (f, ap, s, i) => {
    if (!E.metal) for (let l = 0; l < fiadas; l++) {
      const n = 4, passo = s / n;
      for (let k = 0; k <= n; k++) {
        const z0 = Math.max(-s / 2 + .04, -s / 2 + (k - (l % 2) / 2) * passo), z1 = Math.min(s / 2 - .04, -s / 2 + (k + 1 - (l % 2) / 2) * passo);
        if (z1 - z0 > .15) por(f, caixa(.08, alt - .07, z1 - z0 - .07, E.pedras[(i + k * 2 + l) % 3]), ap + .01, alt * (l + .5), (z0 + z1) / 2);
      }
    }
    if (E.metal) { // rosácea de respiro: moldura oitavada de pedra e a roda de seis raios, com o fundo escuro
      if (!i) return;
      for (const [r, x, cor, n] of [[.34, .05, '#8d8678', 8], [.25, .07, '#a79f90', 16], [.19, .08, '#2b2824', 16], [.06, .11, '#a79f90', 8]]) por(f, cil(r, r, .1, cor, n), ap + x, HB * .38, 0).rotation.z = Math.PI / 2;
      for (let k = 0; k < 3; k++) por(f, caixa(.04, .4, .05, '#a79f90'), ap + .125, HB * .38, 0).rotation.x = k * Math.PI / 3;
      if (i === 6) for (const [x, z] of [[ap + 1, -s / 2], [ap + 1, 0], [ap + 1, s / 2]]) por(f, caixa(.12, 1.2, .12, E.grade), x, .6, z); // cerquinha clara (gradil no fim)
      return;
    }
    if (i) for (const [r, x, cor] of [[.4, .07, '#b9b09e'], [.25, .1, '#6f685c'], [.09, .13, '#b9b09e']]) por(f, cil(r, r, .1, cor, 6), ap + x, HB * .48, 0).rotation.z = Math.PI / 2;
  });
  if (E.metal) prisma(R * .99, R * .99, .16, '#a9a294', HB - .005); // sem beiral: a parede sobe reta até o piso
  else prisma(R * 1.05, R * 1.02, .22, '#bdb5a4', HB - .1);
  prisma(R * .97, R * .97, .08, E.metal ? '#5f5347' : '#d9c7a4', HB + .08);
  const PISO = HB + .16;

  // escadaria em meia-lua
  const degraus = Math.round(PISO / .31), apoio = R * .985 * Math.cos(meio) - .02; // entra 2 cm na parede da base (.985): sem isso ficava um vão atrás dos degraus
  // a do Elpídio (fotos do usuário): o último degrau para um espelho abaixo do piso, e a pedra não tem beirada sobrando
  if (E.metal) {
    const espelho = pedraDegrau('#827f7a', true), piso = pedraDegrau('#97938c', false), h = PISO / (degraus + 1);
    for (let k = 0; k < degraus; k++) {
      const r = R * .19 + (degraus - 1 - k) * .36, frente = new THREE.CylinderGeometry(r, r, h, 36, 1, true, 0, Math.PI), cima = new THREE.CircleGeometry(r, 36, -Math.PI / 2, Math.PI);
      const a = frente.attributes.uv, b = cima.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * Math.PI * r / 1.2 + k * .37, a.getY(i) * h / 1.2 + k * .21); for (let i = 0; i < b.count; i++) b.setXY(i, b.getX(i) * r / .6, b.getY(i) * r / .6);
      por(g, new THREE.Mesh(frente, espelho), apoio, h * (k + .5), 0); por(g, new THREE.Mesh(cima, piso), apoio, h * (k + 1), 0).rotation.x = -Math.PI / 2;
      // os degraus de baixo são mais largos que a face do coreto, e a parede vira para trás na quina: um pedaço reto fecha até ela
      const passa = r - R * .985 * Math.sin(meio); if (passa <= 0) continue;
      const fundo = passa * Math.tan(meio * 2) + .06, tampa = new THREE.PlaneGeometry(fundo, r * 2), lado = new THREE.PlaneGeometry(fundo, h);
      for (const [geo, w, l] of [[tampa, fundo, r * 2], [lado, fundo, h]]) { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.2, u.getY(i) * l / 1.2); }
      por(g, new THREE.Mesh(tampa, piso), apoio - fundo / 2, h * (k + 1), 0).rotation.x = -Math.PI / 2;
      for (const z of [1, -1]) por(g, new THREE.Mesh(lado, espelho), apoio - fundo / 2, h * (k + .5), z * r).rotation.y = z > 0 ? 0 : Math.PI;
    }
  } else for (let k = 0; k < degraus; k++) {
    const r = R * .19 + (degraus - 1 - k) * .36, h = PISO / degraus;
    por(g, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, false, 0, Math.PI), mat(E.pedras[k % 2 ? 2 : 0])), apoio, h * (k + .5), 0);
    por(g, new THREE.Mesh(new THREE.CylinderGeometry(r + .05, r + .05, .07, 20, 1, false, 0, Math.PI), mat('#bdb5a4')), apoio, h * (k + 1) - .03, 0);
  }

  // colunas finas nos cantos: as do Elpídio são de ferro, com lanternas penduradas por fora (coreto-ferro.js); as do Coretinho têm a base, os anéis e o capitel
  const RC = R * .91, TOPO = PISO + E.colunas, esp = .09 + R * .012, ferragem = E.lanternas && pinturaLaranja(), rendilhado = E.lanternas && renda(E.renda);
  if (E.lanternas) colunasDeFerro(g, Array.from({ length: N }, (_, i) => { const { x, z } = vertice(i, RC, 0); return { x, z, a: meio + i * meio * 2 }; }), { piso: PISO, altura: E.colunas, barris: [1.15, 2.66], braco: 3.6, tinta: ferragem });
  else for (let i = 0; i < N; i++) {
    const p = vertice(i, RC, 0), peca = (r1, r2, h, cor, y) => por(g, cil(r1, r2, h, cor), p.x, y, p.z);
    peca(esp, esp, E.colunas, E.coluna, PISO + E.colunas / 2);
    peca(esp * 1.5, esp * 1.9, .5, E.anel, PISO + .25);
    for (const [y, h] of [[1.15, .14], [E.colunas * .7, .3], [E.colunas - .1, .2]]) peca(esp * 1.65, esp * 1.65, h, E.anel, PISO + y);
    peca(esp * 2.1, esp * 1.3, .22, E.anel, PISO + E.colunas * .7 + .24);
  }

  // grade (aberta no alto da escada) e o rendilhado com mãos-francesas sob o telhado
  const vaos = []; // [lado, meio, largura] de cada trecho de grade de ferro
  faces(RC, (f, ap, s, i) => {
    const trechos = i ? [[-s / 2, s / 2]] : [[-s / 2, -R * .19], [R * .19, s / 2]];
    for (const [z0, z1] of trechos) {
      const w = z1 - z0, zm = (z0 + z1) / 2, n = Math.max(2, Math.round(w / .27));
      if (E.metal) { vaos.push([i, ap, zm, w]); for (const y of [.14, 1.12]) por(f, caixa(.07, .05, w, E.metal), ap, PISO + y, zm); if (!i) for (const z of [z0, z1]) por(f, caixa(.07, 1.14, .07, E.metal), ap, PISO + .57, z); continue; }
      for (const [y, h] of [[1.12, .13], [.84, .06], [.18, .09]]) por(f, caixa(.12, h, w, E.corrimao), ap, PISO + y, zm);
      for (let k = 1; k < n; k++) por(f, caixa(.06, .92, .06, E.grade), ap, PISO + .64, z0 + w * k / n);
      for (let k = 0; k < n; k++) por(f, caixa(.05, .15, .15, E.grade), ap, PISO + .51, z0 + w * (k + .5) / n).rotation.x = Math.PI / 4;
    }
    const yR = TOPO - .5, n = Math.max(3, Math.round(s / .42));
    if (E.lanternas) { // frisos finos, e entre eles o desenho vazado
      for (const y of [yR, yR + .146, yR + ALTO_RENDA]) por(f, caixa(.045, .036, s, E.renda), ap, y, 0);
      const geo = new THREE.PlaneGeometry(s, ALTO_RENDA).rotateY(Math.PI / 2), uv = geo.attributes.uv, vezes = Math.round(s / LARGO_RENDA); for (let k = 0; k < 4; k++) uv.setX(k, uv.getX(k) * vezes);
      por(f, new THREE.Mesh(geo, rendilhado), ap, yR + ALTO_RENDA / 2, 0);
    } else for (const y of [yR, TOPO - .06]) por(f, caixa(.1, .09, s, E.renda), ap, y, 0);
    if (!E.lanternas) for (let k = 0; k < n; k++) por(f, new THREE.Mesh(new THREE.TorusGeometry(.15, .035, 4, 8), mat(E.renda)), ap, yR + .22, -s / 2 + s * (k + .5) / n).rotation.y = Math.PI / 2;
    for (const lado of [1, -1]) {
      if (E.lanternas) { por(f, new THREE.Mesh(maoFrancesa(), ferragem), ap, yR - .012, lado * (s / 2 - GROSSURA)).rotation.y = lado * Math.PI / 2; continue; }
      const arco = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 4, 8, Math.PI / 2), mat(E.renda)); arco.rotation.y = -lado * Math.PI / 2;
      por(f, arco, ap, yR - .7, lado * (s / 2 - .75));
    }
  });

  // forro com o sol no centro, viga e beiral recortado (lambrequim)
  const RT = R * 1.13;
  if (E.metal) { // aberto por baixo: o forro pintado entra depois do juntar
    prisma(RT, RT, .24, E.beiral, TOPO + .22, true);
  } else {
    prisma(R * .96, R * .96, .22, E.beiral, TOPO);
    prisma(RT * .98, RT * .98, .1, E.forro, TOPO + .2);
    por(g, cil(R * .46, R * .46, .05, E.anel, 24), 0, TOPO - .02, 0);
    for (let k = 0; k < 12; k++) por(g, caixa(R * .86, .04, .08, '#f4c542'), 0, TOPO - .06, 0).rotation.y = k * Math.PI / 12;
    por(g, cil(.3, .3, .2, '#3d4148'), 0, TOPO - .12, 0);
    prisma(RT, RT, .24, E.beiral, TOPO + .22);
  }
  faces(RT, (f, ap, s) => {
    const n = Math.max(4, Math.round(s / .45)), w = s / n, forma = new THREE.Shape();
    forma.moveTo(-s / 2, 0);
    for (let k = 0; k < n; k++) { const x = -s / 2 + k * w; forma.lineTo(x + w * .08, -.2); forma.quadraticCurveTo(x + w / 2, -.55, x + w * .92, -.2); forma.lineTo(x + w, -.04); }
    forma.lineTo(s / 2, 0);
    const geo = new THREE.ExtrudeGeometry(forma, { depth: .07, bevelEnabled: false, curveSegments: 4 }); geo.rotateY(Math.PI / 2);
    por(f, new THREE.Mesh(geo, mat(E.beiral)), ap - .05, TOPO + .25, 0);
  });

  // telhado em dois caimentos (de telha no Elpídio, de zinco no Coretinho), com as arestas marcadas, pontas nos cantos e o pináculo
  // simples: o do Elpídio é claro e de uma água só por lado, sem pináculo (Street View jul. 2025)
  const y0 = TOPO + .46, y1 = y0 + E.telhado * (E.simples ? .42 : .38), y2 = y0 + E.telhado, RM = RT * .6, RP = R * (E.simples ? .02 : .09);
  prisma(RM, RT * 1.01, y1 - y0, E.telhas[0], y0, !!E.metal); // aberto: o forro sobe por dentro dele
  prisma(RP, RM, y2 - y1, E.telhas[1], y1);
  for (let i = 0; i < N; i++) {
    vara(vertice(i, RT * 1.01, y0 + .03), vertice(i, RM, y1 + .03), .08, E.telhas[2]);
    vara(vertice(i, RM, y1 + .03), vertice(i, RP, y2 + .03), .08, E.telhas[2]);
    const c = vertice(i, RT, 0);
    if (E.simples) { por(g, cil(.05, .07, .5, E.ponta, 6), c.x, y0 + .1, c.z); continue; }
    por(g, cil(.13, .13, .4, E.ponta, 6), c.x, y0 - .04, c.z);
    por(g, new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), mat(E.ponta)), c.x, y0 + .26, c.z);
    por(g, new THREE.Mesh(new THREE.ConeGeometry(.1, .55, 6), mat(E.ponta)), c.x, y0 + .66, c.z);
  }
  if (!E.simples) {
  por(g, cil(R * .06, R * .1, .35, E.beiral), 0, y2 + .15, 0);
  por(g, new THREE.Mesh(new THREE.SphereGeometry(R * .075, 10, 8), mat(E.ponta)), 0, y2 + .6, 0);
  por(g, new THREE.Mesh(new THREE.ConeGeometry(R * .028, 1.1, 6), mat(E.ponta)), 0, y2 + .55 + R * .075 + .5, 0);
  }

  juntar(g);
  if (E.metal) {
    const geo = new THREE.CircleGeometry(R * .97, N, meio), q = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < q.count; i++) uv.setXY(i, q.getY(i) / 4.8, q.getX(i) / 1.92); // atravessadas: paralelas ao telão
    por(g, new THREE.Mesh(geo, assoalho()), 0, PISO + .002, 0).rotation.x = -Math.PI / 2;
    // forro: a beirada plana, os panos que sobem para o centro e o octógono do meio
    const pos = [], uvs = [], aneis = [[R * FORRO, .16], [R * .96, 0], [R * FORRO_MEIO, .75], [0, .75]].map(([r, h]) => i => vertice(i, r, TOPO + h));
    for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) for (const v of [aneis[k](i), aneis[k](i + 1), aneis[k + 1](i), aneis[k + 1](i), aneis[k](i + 1), aneis[k + 1](i + 1)]) { pos.push(v.x, v.y, v.z); uvs.push(v.x / R / FORRO / 2 + .5, v.z / R / FORRO / 2 + .5); }
    const forro = new THREE.BufferGeometry(); forro.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); forro.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); forro.computeVertexNormals();
    g.add(new THREE.Mesh(forro, pintarForro(N)));
    const ferro = gradil(E.metal), grades = new THREE.Group(); g.add(grades);
    for (const [i, ap, zm, w] of vaos) {
      const geo = new THREE.PlaneGeometry(w, .96), uv = geo.attributes.uv, n = Math.max(1, Math.round(w / .12)) / 4; geo.rotateY(Math.PI / 2);
      for (let k = 0; k < 4; k++) uv.setX(k, uv.getX(k) * n);
      const f = new THREE.Group(); f.rotation.y = -i * meio * 2; grades.add(f); por(f, new THREE.Mesh(geo, ferro), ap, PISO + .63, zm);
    }
    // a cerquinha clara em volta do acesso de baixo, no lado à esquerda da escada para quem desce
    const L = R * .985, ap = L * Math.cos(meio), s = 2 * L * Math.sin(meio), clara = gradil(E.grade), pedras = granito();
    const placa = (i, w, h, x, y, z, lado, m, rx, ry) => {
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; if (!lado) geo.rotateY(Math.PI / 2);
      for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) * rx + i * .37, uv.getY(k) * ry);
      const f = new THREE.Group(); f.rotation.y = -i * meio * 2; grades.add(f); por(f, new THREE.Mesh(geo, m), x, y, z);
    };
    placa(6, s, .96, ap + 1, .6, 0, 0, clara, s / .48, 1); for (const z of [-s / 2, s / 2]) placa(6, 1, .96, ap + .5, .6, z, 1, clara, 2, 1);
    for (let i = 0; i < N; i++) placa(i, s, HB, ap + .01, HB / 2, 0, 0, pedras, s / 2.4, HB / 1.2);
    juntar(grades);
  }
  g.rotation.y = E.giro;
  g.position.set(m.x, 0, m.y);
  return g;
}

// cruzeiro: cruz alta de madeira sobre base de degraus, no alto do morro
export function cruzeiro(m) {
  const g = new THREE.Group();
  // um pouco maior que o real: é o marco do fundo da vista e precisa aparecer de longe
  [[8, 1.2], [6, 1.2], [4, 1.6]].reduce((y, [l, h]) => { const d = caixa(l, h, l, '#efe7d6'); d.position.y = y + h / 2; g.add(d); return y + h; }, 0);
  const haste = caixa(1.6, 20, 1.6, '#6b4a33'); haste.position.y = 4 + 10; g.add(haste);
  const braco = caixa(11, 1.6, 1.6, '#6b4a33'); braco.position.y = 4 + 15; g.add(braco);
  g.position.set(m.x, 0, m.y);
  g.userData.vira = true; // os braços ficam sempre de frente para quem olha (ver desenhar)
  return g;
}

// trio elétrico, no jeito do de São Luiz: carroceria forrada de chita com janelas coloniais em arco, deque com grade preta
// e a banda em cima, cobertura de lona branca e a cabine na cor pedida (frente em +x)
const COMP_TRIO = 11, ALTURA_TRIO = 12;
const escalaTrio = k => Math.min(4.5, Math.max(1.2, 64 * k / COMP_TRIO)); // com o mapa afastado cresce para continuar visível

// estampa de chita desenhada na hora; um ladrilho vale 1,8 m e as flores que passam da borda voltam do outro lado
let estampa = null;
function chita() {
  if (estampa) return estampa;
  const T = 128, cv = document.createElement('canvas'); cv.width = cv.height = T;
  const c = cv.getContext('2d'); c.fillStyle = '#24708f'; c.fillRect(0, 0, T, T);
  const oval = (x, y, rx, ry, a, cor) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill(); };
  const repetir = (x, y, desenho) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) desenho(x + dx, y + dy); };
  [[8, 40], [52, 12], [70, 66], [112, 34], [28, 96], [100, 108], [60, 118], [122, 84]].forEach(([x, y], i) => repetir(x, y, (px, py) => oval(px, py, 13, 5, i * 1.3, i % 2 ? '#3f9e4d' : '#7cc15a')));
  [[24, 22, '#f08a24'], [86, 20, '#e8452c'], [48, 62, '#f6b026'], [104, 70, '#f08a24'], [10, 76, '#e8452c'], [76, 100, '#f08a24'], [36, 122, '#f6b026']].forEach(([x, y, cor]) => repetir(x, y, (px, py) => {
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4; oval(px + Math.cos(a) * 7, py + Math.sin(a) * 7, 7, 5.5, a, cor); }
    oval(px, py, 4, 4, 0, '#ffe36b');
  }));
  estampa = new THREE.CanvasTexture(cv); estampa.colorSpace = THREE.SRGBColorSpace; estampa.wrapS = estampa.wrapT = THREE.RepeatWrapping; estampa.anisotropy = 4;
  return estampa;
}
// caixa forrada de chita: as coordenadas da textura acompanham o tamanho de cada face
function forrada(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a / 1.8, uv.getY(i) * b / 1.8); });
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: chita() }));
}
// janela colonial de frente para +x (y = 0 é a soleira): moldura colorida, bandeira de vidro em leque e cortina
function janela(w, h, moldura, cortina) {
  const g = new THREE.Group(), r = w / 2, y = h - r;
  const por = (o, x, py, z) => { o.position.set(x, py, z); g.add(o); return o; };
  por(emArco(w + .34, h + .17, r + .17, .08, moldura), 0, 0, 0);
  por(emArco(w, h - .14, r, .05, '#2f4256'), .06, .14, 0);
  por(caixa(.05, y - .14, w * .94, cortina), .13, (y + .14) / 2, 0);
  por(caixa(.03, y - .2, .05, '#1d2a38'), .16, (y + .14) / 2, 0);
  por(caixa(.05, .09, w, '#f6f4ec'), .14, y, 0);
  for (const a of [-.9, -.3, .3, .9]) por(caixa(.03, r * .9, .05, '#f6f4ec'), .13, y + Math.cos(a) * r * .45, Math.sin(a) * r * .45).rotation.x = a;
  return g;
}

export function trio(cor) {
  const g = new THREE.Group(), pecas = new THREE.Group(); // pecas: o que é de cor lisa, juntado no fim
  const por = (obj, x, y, z, pai = pecas) => { obj.position.set(x, y, z); pai.add(obj); return obj; };
  const cil = (r, h, c, n = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n), mat(c));
  const bola = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(c));
  const PRETO = '#1c1c1e';

  por(caixa(11, .45, 3.1, '#2b2b2b'), 0, .95, 0); // chassi
  for (const x of [-4.1, -2.4, 4.1]) for (const z of [-1.65, 1.65]) { por(cil(.75, .5, '#141414', 16), x, .75, z).rotation.x = Math.PI / 2; por(cil(.36, .56, '#b9bcc0'), x, .75, z).rotation.x = Math.PI / 2; por(cil(.12, .62, '#55585c', 8), x, .75, z).rotation.x = Math.PI / 2; }
  // cabine
  por(caixa(2.3, 2.6, 3.3, cor), 4.3, 2.45, 0);
  por(caixa(2.45, .18, 3.4, '#f6f4ec'), 4.3, 3.82, 0);
  por(caixa(.1, 1, 2.9, '#9fd3f2'), 5.47, 3.05, 0);
  por(caixa(.12, 1, .08, PRETO), 5.49, 3.05, 0);
  for (const z of [-1.67, 1.67]) { por(caixa(1.1, .9, .06, '#9fd3f2'), 4.6, 3.05, z); por(caixa(.3, .5, .12, PRETO), 5.35, 2.9, z * 1.1); }
  por(caixa(.12, .55, 1.7, PRETO), 5.47, 1.95, 0); // grade
  por(caixa(.35, .3, 3.45, '#b9bcc0'), 5.52, 1.2, 0); // para-choque
  for (const z of [-1.2, 1.2]) por(caixa(.12, .32, .46, '#ffe27a'), 5.5, 1.95, z); // faróis
  for (const z of [-1.05, 0, 1.05]) { por(caixa(.9, .75, .95, PRETO), 4.3, 4.3, z); por(cil(.27, .08, '#6d6d70'), 4.77, 4.3, z).rotation.z = Math.PI / 2; } // caixas de som

  // carroceria de chita, com as janelas dos dois lados e atrás
  por(forrada(8.6, 3.4, 3.5), -1.2, 2.9, 0, g);
  const MOLDURAS = [['#f6c321', '#2468bd'], ['#ee6c1f', '#1f8a5b'], ['#1f8a5b', '#c23a2b'], ['#c23a2b', '#2468bd']];
  const abrir = (x, z, giro, [m, c], w, h) => { por(janela(w, h, m, c), x, 1.55, z).rotation.y = giro; };
  [-4.3, -2.25, -.2, 1.85].forEach((x, i) => { abrir(x, 1.75, -Math.PI / 2, MOLDURAS[i], 1.15, 2.45); abrir(x, -1.75, Math.PI / 2, MOLDURAS[(i + 1) % 4], 1.15, 2.45); });
  [-.82, .82].forEach((z, i) => abrir(-5.5, z, Math.PI, MOLDURAS[i], .95, 2.3));

  // deque com grade preta
  const PISO = 4.66;
  por(caixa(8.8, .16, 3.7, '#4a3a2c'), -1.2, PISO - .06, 0);
  for (const z of [-1.8, 1.8]) {
    for (const y of [PISO + .5, PISO + .95]) por(caixa(8.7, .09, .09, PRETO), -1.2, y, z);
    for (let x = -5.52; x <= 3.12; x += .54) por(caixa(.07, .95, .07, PRETO), x, PISO + .48, z);
  }
  for (const x of [-5.55, 3.15]) {
    for (const y of [PISO + .5, PISO + .95]) por(caixa(.09, .09, 3.6, PRETO), x, y, 0);
    for (let z = -1.26; z <= 1.3; z += .63) por(caixa(.07, .95, .07, PRETO), x, PISO + .48, z);
  }
  por(janela(1.25, 1.75, '#c23a2b', '#1f8a5b'), -5.55, PISO + .9, 0).rotation.y = Math.PI; // arco no alto da traseira

  // lona branca em arco na metade da frente, sobre pilares forrados
  for (const z of [-1.62, 1.62]) { por(forrada(.55, 2.2, .35), 2.85, PISO + 1.1, z, g); por(caixa(.12, 2.2, .12, PRETO), -1, PISO + 1.1, z); }
  const lona = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 4.5, 14, 1, true, 0, Math.PI), mat('#eeece4', { side: THREE.DoubleSide }));
  lona.rotation.z = Math.PI / 2; const arco = new THREE.Group(); arco.add(lona); arco.scale.y = .45; por(arco, 1, PISO + 2.15, 0);
  for (const x of [-1.2, .3, 1.8, 3.2]) { const aro = new THREE.Mesh(new THREE.TorusGeometry(1.96, .05, 4, 14, Math.PI), mat('#b9b7ae')); aro.rotation.y = Math.PI / 2; const a = new THREE.Group(); a.add(aro); a.scale.y = .45; por(a, x, PISO + 2.15, 0); }

  // a banda e quem canta
  [[-4.5, -.8, '#f6f4ec'], [-3.6, .9, '#1c1c1e'], [-2.5, -.3, '#e5243b'], [-1.7, 1, '#f6c321'], [-.3, -.9, '#22a35a'], [.6, .7, '#1c7ed6'], [1.7, -.4, '#ff5d8f']].forEach(([x, z, c], i) => {
    for (const dz of [-.13, .13]) por(caixa(.2, .65, .18, '#33405c'), x, PISO + .35, z + dz);
    por(cil(.27, .75, c, 8), x, PISO + 1.05, z);
    por(bola(.27, i % 3 ? '#c98d66' : '#8a5a3c'), x, PISO + 1.67, z);
    if (i % 2) por(cil(.3, .14, i % 3 ? '#f6f4ec' : '#e5243b', 10), x, PISO + 1.93, z); // chapéu
    const lado = z > 0 ? 1 : -1;
    if (i === 1 || i === 4) { por(caixa(.42, .5, .14, '#b5622b'), x, PISO + .98, z + lado * .34); por(caixa(.75, .09, .09, '#4a3a2c'), x + .48, PISO + 1.2, z + lado * .34).rotation.z = .35; } // violão
    if (i === 3) por(cil(.34, .42, '#d9dadd', 14), x + .42, PISO + .85, z); // tambor
    if (i === 2 || i === 6) { por(caixa(.05, 1.3, .05, PRETO), x + .45, PISO + .65, z); por(bola(.09, PRETO), x + .45, PISO + 1.36, z); } // microfone
  });

  g.add(juntar(pecas));
  return g;
}

// sombra simples: a planta (alongada na direção do sol) em cinza transparente no chão
function sombra(m) {
  const forma = new THREE.Shape();
  if (m.tipo !== 'igreja') forma.absarc(0, 0, m.raio * 1.15, 0, Math.PI * 2);
  else forma.moveTo(-m.comp / 2, -m.larg / 2), forma.lineTo(m.comp / 2 + 3, -m.larg / 2), forma.lineTo(m.comp / 2 + 3, m.larg / 2), forma.lineTo(-m.comp / 2, m.larg / 2);
  const s = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color: 0x2a1d10, transparent: true, opacity: .16, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  const desvio = m.tipo === 'igreja' ? 3 : m.raio * .5;
  const p = new THREE.Group(); p.add(s);
  p.position.set(m.x + desvio, .02, m.y + desvio);
  if (m.tipo === 'igreja') p.rotation.y = Math.atan2(-m.uy, m.ux);
  return p;
}

// ---------- relevo ----------
// grade de altitudes (data/relevo.json); a altura devolvida é relativa à Praça Dr. Oswaldo Cruz, em metros
// data: as alturas de um pedaço da grade (colunas i0.., linhas j0..; data/recortar.py); fora dele vale a beirada
export function funcaoRelevo(R) {
  const { i0 = 0, j0 = 0, ni = R.nx, nj = R.ny } = R, dentro = (v, a, n) => Math.min(Math.max(v, a), a + n - 1);
  const bruto = (x, z) => {
    const fx = dentro((x - R.x0) / (R.x1 - R.x0) * (R.nx - 1), i0, ni), fz = dentro((z - R.z0) / (R.z1 - R.z0) * (R.ny - 1), j0, nj);
    const i = Math.min(i0 + ni - 2, Math.floor(fx)), j = Math.min(j0 + nj - 2, Math.floor(fz)), u = fx - i, v = fz - j, d = R.data, k = (j - j0) * ni + i - i0;
    return d[k] * (1 - u) * (1 - v) + d[k + 1] * u * (1 - v) + d[k + ni] * (1 - u) * v + d[k + ni + 1] * u * v;
  };
  const h0 = bruto(0, 0);
  return (x, z) => bruto(x, z) - h0;
}
// luz de noroeste, como nos mapas topográficos; chão plano fica com sombra 1 (a cor do mapa não muda)
const LUZ = new THREE.Vector3(-.55, .8, -.45).normalize();
function sombraRelevo(alt, x, z) {
  const e = 4, n = new THREE.Vector3(-(alt(x + e, z) - alt(x - e, z)) * EXAGERO / (2 * e), 1, -(alt(x, z + e) - alt(x, z - e)) * EXAGERO / (2 * e)).normalize();
  return Math.min(1.08, Math.max(.5, 1 + 1.3 * (n.dot(LUZ) - LUZ.y)));
}
// malha do chão num retângulo [x0, x0+w] × [z0, z0+d], com textura do mapa (uv) e cor = sombra do relevo (+ alfa nas bordas)
function malhaChao(alt, x0, z0, w, d, passo, { borda = 0, cor = null } = {}) {
  const nx = Math.max(2, Math.round(w / passo)), nz = Math.max(2, Math.round(d / passo)), pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + w * i / nx, z = z0 + d * j / nz, h = alt(x, z), s = sombraRelevo(alt, x, z);
    pos.push(x, h, z); uv.push(i / nx, 1 - j / nz);
    const a = borda ? Math.min(1, Math.min(x - x0, x0 + w - x, z - z0, z0 + d - z) / borda) : 1;
    const c = cor ? cor(h) : [1, 1, 1];
    col.push(c[0] * s, c[1] * s, c[2] * s, a);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; idx.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  return g;
}
// desenha um pedaço do mapa SVG (sem os percursos) num canvas, para virar textura do chão
async function rasterizar(svg, x, y, w, h, pw, ph, renderer) {
  const c = svg.cloneNode(true);
  c.querySelector('#g-percursos')?.remove();
  Object.entries({ viewBox: `${x} ${y} ${w} ${h}`, width: pw, height: ph, preserveAspectRatio: 'none' }).forEach(([k, v]) => c.setAttribute(k, v));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; cv.getContext('2d').drawImage(img, 0, 0, pw, ph);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  } finally { URL.revokeObjectURL(url); }
}
const misturar = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const COR = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const PAPEL = COR('#ebe6dc'), PASTO = COR('#cfdcb3'), MATA = COR('#a9bf8c');
const corMorro = h => (h < 15 ? misturar(PAPEL, PASTO, Math.max(0, h) / 15) : misturar(PASTO, MATA, Math.min(1, (h - 15) / 120)));
// no desenho do mapa, as encostas ganham o mesmo verde dos morros (multiplicando a cor do papel); o fundo do vale fica igual
const tintaMapa = h => { const c = corMorro(h); return c.map((v, i) => 1 + (v / PAPEL[i] - 1) * .85); };
