// As colunas de ferro e as lanternas do Coreto Elpídio dos Santos, desenhadas por fotos: a coluna lisa de esmalte azul, os dois barris de gomos laranja,
// as mãos-francesas vazadas, a voluta e a lanterna branca de seis lados, de vidro transparente. Medidas em metros.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { brilho, iluminar } from './noite.js';

export const GROSSURA = .11, FORA = .44; // o raio da coluna; a distância do meio dela à lanterna
const GOMOS = 7, BARRIL = .42; // cada barril: quantos gomos e a altura
const LARANJA = '#ee6325', BRANCO = '#efeee8';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const tubo = (pontos, r, partes = 10, lados = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), partes, r, lados);
const vara = (a, b, r) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 4);
const torno = (perfil, lados) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados);
const quina = (k, r, y) => V(Math.cos(k * Math.PI / 3) * r, y, Math.sin(k * Math.PI / 3) * r);

function tinta(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  let s = 23; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647; // sempre o mesmo desenho
  pintar(c.getContext('2d'), sorte);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// esmalte: o único material com reflexo; recebe a luz dos lampiões como os foscos
function esmalte(map, reflexo) { const m = new THREE.MeshPhongMaterial({ map, specular: reflexo, shininess: 38 }); m.onBeforeCompile = iluminar; return m; }

// a pintura da coluna inteira, do piso ao forro. barris: a altura da base de cada um, para a sombra e o escorrido embaixo deles
function azul(altura, barris) {
  const W = 256, H = 1024, em = y => H * (1 - y / altura);
  return tinta(W, H, (p, sorte) => {
    p.fillStyle = '#2676d4'; p.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) { const x = sorte() * W, y = sorte() * H, t = 14 + sorte() * 40, g = p.createRadialGradient(x, y, 0, x, y, t), c = k % 2 ? '10,40,105' : '150,200,250'; g.addColorStop(0, `rgba(${c},.09)`); g.addColorStop(1, `rgba(${c},0)`); p.fillStyle = g; p.fillRect(x - t, y - t, t * 2, t * 2); } // a tinta desigual, em manchas leves
    const sombra = (y, d, cor) => { const g = p.createLinearGradient(0, em(y), 0, em(y - d)); g.addColorStop(0, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); p.fillStyle = g; p.fillRect(0, em(y), W, em(y - d) - em(y)); };
    sombra(altura, .5, 'rgba(8,24,70,.55)');
    for (const y of barris) {
      sombra(y, .16, 'rgba(8,24,64,.5)');
      for (let k = 0; k < 9; k++) { p.fillStyle = `rgba(20,40,80,${.05 + sorte() * .09})`; p.fillRect(sorte() * W, em(y), 2 + sorte() * 5, 30 + sorte() * 80); } // o escorrido da chuva
    }
    // o pé: poeira do piso e a tinta batida, mostrando a de baixo e o ferro
    const pe = p.createLinearGradient(0, H, 0, em(.4)); pe.addColorStop(0, 'rgba(105,92,78,.6)'); pe.addColorStop(.3, 'rgba(105,92,78,.2)'); pe.addColorStop(1, 'rgba(105,92,78,0)'); p.fillStyle = pe; p.fillRect(0, em(.4), W, H);
    for (let k = 0; k < 30; k++) { // cada lasca: uns pedacinhos irregulares, quase todas perto do piso
      const x = 8 + sorte() * (W - 16), y = em(.02 + sorte() ** 3 * .9), cor = k % 4 ? '#1a549f' : '#5a463c';
      for (let q = 0, n = 2 + sorte() * 4; q < n; q++) { const a = x + sorte() * 5, b = y + sorte() * 6, l = 1 + sorte() * 2, h = 1 + sorte() * 2; p.fillStyle = 'rgba(160,205,248,.35)'; p.fillRect(a, b + 1, l, h); p.fillStyle = cor; p.fillRect(a, b, l, h); }
    }
  });
}
// a do barril: a tinta mais escura no fundo de cada gomo, onde junta poeira
const laranja = () => tinta(128, 256, (p, sorte) => {
  p.fillStyle = LARANJA; p.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 160; k++) { p.fillStyle = k % 2 ? 'rgba(120,30,5,.08)' : 'rgba(255,190,120,.09)'; p.fillRect(sorte() * 128, sorte() * 256, 8 + sorte() * 40, 1 + sorte() * 3); }
  const passo = 256 / GOMOS;
  for (let k = 0; k <= GOMOS; k++) { const y = k * passo, g = p.createLinearGradient(0, y - passo * .36, 0, y + passo * .36); g.addColorStop(0, 'rgba(120,30,6,0)'); g.addColorStop(.5, 'rgba(120,30,6,.5)'); g.addColorStop(1, 'rgba(120,30,6,0)'); p.fillStyle = g; p.fillRect(0, y - passo * .36, 128, passo * .72); }
  for (let k = 0; k < 14; k++) { p.fillStyle = 'rgba(92,40,20,.55)'; p.fillRect(sorte() * 128, (Math.floor(sorte() * GOMOS) + .5) * passo + sorte() * 8 - 4, 2 + sorte() * 3, 1 + sorte() * 2); }
});

function barril(y) {
  const perfil = [], h = BARRIL / GOMOS, PARTES = 5;
  for (let k = 0; k < GOMOS; k++) for (let i = 0; i <= PARTES; i++) {
    if (i === PARTES && k < GOMOS - 1) continue;
    const t = (k + i / PARTES) / GOMOS, bojo = GROSSURA * (1.13 + .47 * Math.sin(Math.PI * Math.min(1, t / 1.1)) ** 1.15); // mais largo acima do meio
    perfil.push([bojo + .011 * Math.sin(Math.PI * i / PARTES), y + h * (k + i / PARTES)]);
  }
  const g = torno(perfil, 18), uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - y) / BARRIL);
  return g;
}

// a lanterna, pendurada em (0, 0): devolve o ferro branco, os vidros e a lâmpada
function lanterna(k = 1) {
  const RB = .062, RA = .15, YB = -.5, YA = -.17, YC = -.055, RC = .05, ferro = [];
  for (let i = 0; i < 6; i++) {
    ferro.push(vara(quina(i, RB, YB), quina(i, RA, YA), .0085), vara(quina(i, RA, YA), quina(i, RC, YC), .008));
    for (const [r, y, g] of [[RB, YB, .009], [RA, YA, .013], [RC, YC, .008]]) ferro.push(vara(quina(i, r, y), quina(i + 1, r, y), g));
  }
  ferro.push(torno([[0, -.575], [.012, -.565], [.02, -.55], [.01, -.535], [.035, -.52], [.062, -.505], [.055, -.49], [0, -.488]], 8)); // o copo e o pingente
  ferro.push(torno([[.052, -.06], [.066, -.05], [.05, -.035], [.022, -.022], [.03, -.01], [.012, .004], [.008, .03], [0, .035]], 8)); // o chapeuzinho
  const vidro = new THREE.CylinderGeometry(RA - .004, RB - .002, YA - YB, 6, 1, true, Math.PI / 2).translate(0, (YA + YB) / 2, 0);
  const alto = new THREE.CylinderGeometry(RC - .002, RA - .004, YC - YA, 6, 1, true, Math.PI / 2).translate(0, (YA + YC) / 2, 0);
  const lampada = mergeGeometries([new THREE.SphereGeometry(.038, 10, 8).scale(1, 1.25, 1).translate(0, -.29, 0), new THREE.CylinderGeometry(.018, .022, .13, 8).translate(0, -.4, 0)]);

  return [mergeGeometries(ferro), mergeGeometries([vidro, alto]), lampada].map(g => g.scale(k, k, k));
}

// a voluta que segura a lanterna, com x para fora do coreto; o braço fica na altura y
function voluta(y) {
  const r = GROSSURA, bola = (x, h, t) => new THREE.SphereGeometry(t, 8, 6).translate(x, h, 0);
  const placa = (h, w, e, c) => new THREE.BoxGeometry(e, h, w).translate(r + e / 2 - .012, c, 0);
  return mergeGeometries([
    placa(.6, .1, .03, y - .06), placa(.5, .055, .05, y - .06), placa(.05, .125, .045, y + .24), placa(.05, .125, .045, y - .36), // a chapa em relevo na coluna
    tubo([V(r, y - .02), V(r + .1, y + .035), V(r + .2, y + .005), V(FORA - .04, y + .02), V(FORA, y + .035)], .019, 12),
    tubo([V(r + .02, y - .3), V(r + .075, y - .24), V(r + .1, y - .13), V(r + .17, y - .04), V(r + .235, y - .055), V(r + .23, y - .11), V(r + .185, y - .105), V(r + .19, y - .07)], .015, 18), // a volta que enrola embaixo do braço
    tubo([V(r + .09, y - .16), V(r + .14, y - .175), V(r + .15, y - .14)], .011, 6), // a folha
    bola(FORA, y + .04, .032), torno([[.016, 0], [.026, .03], [.012, .055], [.016, .075], [0, .12]], 8).translate(FORA, y + .06, 0),
    new THREE.CylinderGeometry(.007, .007, .08, 5).translate(FORA, y - .02, 0),
  ]);
}

// a mão-francesa vazada embaixo do rendilhado: x corre da coluna para o meio do vão, y = 0 é o alto
export function maoFrancesa(L = .4, H = .36) {
  const partes = [new THREE.BoxGeometry(L, .026, .035).translate(L / 2, -.013, 0), new THREE.BoxGeometry(L * .86, .018, .03).translate(L * .43, -.075, 0), new THREE.BoxGeometry(.024, H, .035).translate(.012, -H / 2, 0)];
  for (let k = 0; k < 5; k++) partes.push(new THREE.TorusGeometry(.021, .007, 4, 8).translate(.05 + k * .066, -.045, 0));
  partes.push(tubo([V(L * .86, -.08), V(L * .6, -.12), V(L * .42, -.2), V(L * .26, -.29), V(.02, -H + .01)], .014, 10, 5), new THREE.TorusGeometry(.068, .012, 5, 14).translate(.103, -.155, 0), new THREE.TorusGeometry(.026, .009, 4, 10).translate(.052, -.258, 0));
  return mergeGeometries(partes);
}

// o rendilhado entre as colunas: a faixa de argolas emendadas, com uma ponta de lança em cada emenda e as varetas até o friso do alto;
// 24 cm de largura que se repetem (o resto é vazado)
export const ALTO_RENDA = .44, LARGO_RENDA = .24;
export function renda(cor) {
  const t = tinta(256, 512, p => {
    const Y = m => 512 * (1 - m / ALTO_RENDA), k = 256 / LARGO_RENDA; p.strokeStyle = p.fillStyle = cor;
    p.globalAlpha = .012; p.fillRect(0, 0, 256, 512); p.globalAlpha = 1; // o vazado já na cor do ferro: sem isso, de longe a beirada escurecia
    for (let i = 0; i <= 2; i++) {
      const x = i * 128, topo = i % 2 ? .27 : .225;
      p.lineWidth = 21; if (i < 2) { p.beginPath(); p.ellipse(x + 64, Y(.073), 47, 50, 0, 0, 7); p.stroke(); }
      p.fillRect(x - 22, Y(.073) - 11, 44, 22); // a emenda das argolas
      p.beginPath(); p.moveTo(x - 36, Y(.145)); p.quadraticCurveTo(x - 13, Y(.165), x - 12, Y(topo - .03)); p.lineTo(x, Y(topo)); p.lineTo(x + 12, Y(topo - .03)); p.quadraticCurveTo(x + 13, Y(.165), x + 36, Y(.145)); p.fill(); // a ponta
      p.fillRect(x - .0085 * k, 0, .017 * k, Y(.15));
    }
  });
  return new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide }); // de beirada suave: fina assim, cortada no alphaTest ela tremia no celular
}

export const pinturaLaranja = () => new THREE.MeshLambertMaterial({ color: LARANJA });

// g: o grupo do coreto; cantos: os pontos do piso onde ficam as colunas, com o ângulo de cada um; barris: a altura da base de cada barril; braco: a do braço
export function colunasDeFerro(g, cantos, { piso, altura, barris, braco, tinta: cor }) {
  const mAzul = esmalte(azul(altura, barris), '#5b6f8c'), mBarril = esmalte(laranja(), '#6b4a3c');
  const branco = new THREE.MeshLambertMaterial({ color: BRANCO });
  const vidro = brilho(new THREE.MeshLambertMaterial({ color: '#dfeaf0', emissive: '#ffd48a', transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }), 0, 1.5);
  const luz = brilho(new THREE.MeshLambertMaterial({ color: '#fbf8ee', emissive: '#ffe2a8' }), .12, 1.6);
  const [ferro, vidros, lampada] = lanterna(), lustre = lanterna(1.5);
  const pecas = [
    [new THREE.CylinderGeometry(GROSSURA, GROSSURA, altura, 20, 1, true).translate(0, altura / 2, 0), mAzul],
    [mergeGeometries(barris.map(barril)), mBarril], [voluta(braco), cor],
    ...[[ferro, branco], [vidros, vidro], [lampada, luz]].map(([geo, m]) => [geo.translate(FORA, braco - .06, 0), m]),
  ];
  for (const { x, z, a } of cantos) { const c = new THREE.Group(); c.position.set(x, piso, z); c.rotation.y = -a; for (const [geo, m] of pecas) c.add(new THREE.Mesh(geo, m)); g.add(c); }
  // a do meio, maior e creme, na haste que desce do sol do forro
  const meio = new THREE.Group(), creme = new THREE.MeshLambertMaterial({ color: '#e6dcc0' }); meio.position.set(0, piso + altura + .18, 0); g.add(meio);
  meio.add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .6, 6).translate(0, .3, 0), creme), new THREE.Mesh(lustre[0], creme), new THREE.Mesh(lustre[1], vidro), new THREE.Mesh(lustre[2], luz));
}
