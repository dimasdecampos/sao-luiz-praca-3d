// Árvores com folhas recortadas: tronco e galhos que se dividem, e a copa em ramos de folha (ou de flor) soltos em volta das pontas dos galhos.
// Cinco jeitos, das fotos da praça: densa (a verde-escura, fechada), rala (verde-oliva, aberta), ipe, amarelo e branco (floridos, galhos à mostra) e redonda (a novinha).
// Tudo vira só três desenhos por quadro: a madeira, as folhas e as flores. As árvores longe do boneco e da câmera entram com menos folhas; as que faltam crescem aos poucos conforme se chega perto (cuidar).
import * as THREE from 'three';
import { iluminar, luzDoSol } from './noite.js';
import { BRISA, vento } from './vento.js';
import { melhoria } from './melhorias.js';

// O ritmo dos ipês: cada um tem o seu relógio. Vai abrindo as flores até ficar todo florido, solta as pétalas, que caem, forram o chão e somem, e recomeça.
// VOLTA: segundos de uma florada à outra. A conta sai da hora do servidor: todos os aparelhos veem a mesma florada. ?florada=0.5 para o relógio ali (teste)
// Na época de cair, as pétalas não caem o tempo todo: um punhado a cada HORA, durante PUNHADO segundos (pedido do usuário). 30 horas: a cada dia a praça está de um jeito
const SECAS = ['#c9a227', '#b5832a', '#d8b53c', '#9a6b2c'];
const HORA = 3600, VOLTA = 30 * HORA, PUNHADO = 90, PETALAS = 650;
// Os ipês brancos têm calendário próprio, de 48 horas e com folhas, na ordem da natureza: florescem com os galhos nus (0 a .12), ficam floridos, soltam as pétalas
// (de .34 a .5), as folhas brotam (.46), ficam verdes, amarelam (.7), caem também de hora em hora (.78 a .95), e a árvore fica nua até florir de novo
const VOLTA_BRANCO = 48 * HORA, FASE_BRANCO = 0.24, CAEM = 8; // CAEM: por quantas horas caem as pétalas, e depois as folhas
// fase: em que ponto do relógio a árvore está; as dos ipês brancos vão somadas de 2, e as das folhas deles que caem, de 4
const FLORADA = `
  attribute float fase;
  uniform float florada, branca;
  float ponto() { return fract((fase > 1.5 ? branca : florada) + fase); }
  float florido(float c) { return fase > 1.5 ? 1.15 * min(smoothstep(0., .12, c), 1. - smoothstep(.34, .52, c)) : .08 + 1.07 * min(smoothstep(0., .4, c), 1. - smoothstep(.6, .93, c)); }
  float folhado(float c) { return 1.15 * min(smoothstep(.46, .6, c), 1. - smoothstep(.78, .95, c)); }
`;
// tronco: até que parte da altura vai sem galho; ramos: quantas moitas; moita: tamanho delas (parte do raio); folhas: ramos de folha por moita; tam: metros
const JEITOS = {
  densa: { tronco: .27, ramos: 13, moita: .43, achata: .85, folhas: 27, tam: 1.15, cores: ['#4d7c31', '#5c8d39', '#416b2b', '#6b9a42'] },
  rala: { tronco: .4, ramos: 11, moita: .33, achata: .62, folhas: 16, tam: .95, cores: ['#7f9447', '#91a255', '#6c823b', '#a0a65c'] },
  ipe: { tronco: .3, raminhos: 6, ramos: 15, moita: .3, achata: .7, folhas: 20, tam: .85, flor: true, cores: ['#d765a8', '#e585bd', '#c14d93', '#f09fcd'] },
  amarelo: { tronco: .46, fino: .6, raminhos: 7, ramos: 13, moita: .3, achata: .9, folhas: 6, tam: .55, flor: true, cores: ['#f7c600', '#ffd721', '#eab000', '#ffe14d'] },
  // foto do usuário, 28/12/2026: um de cada lado do busto; flores em bolas na ponta dos raminhos, copa que afina para cima. fase: os dois florescem juntos
  branco: { tronco: .3, fino: .85, raminhos: 9, ramos: 17, moita: .3, achata: .8, folhas: 56, tam: .6, flor: true, bola: .24, claro: 1.22, afina: .34, fase: 2 + FASE_BRANCO, folhagem: { quantas: 17, tam: .8, cores: ['#6f9a45', '#7fa84f', '#5f8a3a'] }, cores: ['#fffaea', '#fff3da', '#fbeed2', '#fffdf6'] },
  redonda: { tronco: .34, ramos: 8, moita: .52, achata: .95, folhas: 19, tam: .7, cores: ['#6fae3a', '#80c046', '#5d9a30', '#92cc55'] },
};

// um ramo de folhas (ou um cacho de flores) com o fundo transparente, em tons de cinza: a cor vem de cada árvore
function ramo(flor) {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true });
  let s = flor ? 31 : 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cinza = v => `rgb(${v},${v},${v})`;
  const folha = (x, y, a, l) => { const v = 150 + Math.floor(r() * 105); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cinza(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .3, l, 0); g.quadraticCurveTo(l * .5, l * .3, 0, 0); g.fill(); g.strokeStyle = cinza(v - 35); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); };
  if (flor) for (let i = 0; i < 46; i++) { // flores de cinco pétalas, juntas em cachos
    const a = r() * 6.28, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, q = 9 + r() * 7, v = 190 + Math.floor(r() * 65);
    g.fillStyle = cinza(v); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(a + k * 1.257) * q * .75, y + Math.sin(a + k * 1.257) * q * .75, q * .62, 0, 7); g.fill(); }
    g.fillStyle = cinza(135); g.beginPath(); g.arc(x, y, q * .3, 0, 7); g.fill();
  } else for (let i = 0; i < 9; i++) { // raminhos saindo do meio, com folhas dos dois lados
    const a = i / 9 * 6.28 + r() * .5, l = 74 + r() * 34;
    g.strokeStyle = cinza(110); g.lineWidth = 2.5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * l * .85, 128 + Math.sin(a) * l * .85); g.stroke();
    for (let t = .18; t <= 1; t += .15) for (const lado of t > .95 ? [0] : [-1, 1]) folha(128 + Math.cos(a) * l * t * .85, 128 + Math.sin(a) * l * t * .85, a + lado * (.75 + r() * .3), 27 + r() * 14);
  }
  const d = g.getImageData(0, 0, T, T).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 175; // sem isso a beira das folhas ficava preta de longe
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), T, T); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// a sombra dentro da copa: cada ponta de folha pergunta ao mapa de sombras se o sol chega nela. É uma conta por ponta, e não por ponto da tela, então
// quase não pesa. vSol: quanto sol chega; vContra: a luz que atravessa a folha, vista contra o sol
const SOL_NA_FOLHA = BRISA + `uniform sampler2D mapaSol; uniform mat4 paraSol; uniform vec3 rumoSol; uniform float temSol, copas; varying float vSol, vContra;
float solEm(vec3 p) {
  vec4 q = paraSol * vec4(p + rumoSol * .45, 1.); if (temSol * copas < .5 || q.x < .0 || q.x > 1. || q.y < 0. || q.y > 1.) return 1.;
  return step(q.z, dot(texture2D(mapaSol, q.xy), vec4(255. / 256.) / vec4(16777216., 65536., 256., 1.)));
}
`;
// a luz nas folhas (também nas dos jerivás: jerivas.js). mexer: o trecho que diz onde fica cada ponta (transformed); antes: o que esse trecho usa
// inteira: que parte da folha fica, do meio (ou do talo) para a beira: de quina, o ramo virava um risco; ele encolhe até sumir, em vez de sumir de uma vez
export function folhaAoSol(sh, valores, mexer, antes = '', inteira = 'distance(vMapUv, vec2(.5)) * 1.42') {
  iluminar(sh, false); Object.assign(sh.uniforms, valores, { vento, copas: melhoria.copas });
  sh.vertexShader = SOL_NA_FOLHA + antes + sh.vertexShader.replace('#include <begin_vertex>', `${mexer}
          vec3 lado = normalize(cross(rumoSol, vec3(.3, 1., .2))) * .3;
          vSol = (solEm(position + lado) + solEm(position - lado)) * .5;
          vContra = (.3 * max(0., -dot(normal, rumoSol)) + .75 * pow(max(0., dot(normalize(transformed - cameraPosition), rumoSol)), 4.)) * (.25 + .75 * vSol);`);
  // os dois lados da folha recebem a mesma luz (a normal é a da copa, não a do quadradinho)
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `vec3 chapa = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (${inteira} > smoothstep(.08, .3, abs(dot(chapa, normalize(vViewPosition))))) discard;
float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;`);
  sh.fragmentShader = 'varying float vSol, vContra;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.directDiffuse *= vSol;
    #if NUM_DIR_LIGHTS > 0
      reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.1, 1.05, .6) * vContra * RECIPROCAL_PI;
    #endif`);
}
// fino: só na foto ultrarrealista (ultra.js), que refaz as mesmas árvores com mais capricho: { foco, galho, denso, folha, flor, casca, luz }
export function bosque(cena, { sol, rumoSol }, fino = null) {
  const pedidos = []; // o que foi plantado, para a foto plantar de novo
  const novo = () => ({ p: [], n: [], c: [], uv: [], i: [], canto: [], dono: [], vez: [], fase: [] }), prontas = [], lenho = novo(), finos = novo(), verdes = novo(), novas = novo(), flores = novo(), petalas = novo(); // finos: os raminhos da ponta; novas: as folhas dos ipês brancos, que vêm e vão
  const V = THREE.Vector3, cor = new THREE.Color(), a = new V(), b = new V(), e = new V(), f = new V();
  // um galho curvo, do ponto de ao ponto ate, passando perto de meio, afinando de r0 a r1
  function galho(de, meio, ate, r0, r1, sorte, partes = 4, lados = 6, em = lenho, pe = false) {
    if (fino) { for (let k = (partes + 1) * lados; k > 0; k--) sorte(); fino.galho(em, de, meio, ate, r0, r1, partes, lados, pe); return; } // gasta os mesmos sorteios: a árvore sai igual
    const curva = new THREE.QuadraticBezierCurve3(de, meio, ate), ini = em.p.length / 3;
    // de lado para a curva inteira: assim o galho não torce no meio
    const lado = new V().subVectors(meio, de).cross(new V().subVectors(ate, meio)); if (lado.length() < .002) lado.subVectors(ate, de).cross(new V(.31, .2, .93)); lado.normalize();
    for (let k = 0; k <= partes; k++) {
      const t = k / partes, m = curva.getPoint(t), d = curva.getTangent(t), r = r0 + (r1 - r0) * t;
      a.copy(lado); b.crossVectors(d, a).normalize();
      for (let l = 0; l < lados; l++) {
        const g = l / lados * 6.283; e.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g));
        const casca = .8 + sorte() * .35; em.p.push(m.x + e.x * r, m.y + e.y * r, m.z + e.z * r); em.n.push(e.x, e.y, e.z); cor.set('#6d5e50').multiplyScalar(casca); em.c.push(cor.r, cor.g, cor.b);
      }
      if (k) for (let l = 0; l < lados; l++) { const q = ini + (k - 1) * lados, m2 = (l + 1) % lados; em.i.push(q + l, q + m2, q + lados + l, q + m2, q + lados + m2, q + lados + l); }
    }
  }
  // x, y, z: o pé; R: raio da copa; H: altura toda. Devolve as moitas da copa (as luzes de Natal e o clique usam)
  function plantar(pedido) {
    const { x, y, z, R, H, jeito, semente, chao } = pedido; pedidos.push(pedido);
    const J = JEITOS[jeito], desde = [lenho.i.length, finos.i.length]; let s = 1 + semente * 7919; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647, um = l => l[Math.floor(sorte() * l.length)]; for (let i = 0; i < 5; i++) sorte();
    const forquilha = H * J.tronco, grossura = (.07 + H * .01 + R * .011) * (J.fino || 1), baixo = forquilha + H * .04, meia = (H - baixo) / 2, cy = y + baixo + meia, porte = Math.max(1, R / 4), rm = R * J.moita / Math.sqrt(porte), ramos = Math.round(J.ramos * porte ** 1.2); // árvore grande: mais moitas, e menores
    const pe = new V(x, y - .1, z), topo = new V(x + (sorte() - .5) * .5, y + forquilha, z + (sorte() - .5) * .5);
    galho(pe, new V((x + topo.x) / 2 + (sorte() - .5) * .35, y + forquilha * .5, (z + topo.z) / 2 + (sorte() - .5) * .35), topo, grossura * 1.25, grossura * .8, sorte, 5, 8, lenho, true);
    // as moitas, em espiral pela beira da copa, de baixo para cima
    const moitas = Array.from({ length: ramos }, (_, i) => {
      const t = (i + .6) / ramos, h = -.85 + 1.75 * t, larg = Math.sqrt(Math.max(0, 1 - h * h * .92)) * (1 - (J.afina || 0) * Math.max(0, h + .3)), g = i * 2.4 + sorte() * .7, d = (R - rm * .85) * larg * (.8 + sorte() * .28), r = rm * (.8 + sorte() * .4);
      return { x: x + Math.cos(g) * d, y: cy + h * Math.max(.2, meia - r * J.achata), z: z + Math.sin(g) * d, r, g: Math.atan2(Math.sin(g), Math.cos(g)) };
    });
    // galhos mestres: cada um leva as moitas do seu lado
    const mestres = 4 + (R > 4 ? 1 : 0), giro = sorte() * 6.28;
    for (let k = 0; k < mestres; k++) {
      const suas = moitas.filter(m => Math.floor((((m.g - giro) / 6.283 % 1 + 1) % 1) * mestres) === k); if (!suas.length) continue;
      const no = suas.reduce((v, m) => v.add(new V(m.x, m.y, m.z)), new V()).divideScalar(suas.length).lerp(topo, .45); no.y -= meia * .12;
      const ini = topo.clone(); ini.y -= sorte() * forquilha * .12;
      galho(ini, ini.clone().lerp(no, .5).add(new V(0, -.12 * meia, 0)), no, grossura * .62, grossura * .4, sorte);
      for (const m of suas) {
        const fim = new V(m.x, m.y, m.z); galho(no, no.clone().lerp(fim, .5).add(new V((sorte() - .5) * .4, .1 * meia, (sorte() - .5) * .4)), fim, grossura * .38, grossura * .13, sorte, 3, 4);
        m.pontas = [];
        for (let q = 0; q < (J.raminhos || 3); q++) { // cada raminho sai de um ponto do galho e se curva para cima
          const g = sorte() * 6.28, sai = no.clone().lerp(fim, J.flor ? .45 + .55 * sorte() : 1), p2 = new V(m.x + Math.cos(g) * m.r * (.35 + sorte() * .6), m.y + (sorte() * 1.3 - .4) * m.r * J.achata, m.z + Math.sin(g) * m.r * (.35 + sorte() * .6));
          galho(sai, sai.clone().lerp(p2, .55).add(new V(0, -.18 * m.r, 0)), p2, grossura * .14, .012, sorte, J.flor ? 2 : 1, 3, finos); m.pontas.push([sai, p2]);
        }
      }
    }
    const fase = (J.fase ?? semente * .618 % 1) + (J.fase ? Math.abs(x * z) % .05 : 0); // os brancos, com um par de horas de diferença entre si
    const vestir = (alvo, flor, folhas, tam, cores, claro) => { const inicio = alvo.i.length, mais = fino ? fino.denso(x, z, R) : 1; folhas = Math.round(folhas * mais); tam *= mais ** -.42;
    for (const m of moitas) for (let k = 0; k < folhas; k++) {
      // um ponto na casca da moita, mais para cima do que para baixo
      const h = sorte() * 1.75 - .75, g = sorte() * 6.283, l = Math.sqrt(Math.max(0, 1 - h * h)), d = .45 + Math.sqrt(sorte()) * .45; // sem passar muito dos raminhos: mais longe, a folha ficava solta no ar
      f.set(Math.cos(g) * l, h, Math.sin(g) * l); let px = m.x + f.x * m.r * d, py = Math.max(y + 2.1, m.y + f.y * m.r * d * J.achata), pz = m.z + f.z * m.r * d;
      if (flor || J.folhagem) { const [sai, ponta] = um(m.pontas), k2 = J.bola ? .86 + .16 * sorte() : .55 + .5 * sorte(), s2 = J.bola || .16; px = sai.x + (ponta.x - sai.x) * k2 + f.x * s2; py = sai.y + (ponta.y - sai.y) * k2 + f.y * s2; pz = sai.z + (ponta.z - sai.z) * k2 + f.z * s2; } // flor nasce no raminho
      // a luz: como se a copa fosse redonda, e mais escuro para dentro e para baixo
      const nx = f.x * .6 + (px - x) / R * .6, ny = f.y * .6 + (py - cy) / meia * .5 + .25, nz = f.z * .6 + (pz - z) / R * .6, nl = Math.hypot(nx, ny, nz) || 1;
      const fora = Math.min(1, Math.hypot((px - x) / R, (py - cy) / meia, (pz - z) / R)), luz = (.68 + .5 * fora * fora + .16 * (py - cy) / meia) * (.85 + .3 * d) * (.88 + sorte() * .24);
      cor.set(um(cores)).multiplyScalar(Math.max(.5, luz) * claro);
      // o ramo: um quadrado solto, virado mais ou menos para fora
      const t = tam * (.75 + sorte() * .5) * .5; e.set(f.x + (sorte() - .5) * 1.5, f.y + (sorte() - .5) * 1.5, f.z + (sorte() - .5) * 1.5).normalize();
      a.set(sorte() - .5, sorte() - .5, sorte() - .5).cross(e).normalize(); b.crossVectors(e, a);
      const q = alvo.p.length / 3;
      if (fino) { // quatro triângulos em volta de um meio saltado: o ramo não é chapado
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const s = u ? 0 : .34, dx = (a.x * u + b.x * v + e.x * s) * t, dy = (a.y * u + b.y * v + e.y * s) * t, dz = (a.z * u + b.z * v + e.z * s) * t; alvo.p.push(px + dx, py + dy, pz + dz); alvo.canto.push(dx, dy, dz); alvo.n.push(nx / nl, ny / nl, nz / nl); alvo.c.push(cor.r, cor.g, cor.b); alvo.uv.push((u + 1) / 2, (v + 1) / 2); alvo.dono.push(x, z, R, 0); }
        if (flor || J.folhagem) { const v = sorte(); for (let c = 0; c < 5; c++) { alvo.vez.push(v); alvo.fase.push(fase); } }
        alvo.i.push(q, q + 1, q + 4, q + 1, q + 2, q + 4, q + 2, q + 3, q + 4, q + 3, q, q + 4); continue;
      }
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { alvo.p.push(px + (a.x * u + b.x * v) * t, py + (a.y * u + b.y * v) * t, pz + (a.z * u + b.z * v) * t); alvo.canto.push((a.x * u + b.x * v) * t, (a.y * u + b.y * v) * t, (a.z * u + b.z * v) * t); alvo.n.push(nx / nl, ny / nl, nz / nl); alvo.c.push(cor.r, cor.g, cor.b); alvo.uv.push((u + 1) / 2, (v + 1) / 2); }
      alvo.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    if (fino) return [inicio, alvo.i.length];
    // folhas embaralhadas: desenhar só o começo da lista dá a mesma copa, mais rala
    const minhas = alvo.i.splice(inicio), n = minhas.length / 6, ordem = Array.from({ length: n }, (_, k) => k); for (let k = n - 1; k > 0; k--) { const q = Math.floor(sorte() * (k + 1)); [ordem[k], ordem[q]] = [ordem[q], ordem[k]]; }
    for (const k of ordem) for (let q = 0; q < 6; q++) alvo.i.push(minhas[k * 6 + q]);
    const lugar = []; ordem.forEach((k, q) => { lugar[k] = q / n; }); // o lugar de cada folha na fila: diz a que distância ela entra
    for (let q = 0; q < n * 4; q++) alvo.dono.push(x, z, R, lugar[q >> 2]);
    if (flor || J.folhagem) for (let q = 0; q < n; q++) { const v = sorte(); for (let c = 0; c < 4; c++) { alvo.vez.push(v); alvo.fase.push(fase); } }
    return [inicio, alvo.i.length]; };
    const alvo = J.flor ? flores : verdes, copa = vestir(alvo, J.flor, J.folhas, J.tam, J.cores, J.claro || 1);
    if (J.flor && !fino) { // na foto, as pétalas são as mesmas do jogo
      const caem = Math.round(PETALAS * R * R / 12), secas = J.folhagem ? Math.round(caem * .45) : 0;
      for (let k = 0; k < caem + secas; k++) {
        const seca = k >= caem; // cada pétala: de onde sai (na copa), onde pousa e em que ponto da florada se solta
        const m = um(moitas), g = sorte() * 6.283, d = Math.sqrt(sorte()) * m.r, px = m.x + Math.cos(g) * d, pz = m.z + Math.sin(g) * d, vento = sorte() * 6.283, w = sorte() * 1.1, fx = px + Math.cos(vento) * w, fz = pz + Math.sin(vento) * w;
        const solta = J.folhagem ? (seca ? .78 : .34) + (Math.floor(sorte() * CAEM) * HORA + sorte() * PUNHADO) / VOLTA_BRANCO : .56 + (Math.floor(sorte() * 11) * HORA + sorte() * PUNHADO) / VOLTA, giro = sorte() * 6.283, t = (seca ? .1 : .07) + sorte() * .035, q = petalas.p.length / 3; cor.set(um(seca ? SECAS : J.cores)).multiplyScalar(.9 + sorte() * .2);
        for (const c of [0, 1, 2, 3]) { const a = giro + c * 1.571, l = t; petalas.uv.push(Math.cos(c * 1.571), Math.sin(c * 1.571)); petalas.p.push(fx, chao(fx, fz) + .035, fz); petalas.dono.push(px, m.y - .1 * m.r, pz); petalas.canto.push(Math.cos(a) * l, 0, Math.sin(a) * l); petalas.n.push(0, 1, 0); petalas.c.push(cor.r, cor.g, cor.b); petalas.vez.push(solta); petalas.fase.push(fase + (seca ? 2 : 0)); }
        petalas.i.push(q, q + 2, q + 1, q, q + 3, q + 2);
      }
    }
    prontas.push({ x, z, R, alvo, lenho: [desde[0], lenho.i.length], finos: [desde[1], finos.i.length], folhas: copa, parte: 1 });
    if (J.folhagem) prontas.push({ x, z, R, alvo: novas, lenho: [0, 0], finos: [0, 0], folhas: vestir(novas, false, J.folhagem.quantas, J.folhagem.tam, J.folhagem.cores, 1), parte: 1 });
    return { moitas, forquilha, grossura };
  }
  // a cada quadro: folhas todas até PERTO metros do boneco (ou da câmera), diminuindo até LONGE; as que sobram crescem um pouco, para a copa não murchar.
  // SURGE: a faixa em que cada folha cresce de nada até inteira; FOLGA: quanto a lista leva a mais, para não ser refeita a cada passo
  const PERTO = 14, LONGE = 38, MINIMO = .4, SURGE = .14, FOLGA = .06, malhas = [], foco = fino ? fino.foco : { boneco: { value: new V() }, olho: { value: new V() }, aperto: { value: 0 }, florada: { value: 0 }, branca: { value: 0 }, ...luzDoSol };
  luzDoSol.paraSol.value = sol.shadow.matrix; luzDoSol.rumoSol.value = rumoSol;
  function pronto() {
    const malha = (d, mat, todos) => {
      if (!todos.length) return; const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3));
      if (d.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2));
      if (d.canto.length) { g.setAttribute('canto', new THREE.Float32BufferAttribute(d.canto, 3)); g.setAttribute('dono', new THREE.Float32BufferAttribute(d.dono, d === petalas ? 3 : 4)); }
      if (d.vez.length) { g.setAttribute('vez', new THREE.Float32BufferAttribute(d.vez, 1)); g.setAttribute('fase', new THREE.Float32BufferAttribute(d.fase, 1)); }
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(todos), 1));
      const o = new THREE.Mesh(g, mat); o.castShadow = true; cena.add(o); malhas.push([d, o, new Uint32Array(todos)]); return o;
    };
    // madeira: os galhos e os raminhos numa malha só
    const base = lenho.p.length / 3; for (const k of ['p', 'n', 'c', 'uv']) for (const v of finos[k]) lenho[k].push(v);
    const grossos = lenho.i.length; for (const v of finos.i) lenho.i.push(v + base); for (const t of prontas) t.finos = t.finos.map(v => v + grossos);
    const pau = malha(lenho, fino ? fino.casca() : new THREE.MeshLambertMaterial({ vertexColors: true }), lenho.i); if (pau) pau.receiveShadow = true;
    for (const [d, flor] of [[verdes, false], [novas, false], [flores, true]]) {
      if (!d.i.length) continue;
      const mat = new THREE.MeshLambertMaterial({ map: fino ? (flor ? fino.flor : fino.folha) : ramo(flor), vertexColors: true, alphaTest: .4, side: THREE.DoubleSide });
      if (flor) mat.defines = { FLOR: 1 }; else if (d === novas) mat.defines = { NOVA: 1 };
      mat.onBeforeCompile = sh => {
        // nas flores brancas o miolo é amarelado (o desenho é cinza, e nelas parecia sujeira)
        if (flor) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  if (min(vColor.g, vColor.b) > .7 * vColor.r) diffuseColor.rgb = mix(vec3(.62, .47, .2), diffuseColor.rgb, smoothstep(.24, .42, diffuseColor.r));');
        folhaAoSol(sh, foco, `
          float longe = min(distance(boneco.xz, dono.xy), length(vec3(olho.xz - dono.xy, max(0., olho.y - boneco.y - 9.)))) - dono.z;
          float parte = ${fino ? '1.; //' : ''} (1. - ${(1 - MINIMO).toFixed(2)} * clamp((longe - ${PERTO.toFixed(1)}) / ${(LONGE - PERTO).toFixed(1)}, 0., 1.)) * (1. - .35 * aperto);
          float tamanho = pow(parte, -.35) * smoothstep(0., 1., (parte * ${(1 + SURGE).toFixed(2)} - dono.w) / ${SURGE.toFixed(2)});
          #ifdef FLOR
            float aberta = florido(ponto()); tamanho *= smoothstep(vez - .02, vez + .13, aberta); // as flores abrem uma a uma, e se vão uma a uma
          #endif
          #ifdef NOVA
            float quando = ponto(); tamanho *= smoothstep(vez - .02, vez + .13, folhado(quando));
            vColor.rgb = mix(vColor.rgb, vec3(.72, .5, .09) * (.7 + .5 * vez), smoothstep(.68, .8, quando + .05 * vez)); // amarelam antes de cair
          #endif
          vec3 transformed = position + canto * (tamanho - 1.) + brisa(position, .085);`,
          'attribute vec3 canto;\nattribute vec4 dono;\nuniform vec3 boneco, olho;\nuniform float aperto;\n#if defined(FLOR) || defined(NOVA)\nattribute float vez;\n' + FLORADA + '#endif\n');
        fino?.luz(sh, flor);
      };
      if (flor && !fino) { // as pétalas que caem
        const solta = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }); // na frente do piso, que também é puxado (praca.js)
        solta.onBeforeCompile = sh => {
          iluminar(sh, false); sh.uniforms.florada = foco.florada; sh.uniforms.branca = foco.branca;
          sh.vertexShader = 'varying vec2 vFlor;\nvarying float vSeca;\nattribute vec3 canto, dono;\nattribute float vez;\n' + FLORADA + sh.vertexShader.replace('#include <begin_vertex>', `
            vSeca = step(3.5, fase); float idade = fract(ponto() - vez + 1.) * (fase > 1.5 ? ${VOLTA_BRANCO.toFixed(1)} : ${VOLTA.toFixed(1)}), dura = 5. + 4. * fract(position.x * 91.7), cai = clamp(idade / dura, 0., 1.), ar = 1. - cai, gira = (idade * 2.6 + position.z * 60.) * step(cai, .999);
            float fica = smoothstep(0., .4, idade) * (1. - smoothstep(14000., 18000., idade)); // some do chão depois de umas 4 horas
            vec3 transformed = mix(dono, position, vec3(cai, cai, cai)) + vec3(sin(idade * 1.7 + position.x * 50.), 0., cos(idade * 1.3 + position.z * 70.)) * .35 * ar * cai * 2.;
            transformed += vec3(canto.x * cos(gira), canto.x * sin(gira), canto.z) * fica; vFlor = uv;`);
          // a mesma florzinha de cinco pétalas da copa, com o miolo escuro (ramo), recortada na conta: não precisa de imagem
          sh.fragmentShader = 'varying vec2 vFlor;\nvarying float vSeca;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float raio = length(vFlor), volta = mod(atan(vFlor.y, vFlor.x), 1.2566) - .6283;
            if (vSeca > .5) { if (abs(vFlor.y) > .5 * (1. - vFlor.x * vFlor.x)) discard; } // folha seca, comprida
            else if (length(raio * vec2(cos(volta), sin(volta)) - vec2(.387, 0.)) > .32) discard;
            diffuseColor.rgb *= vSeca > .5 ? (abs(vFlor.y) < .05 ? .7 : 1.) : raio < .16 ? .4 : .8 + .3 * smoothstep(.16, .6, raio);`).replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
        };
        const chuva = malha(petalas, solta, petalas.i); chuva.castShadow = false; chuva.receiveShadow = true; chuva.frustumCulled = false;
      }
      const copas = malha(d, mat, d.i); if (d === novas) copas.castShadow = false; // sem receber sombra: ela já está pintada na cor das folhas. As novas não fazem: a sombra do ipê é a das flores, e fariam sombra nelas
    }
  }
  // aperto: 0 a 1, quanto o aparelho está sofrendo (a nitidez que ele aguenta). A lista do que desenhar só é refeita quando alguma árvore muda de faixa
  let vez = 0; const PARADA = parseFloat(new URLSearchParams(location.search).get('florada'));
  let lista = false, espera = 1, pressao = -1, antes = 0; // lista: falta refazer; espera: o quadro das sombras, com a copa inteira
  function cuidar(boneco, camera, sofre = 0, agora = 0, ja = false) {
    // o aperto muda devagar (uns 6 segundos de ponta a ponta), senão as copas todas mudavam de uma vez
    const passo = Math.min(.1, Math.max(0, (agora - antes) / 1000)) / 6; antes = agora; pressao = ja || pressao < 0 ? sofre : pressao + Math.max(-passo, Math.min(passo, sofre - pressao)); const aperto = pressao;
    if (vez) foco.florada.value = Number.isFinite(PARADA) ? PARADA : agora / 1000 / VOLTA % 1; else foco.florada.value = .5;
    foco.branca.value = Number.isFinite(PARADA) ? PARADA - FASE_BRANCO : agora / 1000 / VOLTA_BRANCO % 1;
    foco.mapaSol.value = sol.shadow.map ? sol.shadow.map.texture : null; foco.temSol.value = sol.shadow.map ? 1 : 0;
    foco.boneco.value.copy(boneco); foco.olho.value.copy(camera); foco.aperto.value = aperto;
    vez++; if (espera) { espera--; lista = true; return; }
    let mudou = lista;
    for (const t of prontas) {
      const d = Math.min(Math.hypot(boneco.x - t.x, boneco.z - t.z), Math.hypot(camera.x - t.x, camera.z - t.z, Math.max(0, camera.y - boneco.y - 9))) - t.R, k = Math.min(1, Math.max(0, (d - PERTO) / (LONGE - PERTO)));
      const falta = (1 - (1 - MINIMO) * k) * (1 - .35 * aperto) * (1 + SURGE); t.falta = Math.min(1, falta); if (t.falta > t.parte || t.falta < t.parte - 3 * FOLGA) mudou = true;
    }
    if (!mudou) return; lista = false; for (const t of prontas) t.parte = Math.min(1, t.falta + FOLGA); // todas de uma vez: a próxima só daqui a uns metros
    for (const [d, o, todos] of malhas) {
      if (d === petalas) continue;
      const indice = o.geometry.index; let n = 0; const por = (a, b) => { indice.array.set(todos.subarray(a, b), n); n += b - a; };
      for (const t of prontas) if (d === lenho) { por(...t.lenho); por(...t.finos); } else if (d === t.alvo) por(t.folhas[0], t.folhas[0] + Math.ceil((t.folhas[1] - t.folhas[0]) / 6 * t.parte) * 6);
      indice.needsUpdate = true; o.geometry.setDrawRange(0, n);
    }
  }
  // antes de refazer as sombras: todas as folhas de volta, senão a árvore de longe faria sombra rala. No quadro seguinte o cuidar tira as que sobram
  function inteiras() {
    if (!vez) return;
    for (const [d, o, todos] of malhas) if (d !== petalas) { o.geometry.index.array.set(todos); o.geometry.index.needsUpdate = true; o.geometry.setDrawRange(0, todos.length); }
    espera = 1;
  }
  // para a foto: as mesmas árvores, refeitas em outro grupo (uma por passo), e as do jogo escondidas enquanto isso
  function* fina(grupo, capricho) { const b = bosque(grupo, { sol, rumoSol }, { ...capricho, foco }); for (const p of pedidos) { b.plantar(p); yield; } b.pronto(); }
  const esconder = sim => { for (const [d, o] of malhas) if (d !== petalas) o.visible = !sim; };
  return { fina, esconder, get quantas() { return pedidos.length; }, plantar, pronto, cuidar, inteiras, luz: { mapaSol: foco.mapaSol, paraSol: foco.paraSol, rumoSol: foco.rumoSol, temSol: foco.temSol } };
}
