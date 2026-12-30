// Os bonecões do carnaval de São Luiz: o João Paulino e a Maria Angu passeiam pela praça toda, devagar e gingando: cada um
// para um lado, mudando de rumo, até se encontrarem; aí se cumprimentam com uma rodada, andam um pouco juntos e se separam de novo. Andam
// com os braços de pano soltos e a mão pesada. Quando a criançada chega perto, dão uma rodada no próprio lugar, de braços abertos,
// e quem estiver no alcance leva uma mãozada: sai voando, cai estirado longe dali e se levanta (passeio.js). Aparência pela foto do desfile mandada pelo usuário (dez. 2026):
// cabeça de papel machê, roupa de chita e a janelinha de tela no peito, por onde quem carrega olha. Uns 3,6 m de altura.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { sombraMole } from './tempo.js';
import { fazSombra } from './sombras.js';
import { MOVEIS, livre } from './passeio.js';
import { ANEL } from './praca.js';
import { horaCerta } from './programa.js';

const mat = (cor, mais = {}) => new THREE.MeshLambertMaterial({ color: cor, ...mais });
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let s = 7; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;

// chita: fundo de uma cor com flores redondas de pétalas, miolo e folhinhas
function chita(fundo, cores, { n = 26, tam = 20, folha = '#3f8a3a', arabesco = null } = {}) {
  const [c, g] = tela(256, 256); g.fillStyle = fundo; g.fillRect(0, 0, 256, 256);
  if (arabesco) { g.strokeStyle = arabesco; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = sorte() * 256, y = sorte() * 256, r = 8 + sorte() * 12; g.beginPath(); g.arc(x, y, r, 0, 4.2); g.stroke(); } }
  for (let i = 0; i < n; i++) {
    const x = sorte() * 256, y = sorte() * 256, r = tam * (.6 + sorte() * .6), cor = cores[i % cores.length];
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { // repete nas bordas, para a estampa emendar
      const px = x + dx, py = y + dy;
      g.fillStyle = folha; for (let k = 0; k < 2; k++) { const a = sorte() * 6.3; g.beginPath(); g.ellipse(px + Math.cos(a) * r * 1.1, py + Math.sin(a) * r * 1.1, r * .45, r * .2, a, 0, 7); g.fill(); }
      g.fillStyle = cor; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; g.beginPath(); g.ellipse(px + Math.cos(a) * r * .5, py + Math.sin(a) * r * .5, r * .42, r * .28, a, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(px, py, r * .3, 0, 7); g.fill();
      g.fillStyle = '#f7d34a'; g.beginPath(); g.arc(px, py, r * .2, 0, 7); g.fill();
    }
  }
  return c;
}
// listras da gola de babados
function listras(cores) { const [c, g] = tela(64, 16); cores.forEach((cor, i) => { g.fillStyle = cor; g.fillRect(i * 64 / cores.length, 0, 64 / cores.length + 1, 16); }); return c; }

// rosto pintado na cabeça (esfera): o meio da cara fica em u = .25 (frente, +z). desenhar(g, x, y): x, y em pixels a partir do meio da cara
function rosto(pele, desenhar) {
  const [c, g] = tela(512, 256); g.fillStyle = pele; g.fillRect(0, 0, 512, 256);
  const sombra = g.createRadialGradient(128, 128, 30, 128, 128, 190); sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(90,60,50,.16)'); // papel machê: mais claro no meio da cara
  g.fillStyle = sombra; g.fillRect(0, 0, 512, 256);
  g.save(); g.translate(128, 128); desenhar(g); g.restore();
  return tex(c);
}

// babado: cone aberto com a borda de baixo ondulada
function babado(rCima, rBaixo, h, ondas, material) {
  const geo = new THREE.CylinderGeometry(rCima, rBaixo, h, ondas * 4, 2, true), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), baixo = (h / 2 - v.y) / h, f = 1 + Math.sin(a * ondas) * .09 * baixo;
    p.setXYZ(i, v.x * f, v.y, v.z * f);
  }
  geo.computeVertexNormals(); return new THREE.Mesh(geo, material);
}

// o corpo de pano (do quadril de quem carrega até os ombros): ombros caídos, um pouco mais largo embaixo
const PERFIL = [[.6, .42], [.63, .8], [.6, 1.6], [.57, 2.2], [.52, 2.4], [.4, 2.52], [.16, 2.58], [.08, 2.6]].map(([r, y]) => new THREE.Vector2(r, y));
const raioEm = y => { for (let i = 1; i < PERFIL.length; i++) if (y <= PERFIL[i].y) { const a = PERFIL[i - 1], b = PERFIL[i]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); } return .1; };
const CABECA = { y: 3.15, a: .34, b: .42 }; // centro e semieixos da cabeça
const naCara = (yaw, elev, k = 1) => new THREE.Vector3(Math.sin(yaw) * Math.cos(elev) * CABECA.a * k, Math.sin(elev) * CABECA.b * k, Math.cos(yaw) * Math.cos(elev) * CABECA.a * k);

function montar({ roupa, manga, punho, pele, face, enfeitar, janela }) {
  const raiz = new THREE.Group(), corpo = new THREE.Group(), cabeca = new THREE.Group();
  raiz.add(corpo);
  // pernas de quem carrega, aparecendo embaixo do pano
  const pernas = [-1, 1].map(lado => {
    const p = new THREE.Group(); p.position.set(lado * .12, .55, 0); raiz.add(p);
    const calca = new THREE.Mesh(new THREE.CylinderGeometry(.075, .065, .5, 8).translate(0, -.27, 0), mat('#3d4a63')); calca.castShadow = true; p.add(calca);
    const sapato = new THREE.Mesh(new THREE.BoxGeometry(.11, .08, .25).translate(0, -.51, .05), mat('#2a2522')); sapato.castShadow = true; p.add(sapato);
    return p;
  });
  const pano = new THREE.Mesh(new THREE.LatheGeometry(PERFIL, 28), mat('#ffffff', { map: roupa, side: THREE.DoubleSide })); pano.castShadow = pano.receiveShadow = true; corpo.add(pano);
  const tampa = new THREE.Mesh(new THREE.CircleGeometry(.6, 28).rotateX(Math.PI / 2).translate(0, .43, 0), mat('#1d1a18')); corpo.add(tampa); // o escuro lá dentro, visto de baixo
  // a janelinha de tela no peito
  const yj = janela.y, rj = raioEm(yj);
  const vao = new THREE.Mesh(new THREE.PlaneGeometry(janela.w, janela.h), mat('#ffffff', { map: (() => { const [c, g] = tela(64, 64); g.fillStyle = '#3a302a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#9c7b63'; g.beginPath(); g.ellipse(32, 40, 15, 19, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,200,190,.55)'; g.lineWidth = 1; for (let i = 4; i < 64; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } return tex(c); })() }));
  vao.position.set(0, yj, rj + .012); corpo.add(vao);
  if (janela.moldura) for (const [w, h, x, y] of [[janela.w + .08, .05, 0, janela.h / 2 + .02], [janela.w + .08, .05, 0, -janela.h / 2 - .02], [.05, janela.h, janela.w / 2 + .02, 0], [.05, janela.h, -janela.w / 2 - .02, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), mat(janela.moldura)); m.position.set(x, yj + y, rj + .02); corpo.add(m);
  }
  // pescoço e cabeça
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(.085, .1, .42, 10), mat(pele)); pescoco.position.y = 2.78; corpo.add(pescoco);
  cabeca.position.y = CABECA.y + .08; cabeca.scale.setScalar(1.15); corpo.add(cabeca); // cabeção, como na foto
  const bola = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20).scale(CABECA.a, CABECA.b, CABECA.a), mat('#ffffff', { map: face })); bola.castShadow = true; cabeca.add(bola);
  enfeitar({ corpo, cabeca });
  fundir(cabeca, true); fundir(corpo, true);
  // braços: mangas compridas de pano, presas no ombro, soltas
  const bracos = [-1, 1].map(lado => {
    const b = new THREE.Group(); b.position.set(lado * .5, 2.42, 0); corpo.add(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, 1.25, 10).translate(0, -.62, 0), mat(manga)); m.castShadow = true; b.add(m);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.135, .13, .1, 10).translate(0, -1.2, 0), mat(punho)); b.add(p);
    const mao = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10).scale(1, 1.15, .85).translate(0, -1.36, 0), mat(pele)); b.add(mao); // a mão pesada
    return b;
  });
  const sombra = sombraMole(1.5, 1.5); raiz.add(sombra); fazSombra(raiz);
  return { raiz, corpo, bracos, pernas };
}

// ---------- Maria Angu ----------
function mariaAngu() {
  const face = rosto('#f4f1ec', g => {
    g.strokeStyle = '#1b1715'; g.lineWidth = 4; g.lineCap = 'round';
    for (const l of [-1, 1]) { g.beginPath(); g.moveTo(l * 8, -36); g.quadraticCurveTo(l * 24, -46, l * 40, -34); g.stroke(); } // sobrancelhas pretas finas
    g.fillStyle = '#1b1715'; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(l * 24, -20, 5, 4, 0, 0, 7); g.fill(); }
    g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(-20, 34); g.quadraticCurveTo(-8, 26, 0, 30); g.quadraticCurveTo(8, 26, 20, 34); g.quadraticCurveTo(0, 48, -20, 34); g.fill(); // batom vermelho
    g.fillStyle = 'rgba(230,120,120,.25)'; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 40, 12, 12, 0, 7); g.fill(); }
  });
  const roupa = tex(chita('#2a5cb8', ['#f39a3d', '#f6c84a', '#f08bb0', '#fbf3e3', '#e8632c'], { n: 22, tam: 22, folha: '#3d8f55', arabesco: '#5f8fe0' }), 3, 3);
  return montar({
    roupa, manga: '#2556d0', punho: '#2556d0', pele: '#f4f1ec', face, janela: { y: 1.48, w: .42, h: .36, moldura: '#63d2c6' },
    enfeitar({ corpo, cabeca }) {
      // gola de babados: renda branca, roxo, listrado colorido e vermelho
      const golas = [[.14, .3, .1, 2.69, mat('#f4f0f6')], [.24, .42, .1, 2.63, mat('#8e4fc4', { side: THREE.DoubleSide })], [.34, .52, .12, 2.55, mat('#ffffff', { map: tex(listras(['#f6c84a', '#3d8fe0', '#e85d9a', '#53c27a', '#f39a3d', '#8e4fc4']), 8, 1), side: THREE.DoubleSide })], [.46, .6, .1, 2.45, mat('#d6332b', { side: THREE.DoubleSide })]];
      for (const [a, b, h, y, m] of golas) { const o = babado(a, b, h, 12, m); o.position.y = y; corpo.add(o); }
      // nariz pequeno
      const nariz = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8).scale(1, 1.3, 1), mat('#f4f1ec')); nariz.position.copy(naCara(0, -.05, 1.02)); cabeca.add(nariz);
      // óculos de coração, lilás
      const coracao = new THREE.Shape(); coracao.moveTo(0, -.06); coracao.bezierCurveTo(-.03, -.03, -.075, 0, -.065, .035); coracao.bezierCurveTo(-.055, .07, -.01, .07, 0, .04); coracao.bezierCurveTo(.01, .07, .055, .07, .065, .035); coracao.bezierCurveTo(.075, 0, .03, -.03, 0, -.06);
      const lente = mat('#b386d9', { side: THREE.DoubleSide, emissive: '#3c1f55' });
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.ShapeGeometry(coracao, 8).scale(1.25, 1.25, 1), lente); o.position.copy(naCara(l * .27, .1, 1.04)); o.rotation.y = l * .3; cabeca.add(o); }
      const ponte = new THREE.Mesh(new THREE.BoxGeometry(.05, .008, .008), mat('#7a6a50')); ponte.position.copy(naCara(0, .14, 1.05)); cabeca.add(ponte);
      // cabelo de fitas de cetim laranja e amarelas, caindo até os ombros; franja na testa
      const FITAS = ['#f07a1e', '#f5a623', '#f6d04a', '#e8631c', '#fbe38a', '#f39a3d'].map(c => mat(c, { side: THREE.DoubleSide }));
      const touca = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .42).scale(CABECA.a * 1.04, CABECA.b * 1.04, CABECA.a * 1.04), FITAS[1]); cabeca.add(touca);
      for (let i = 0; i < 90; i++) {
        const franja = i < 14, yaw = franja ? (sorte() - .5) * 1.3 : .75 + sorte() * (Math.PI * 2 - 1.5), elev = franja ? .8 + sorte() * .25 : .25 + sorte() * .9;
        const L = franja ? .14 + sorte() * .1 : .45 + sorte() * .45, o = new THREE.Mesh(new THREE.BoxGeometry(.05, L, .006).translate(0, -L / 2, 0), FITAS[i % FITAS.length]);
        o.position.copy(naCara(yaw, elev, 1.05)); o.rotation.set(0, yaw, 0, 'YXZ'); o.rotateX(-.12 - sorte() * .25); o.rotateZ((sorte() - .5) * .5); cabeca.add(o);
      }
      // tiara de arame
      const arame = mat('#3b332c');
      const aro = new THREE.Mesh(new THREE.TorusGeometry(.2, .006, 4, 24).rotateX(Math.PI / 2), arame); aro.position.y = CABECA.b * .92; cabeca.add(aro);
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, o = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .14, 3), arame); o.position.set(Math.cos(a) * .2, CABECA.b * .92 + .06, Math.sin(a) * .2); o.rotation.z = Math.cos(a) * .3; o.rotation.x = -Math.sin(a) * .3; cabeca.add(o); }
    },
  });
}

// ---------- João Paulino ----------
function joaoPaulino() {
  const face = rosto('#f3dcd8', g => {
    for (const l of [-1, 1]) { // olhos grandes, azuis
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(l * 25, -22, 17, 14, 0, 0, 7); g.fill();
      g.fillStyle = '#2f8fe0'; g.beginPath(); g.arc(l * 25, -22, 10, 0, 7); g.fill();
      g.fillStyle = '#10161c'; g.beginPath(); g.arc(l * 25, -22, 4.5, 0, 7); g.fill();
      g.strokeStyle = '#8a6a5a'; g.lineWidth = 2; g.beginPath(); g.arc(l * 25, -24, 14, 3.6, 5.8); g.stroke();
    }
    g.fillStyle = '#d8312a'; g.beginPath(); g.moveTo(-30, 26); g.quadraticCurveTo(0, 22, 30, 26); g.quadraticCurveTo(0, 52, -30, 26); g.fill(); // o sorriso largo
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.moveTo(-24, 28); g.quadraticCurveTo(0, 25, 24, 28); g.lineTo(22, 34); g.quadraticCurveTo(0, 36, -22, 34); g.fill(); // dentes
    g.fillStyle = '#e2b13a'; g.fillRect(4, 27, 6, 7); // o dente de ouro
    g.strokeStyle = 'rgba(120,80,70,.5)'; g.lineWidth = 1; for (let x = -18; x <= 18; x += 6) { g.beginPath(); g.moveTo(x, 27); g.lineTo(x, 34); g.stroke(); }
    g.fillStyle = 'rgba(230,120,120,.3)'; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 42, 10, 13, 0, 7); g.fill(); }
  });
  const cetim = tex(chita('#e3462b', ['#d33a22'], { n: 10, tam: 18, folha: '#cc3d24', arabesco: '#c93a22' }), 3, 3);
  const florido = chita('#2549a8', ['#d8332f', '#f39bb0', '#fbf3e3', '#e8632c'], { n: 30, tam: 14, folha: '#2f7d46' });
  return montar({
    roupa: cetim, manga: '#e3462b', punho: '#2549a8', pele: '#f3dcd8', face, janela: { y: 1.45, w: .3, h: .34 },
    enfeitar({ corpo, cabeca }) {
      const azul = mat('#ffffff', { map: tex(florido, 1, 2) });
      // peitilho florido, colarinho de pontas e laço azul de fita
      const r0 = raioEm(1.9), peito = new THREE.Mesh(new THREE.BoxGeometry(.24, 1.05, .02), azul); peito.position.set(0, 1.97, r0 - .015); peito.rotation.x = -.06; corpo.add(peito);
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(.2, .22, .02), azul); o.position.set(l * .12, 2.53, .2); o.rotation.set(-.9, 0, l * .5); corpo.add(o); }
      const fita = mat('#2a55d8');
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.ConeGeometry(.06, .14, 4).rotateZ(l * Math.PI / 2), fita); o.position.set(l * .07, 2.46, .33); corpo.add(o); }
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(.03, .38, .01), fita); o.position.set(l * .05, 2.27, raioEm(2.27) + .015); o.rotation.z = l * .15; corpo.add(o); }
      // bolso florido no peito, do lado esquerdo dele
      const ab = .5, bolso = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .02), azul); bolso.position.set(-Math.sin(ab) * raioEm(1.95), 1.95, Math.cos(ab) * raioEm(1.95) + .01); bolso.rotation.y = -ab; corpo.add(bolso);
      // nariz grande, orelhas
      const pele = mat('#f3dcd8');
      const nariz = new THREE.Mesh(new THREE.SphereGeometry(.072, 12, 10).scale(1, 1.05, 1.15), pele); nariz.position.copy(naCara(0, -.02, 1.04)); cabeca.add(nariz);
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8).scale(.035, .09, .06), pele); o.position.set(l * CABECA.a * .98, .01, 0); cabeca.add(o); }
      // óculos redondos de arame
      const ouro = mat('#a8844e');
      for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(.068, .007, 5, 20), ouro); o.position.copy(naCara(l * .27, .1, 1.07)); o.rotation.y = l * .3; cabeca.add(o); }
      const ponte = new THREE.Mesh(new THREE.TorusGeometry(.025, .005, 4, 8, Math.PI), ouro); ponte.position.copy(naCara(0, .12, 1.08)); cabeca.add(ponte);
      // barba branca fofa: tufos em volta do queixo e nas bochechas, deixando a boca à mostra
      const barba = mat('#f6f3ef'), tufo = new THREE.IcosahedronGeometry(1, 1);
      for (let i = 0; i < 46; i++) {
        const yaw = (sorte() - .5) * 2.4, elev = -.25 - sorte() * .75;
        if (Math.abs(yaw) < .45 && elev > -.6) continue; // a boca
        const o = new THREE.Mesh(tufo, barba); o.position.copy(naCara(yaw, elev, 1.0)); o.scale.setScalar(.04 + sorte() * .035); cabeca.add(o);
      }
      // cartola de chita florida, com friso dourado e um pouco para trás
      const cartola = new THREE.Group(); cartola.position.set(0, CABECA.b * .72, -.02); cartola.rotation.x = -.12; cabeca.add(cartola);
      const flor = mat('#ffffff', { map: tex(chita('#2f6fd6', ['#e8452c', '#f6a623', '#f6d04a', '#e85d9a'], { n: 18, tam: 22, folha: '#2f8a4a' }), 3, 1) });
      const copa = new THREE.Mesh(new THREE.CylinderGeometry(.31, .29, .48, 20), flor); copa.position.y = .24; cartola.add(copa);
      const aba = new THREE.Mesh(new THREE.CylinderGeometry(.41, .41, .03, 24), flor); aba.position.y = .02; cartola.add(aba);
      const dourado = mat('#e0b448', { emissive: '#3a2a08' });
      for (const [r, y] of [[.41, .035], [.29, .06], [.31, .47]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, .014, 4, 24).rotateX(Math.PI / 2), dourado); o.position.y = y; cartola.add(o); }
      fundir(cartola, true);
    },
  });
}

// por onde os bonecões cabem: grade de meio metro na praça, com folga para a roda do pano, só o que se alcança a partir do anel
const CEL = .5, FOLGA = .75, METADE = 34;
// (montado aos poucos, um pedaço por quadro, para não travar a abertura no celular)
// pronta: a grade já feita (cabemEm), para quem não tem a praça montada (mapa.js)
function* terreno(centro, chao, naPraca, [ix, iz], pronta) {
  const n = METADE * 2 / CEL + 1, x0 = centro.x - METADE, z0 = centro.z - METADE, ok = new Uint8Array(n * n), cabe = [];
  const xz = c => [x0 + (c % n) * CEL, z0 + ((c / n) | 0) * CEL], cel = (x, z) => { const i = Math.round((x - x0) / CEL), k = Math.round((z - z0) / CEL); return i < 1 || k < 1 || i > n - 2 || k > n - 2 ? 0 : k * n + i; };
  const serve = (x, z) => {
    if (!naPraca(x, z) || !livre(x, z)) return false;
    const h = chao(x, z);
    for (let a = 0; a < 8; a++) { const px = x + Math.cos(a * Math.PI / 4) * FOLGA, pz = z + Math.sin(a * Math.PI / 4) * FOLGA; if (!livre(px, pz) || !(Math.abs(chao(px, pz) - h) < .3)) return false; }
    return true;
  };
  if (pronta) for (let c = 0; c < n * n; c++) ok[c] = +pronta[c]; else for (let c = 0; c < n * n; c++) { if (serve(...xz(c))) ok[c] = 1; if (c % 6 === 5) yield null; }
  if (pronta === '') return ok; // só a grade
  const VIZ = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1];
  const perto = (x, z) => { let m = 0, dm = Infinity; for (const c of cabe) { const [a, b] = xz(c), d = (a - x) ** 2 + (b - z) ** 2; if (d < dm) { dm = d; m = c; } } return m; };
  // de onde cada célula foi alcançada, saindo de c
  const espalhar = (c, ate = -1) => { const pai = new Int32Array(n * n).fill(-1), fila = [c]; pai[c] = c; for (let q = 0; q < fila.length && (ate < 0 || pai[ate] < 0); q++) for (const v of VIZ) { const m = fila[q] + v; if (ok[m] && pai[m] < 0) { pai[m] = fila[q]; fila.push(m); } } return [pai, fila]; };
  for (let c = 0; c < n * n; c++) if (ok[c]) cabe.push(c);
  if (cabe.length) { const [, fila] = espalhar(perto(ix, iz)); ok.fill(0); for (const c of fila) ok[c] = 1; cabe.length = 0; cabe.push(...fila); }
  const pode = (x, z) => !!ok[cel(x, z)];
  const reta = ([ax, az], [bx, bz]) => { const m = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let s = 1; s < m; s++) if (!pode(ax + (bx - ax) * s / m, az + (bz - az) * s / m)) return false; return true; };
  return {
    pode,
    // um lugar qualquer onde cabem; sorte(): 0 a 1
    algum(sorte) { for (let k = 0; k < 40; k++) { const x = x0 + sorte() * METADE * 2, z = z0 + sorte() * METADE * 2, p = xz(perto(x, z)); if (Math.hypot(p[0] - x, p[1] - z) < 1) return p; } return xz(cabe[0]); },
    // um lugar livre ao lado de p, para o par; null se não cabe
    vizinho(p, sorte) { const a = sorte() * 6.28; for (let k = 0; k < 12; k++) { const q = [p[0] + Math.cos(a + k * .524) * 1.9, p[1] + Math.sin(a + k * .524) * 1.9]; if (pode(...q) && reta(p, q)) return q; } return null; },
    // os cantos por onde passar de a até b
    rota(a, b) {
      const s = perto(...a), f = perto(...b), [pai] = espalhar(s, f); if (pai[f] < 0) return [];
      const pts = []; for (let c = f; c !== s; c = pai[c]) pts.push(xz(c)); pts.push(xz(s)); pts.reverse();
      const fora = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = i + 1; while (j < pts.length - 1 && reta(pts[i], pts[j + 1])) j++; fora.push(pts[j]); i = j; }
      return fora;
    },
  };
}

export function cabemEm(centro, chao, naPraca) { const g = terreno(centro, chao, naPraca, [0, 0], ''); let r; do r = g.next(); while (!r.done); return r.value.join(''); }

// ---------- o passeio combinado: todos os aparelhos fazem a mesma conta com a hora do servidor, então veem os dois no mesmo lugar sem trocar
// mensagens. O tempo é dividido em voltas de VOLTA segundos; o sorteio de cada uma sai do número dela. Em toda volta: juntos (o João Paulino
// escolhe o caminho, a Maria Angu vai com ele), soltos, e no fim os dois chegam ao ponto de encontro, onde começa a seguinte ----------
const VOLTA = 200, OI = 3.6, VEL = .85; // segundos; segundos do cumprimento; m/s
const sorteio = n => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), tamanho = r => r.reduce((l, p, i) => l + (i ? dist(p, r[i - 1]) : 0), 0);
function encontro(mapa, n) { const s = sorteio(n * 4 + 1); for (let k = 0; ; k++) { const p = mapa.algum(s), q = mapa.vizinho(p, s); if (q || k > 30) return [p, q || p]; } }
// caminhadas de um lugar a outro, com paradas, de `de` (no segundo t0) a `ate` (chegando no segundo t1): [{ ini, fim, pts }]
function* itinerario(mapa, de, ate, t0, t1, sorte) {
  const idas = [], foi = [de]; let t = t0, aqui = de;
  for (let k = 0; k < 12; k++) {
    const opcoes = Array.from({ length: 8 }, () => { const p = mapa.algum(sorte); return { p, nota: Math.min(20, ...foi.map(q => dist(p, q))) / 10 + sorte() }; }).sort((a, b) => b.nota - a.nota);
    let achou = null; yield null;
    for (const { p } of opcoes.slice(0, 4)) {
      const pts = mapa.rota(aqui, p); yield null; if (pts.length < 2) continue;
      const leva = tamanho(pts) / VEL, resto = tamanho(mapa.rota(p, ate)) / VEL; yield null;
      if (t + leva + resto + 3 <= t1) { achou = { pts, leva, para: .5 + sorte() * 2.5 }; aqui = p; break; }
    }
    if (!achou) break;
    foi.push(aqui); if (foi.length > 5) foi.shift(); idas.push(achou); t += achou.leva + achou.para;
  }
  const pts = mapa.rota(aqui, ate); idas.push({ pts, leva: tamanho(pts) / VEL, para: 0 }); t += idas.at(-1).leva;
  const sobra = Math.max(0, t1 - t) / Math.max(1, idas.length - 1), saida = []; t = idas.length > 1 ? t0 : Math.max(t0, t1 - idas[0].leva); // o tempo que sobra vai para as paradas
  for (const { pts, leva, para } of idas) { saida.push({ ini: t, fim: t + leva, pts }); t += leva + para + sobra; }
  return saida;
}
function* planejar(mapa, n) {
  const sorte = sorteio(n * 4 + 2), [a] = encontro(mapa, n), [b, bM] = encontro(mapa, n + 1), chega = VOLTA - OI;
  const joao = yield* itinerario(mapa, a, b, 1, chega, sorte);
  const separa = Math.min(100, (joao.find(i => i.fim > 28) || joao[0]).fim), q = onde(joao, separa); // separam-se numa parada
  const maria = yield* itinerario(mapa, mapa.vizinho(q, sorte) || q, bM, separa + .5, chega, sorteio(n * 4 + 3));
  const rodadas = [0, 1].map(() => Array.from({ length: 4 }, (_, k) => 15 + k * 45 + sorte() * 30)); // de vez em quando, uma rodada à toa
  return { joao, maria, separa, rodadas: rodadas.map(r => [...r.filter(t => t < chega - 6), chega + .4]) };
}
// onde está no segundo t do itinerário
function onde(idas, t) {
  let i = 0; while (i < idas.length - 1 && t >= idas[i + 1].ini) i++;
  const { ini, pts } = idas[i]; let s = Math.max(0, t - ini) * VEL;
  for (let k = 1; k < pts.length; k++) { const l = dist(pts[k], pts[k - 1]); if (s < l) { const f = s / l; return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]; } s -= l; }
  return pts.at(-1);
}

// centro: o meio do coreto; chao(x, z); naPraca(x, z); gente(): onde estão as pessoas, a primeira é o jogador; tapa(vx, vz): o jogador sai voando
// relogio(): a hora de todos, em segundos
export function bonecoes(cena, centro, { chao, naPraca, gente, tapa, relogio = () => horaCerta() / 1000, grade }) {
  const RODA = 2.2, VOLTAS = 2, ALCANCE = 2.5; // segundos e voltas de uma rodada; até onde a mão chega
  const volta = a => Math.atan2(Math.sin(a), Math.cos(a));
  const par = [{ ...mariaAngu(), fase: 0 }, { ...joaoPaulino(), fase: 1.7 }], [maria, joao] = par;
  // atraso: quanto parou por causa de alguém ou de uma rodada (depois anda mais ligeiro até acertar); fora: desvio do caminho, que some aos poucos
  for (const b of par) {
    b.pos = new THREE.Vector3(1e4, 0, 1e4); b.obst = { x: 1e4, z: 1e4, r: .75 }; MOVEIS.push(b.obst); cena.add(b.raiz); b.raiz.visible = false; b.raiz.traverse(o => { o.castShadow = false; }); // andam: a sombra guardada ficaria para trás
    Object.assign(b, { visto: new THREE.Vector3(1e4, 0, 1e4), dono: null, tinha: null, muda: 1, giro: 0, ligeiro: 0, roda: 0, calma: 0, abre: 0, acertou: false, rumo: 0, vel: 0, atraso: 0, espera: 0, fora: [0, 0] });
  }
  const rodar = b => { b.roda = 1e-6; b.acertou = false; b.calma = 5 + Math.random() * 4; };
  // o mapa e os planos são feitos aos poucos, 2 ms por quadro, para não travar
  const planos = new Map(); let mapa = null, posto = false, obra = null, fazendo = -1, T = NaN, vez = '', lado = 0, trilha = [];
  function trabalhar() {
    if (!obra) {
      if (!mapa) obra = terreno(centro, chao, naPraca, [centro.x + Math.cos(2.2) * ANEL, centro.z + Math.sin(2.2) * ANEL], grade);
      else {
        const n = Math.floor(T / VOLTA), falta = !planos.has(n) ? n : T - n * VOLTA > VOLTA - 60 && !planos.has(n + 1) ? n + 1 : null; if (falta === null) return;
        obra = planejar(mapa, falta); fazendo = falta;
      }
    }
    const ate = performance.now() + 2; let r; do r = obra.next(); while (!r.done && performance.now() < ate); if (!r.done) return;
    obra = null; if (!mapa) mapa = r.value; else { planos.set(fazendo, r.value); for (const k of planos.keys()) if (k < fazendo - 1) planos.delete(k); }
  }
  // o ponto do caminho na hora t, com as quinas arredondadas; null se o plano dessa volta não está pronto
  function caminhoDe(quem, t) {
    let x = 0, z = 0;
    for (let k = -2; k <= 2; k++) {
      const h = t + k * .25; let n = Math.floor(h / VOLTA), p = planos.get(n), s = h - n * VOLTA; // na emenda de uma volta com a outra
      if (!p) { n = Math.floor(t / VOLTA); p = planos.get(n); s = Math.min(VOLTA, Math.max(0, h - n * VOLTA)); } if (!p) return null;
      if (quem === 'maria') { n = Math.floor(t / VOLTA); p = planos.get(n); if (!p) return null; s = Math.min(VOLTA, Math.max(p.separa, h - n * VOLTA)); } // o caminho só dela vai da separação ao encontro
      const q = onde(p[quem], s); x += q[0] / 5; z += q[1] / 5;
    }
    return [x, z];
  }
  // chega perto de p, no máximo a v m/s
  function perseguir(b, [px, pz], v, dt) { const dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz), f = d > .05 ? Math.min(1, v * dt / d) : 0; b.pos.x += dx * f; b.pos.z += dz * f; }
  function seguir(b, quem, dt) {
    const fx = Math.sin(b.rumo), fz = Math.cos(b.rumo), barrado = gente().some(p => { const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz); return d < 2 && (dx * fx + dz * fz) / (d || 1) > .3; });
    b.espera = barrado ? b.espera + dt : Math.max(0, b.espera - dt * .5);
    if (b.roda || (barrado && b.espera < 3)) b.atraso = Math.min(9, b.atraso + dt); // espera um pouco; depois segue, senão se perde dos outros aparelhos
    else if (b.atraso) { const a = caminhoDe(quem, T - b.atraso), c = caminhoDe(quem, T - b.atraso + .3), parado = a && c && dist(a, c) < .02; b.atraso = Math.max(0, b.atraso - dt * (parado ? 3 : .35)); }
    const p = caminhoDe(quem, T - b.atraso) || caminhoDe(quem, T); if (!p) return;
    const l = Math.hypot(...b.fora), f = l ? Math.max(0, l - dt * .6) / l : 0; b.fora[0] *= f; b.fora[1] *= f;
    b.pos.x = p[0] + b.fora[0]; b.pos.z = p[1] + b.fora[1];
  }
  const LADO = 1.4;
  function andar(dt) {
    const certo = relogio(), era_ = T, falta = certo - T - dt, pulo = !(Math.abs(falta) < 40);
    // o relógio da rede treme e o celular engasga: acerta aos poucos, andando mais ligeiro (ou mais devagar), sem saltar. Só salta quem ficou muito tempo fora
    T = pulo ? certo : T + dt + Math.max(-.6 * dt, Math.min(.8 * dt, falta * dt));
    trabalhar();
    const n = Math.floor(T / VOLTA), plano = planos.get(n); if (!plano) return false;
    const s = T - n * VOLTA, era = vez; vez = s < plano.separa ? 'juntos' : s < VOLTA - OI ? 'soltos' : 'oi';
    const novo = pulo || !posto, antes = par.map(b => [b.pos.x, b.pos.z]);
    if (novo) for (const b of par) { b.fora = [0, 0]; b.atraso = b.roda = b.abre = 0; b.raiz.visible = true; } posto = true;
    seguir(joao, 'joao', dt);
    if (vez === 'juntos') {
      if (novo || era !== 'juntos') {
        lado = 0; trilha = []; if (novo) { for (let k = 24; k >= 0; k--) trilha.push(caminhoDe('joao', Math.max(n * VOLTA, T - k * .2))); [maria.pos.x, maria.pos.z] = trilha[Math.max(0, trilha.length - 13)]; if (dist([maria.pos.x, maria.pos.z], trilha.at(-1)) < 1) [maria.pos.x, maria.pos.z] = mapa.vizinho(trilha.at(-1), () => .5) || trilha[0]; }
      }
      const jp = [joao.pos.x, joao.pos.z]; if (!trilha.length || dist(trilha.at(-1), jp) > .15) { trilha.push(jp); if (trilha.length > 40) trilha.shift(); }
      // ao lado se couber; no aperto, atrás, pelo mesmo caminho
      const lx = jp[0] + Math.cos(joao.rumo) * LADO, lz = jp[1] - Math.sin(joao.rumo) * LADO; lado += ((mapa.pode(lx, lz) ? 1 : 0) - lado) * Math.min(1, dt * .9);
      const atras = trilha[Math.max(0, trilha.length - 13)], alvo = [atras[0] + (lx - atras[0]) * lado, atras[1] + (lz - atras[1]) * lado], d = dist(alvo, [maria.pos.x, maria.pos.z]);
      if (!maria.roda && (d > .35 || joao.vel > .1)) perseguir(maria, alvo, Math.min(1.3, d * 1.2), dt);
    } else {
      if (!novo && era === 'juntos') { const p = caminhoDe('maria', T); maria.fora = [maria.pos.x - p[0], maria.pos.z - p[1]]; maria.atraso = 0; }
      seguir(maria, 'maria', dt);
    }
    // um não entra no outro
    const dx = maria.pos.x - joao.pos.x, dz = maria.pos.z - joao.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.25 && d > .01) { const k = (1.25 - d) * Math.min(1, dt * 8) / d; for (const [b, l] of [[maria, 1], [joao, -1]]) if (mapa.pode(b.pos.x + dx * k * l, b.pos.z + dz * k * l)) { b.pos.x += dx * k * l; b.pos.z += dz * k * l; b.fora[0] += dx * k * l; b.fora[1] += dz * k * l; break; } }
    par.forEach((b, i) => {
      const ax = b.pos.x - antes[i][0], az = b.pos.z - antes[i][1], v = novo || !dt ? 0 : Math.hypot(ax, az) / dt, o = par[1 - i];
      b.vel += (v - b.vel) * Math.min(1, dt * 5);
      const quer = vez === 'oi' && b.vel < .3 ? Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z) : v > .15 ? Math.atan2(ax, az) : vez === 'juntos' && b === maria ? joao.rumo : null;
      if (novo) { const p = caminhoDe(i ? 'joao' : vez === 'juntos' ? 'joao' : 'maria', T + .5); if (p) b.rumo = Math.atan2(p[0] - b.pos.x, p[1] - b.pos.z); }
      else if (quer !== null) b.rumo += volta(quer - b.rumo) * Math.min(1, dt * 2.6);
      if (!b.dono && !b.roda && plano.rodadas[i].some(t => s >= t && s - (T - era_) < t)) rodar(b); // a rodada combinada
    });
    return true;
  }
  // donos: { joao, maria }: quem está dentro de cada um (passeio.js). O passeio combinado segue por baixo, só não aparece: quando a pessoa sai, ele volta para lá.
  // Na troca, ele encolhe onde estava e cresce onde vai ficar
  const MUDA = .55;
  const quadro = (dt, donos = {}) => {
    const pronto = andar(dt);
    for (const b of par) {
      const dono = donos[b === maria ? 'maria' : 'joao'] || null, quem = dono?.id || null; if (quem !== b.tinha) { b.tinha = quem; b.muda = b.visto.x < 1e3 ? 0 : MUDA * .4; b.roda = 0; b.calma = .8; }
      b.dono = dono; if (!pronto && !dono) { if (!posto) b.raiz.visible = false; continue; } b.raiz.visible = true;
      b.pos.y = chao(b.pos.x, b.pos.z); const indo = b.muda < MUDA * .4; b.muda = Math.min(MUDA, b.muda + dt); const u = b.muda / MUDA, fim = (u - .4) / .6, tam = u >= 1 ? 1 : u < .4 ? 1 - u / .4 : fim * (1 + Math.sin(fim * Math.PI) * .35);
      if (!indo) { const de = dono ? dono.posicao : b.pos, anda = dono && dt ? Math.min(8, Math.hypot(de.x - b.visto.x, de.z - b.visto.z) / dt) : 0; b.ligeiro += (anda - b.ligeiro) * Math.min(1, dt * 6); b.visto.copy(de); }
      const { x, y, z } = b.visto, vel = dono ? b.ligeiro : b.vel, k = Math.min(1, vel / VEL); b.obst.x = dono ? 1e4 : x; b.obst.z = dono ? 1e4 : z; // com alguém dentro, quem esbarra é a pessoa
      b.raiz.scale.setScalar(Math.max(.001, tam));
      b.fase += dt * Math.PI * 2 * (.25 + .7 * k) * (1 + Math.max(0, vel - VEL) * .22); // passo de quem carrega (gingado mesmo parado)
      // a rodada: quando alguém chega perto (depois de um respiro desde a última)
      b.calma -= dt;
      const perto = gente().some(p => Math.hypot(p.x - x, p.z - z) < ALCANCE && Math.abs(p.y - y) < 1.5);
      if (!b.dono && !b.roda && perto && b.calma < 0) rodar(b);
      let giro = 0, rapidez = 0;
      if (b.roda) {
        b.roda += dt / RODA; const u = Math.min(1, b.roda); giro = Math.PI * 2 * VOLTAS * (u * u * (3 - 2 * u)); rapidez = 6 * u * (1 - u) / 1.5; // 0 a 1
        if (b.roda >= 1) b.roda = 0;
      }
      // a mão é pesada: os braços demoram a abrir com o giro e a cair depois
      b.abre += (rapidez - b.abre) * Math.min(1, dt * (rapidez > b.abre ? 3.5 : 2));
      const abre = b.abre;
      // a mãozada: com os braços bem abertos, quem estiver no alcance é jogado para fora (uma vez por rodada)
      const eu = gente()[0];
      if (b.roda && abre > .55 && !b.acertou && eu && tapa) {
        const dx = eu.x - x, dz = eu.z - z, d = Math.hypot(dx, dz);
        if (d > .3 && d < ALCANCE + .1 && Math.abs(eu.y - y) < 1.5) { b.acertou = true; const rx = dx / d, rz = dz / d; tapa(rx * 3.4 + rz * 1.6, rz * 3.4 - rx * 1.6); }
      }
      const f = b.fase, ginga = .35 + .65 * k;
      b.raiz.position.set(x, y + Math.abs(Math.sin(f)) * .05 * ginga, z);
      b.raiz.rotation.y = (dono ? dono.rumo : b.rumo) + giro;
      b.corpo.rotation.set(.04 * k - abre * .08, Math.sin(f) * .1 * ginga, Math.sin(f) * .07 * ginga, 'YXZ'); // tomba de um lado para o outro e torce
      b.bracos.forEach((br, i) => { const l = i ? 1 : -1; br.rotation.set(Math.sin(f - .8) * .32 * l * ginga * (1 - abre), 0, l * (.1 + abre * 1.35 + Math.max(0, Math.sin(f) * l) * .12)); });
      b.pernas.forEach((p, i) => { p.rotation.x = Math.sin(f) * .42 * (i ? 1 : -1) * k; });
    }
  };
  const acha = qual => (qual === 'maria' ? maria : joao), pronta = b => !b.roda && b.calma <= 0 && b.muda >= MUDA;
  return { quadro, pose: qual => { const b = acha(qual); return { rumo: b.raiz.rotation.y, abre: b.abre, fase: b.fase, tam: b.raiz.scale.x }; }, // para quem desenha de outro jeito (mapa.js)
    altos: { joao: 4.2, maria: 3.95 }, lugar: qual => (acha(qual).raiz.visible ? acha(qual).visto : null), pronto: qual => pronta(acha(qual)),
    // a pessoa que está dentro mandou girar; pelaRede: o aviso de outra pessoa, que já esperou o respiro lá
    girar(qual, pelaRede) { const b = acha(qual); if (!b.dono || (pelaRede ? b.roda > 0 : !pronta(b))) return false; rodar(b); b.calma = RODA + .7; return true; },
    outros: par.map(b => ({ grupo: b.raiz, depois: () => b.pos.copy(b.raiz.position) })), onde: par.map(b => b.visto), get vez() { return vez; } };
}
