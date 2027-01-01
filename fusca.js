// O Fusca azul da padaria, com as medidas do de verdade: 4,03 m de comprimento, 1,54 de largura, 1,50 de altura e 2,40 entre os eixos, tudo escrito aqui em metros reais
// e encolhido no fim. O teto de lona está aberto, e é por ali que a pessoa aparece. De brinquedo, só a chave de corda e as flores de ipê, como nos outros.
// Quem mexe nele é brinquedos.js, com as mesmas peças do carrinho. A frente para +z; z = 0 no meio dos eixos.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { CORES, esmalte, tintas, tela, flor, chave as fazChave, peca } from './lata.js';

const K = .37, EIXO = 1.2, RR = .325, R = RR * K, LARGA = .155 * K, RODAS = [1, -1].flatMap(z => [-1, 1].map(l => ({ x: l * .648 * K, z: z * EIXO * K, raio: R, larga: LARGA, frente: z > 0, l, topo: .2 })));
const JEITO = { corre: 7.5, voa: 11, forca: 6.8, degrau: .24, pulo: 3.8, mola: 210, freio: 7.5, curso: .07, tomba: .2, agarra: .95 }; // macio, que balança
// a carroceria sem os para-lamas, da frente para trás: [z, altura no meio, meia largura, altura da cintura, embaixo]
const CORPO = [[1.86, .45, .3, .4, .33], [1.83, .52, .37, .42, .31], [1.76, .61, .41, .46, .29], [1.6, .75, .45, .54, .28], [1.35, .875, .475, .62, .28], [1.05, .955, .54, .7, .28], [.8, 1, .6, .77, .28], [.7, 1.025, .615, .79, .28], [.62, 1.12, .625, .8, .28], [.5, 1.27, .635, .81, .28], [.38, 1.385, .64, .82, .28], [.25, 1.45, .643, .83, .28], [0, 1.495, .645, .83, .28], [-.2, 1.5, .645, .83, .28], [-.5, 1.465, .645, .83, .28], [-.8, 1.365, .635, .82, .28], [-1.1, 1.205, .6, .79, .28], [-1.4, .985, .535, .72, .28], [-1.6, .8, .46, .62, .29], [-1.78, .61, .42, .5, .3], [-1.86, .48, .37, .41, .31], [-1.9, .41, .3, .38, .33]];
const lim = THREE.MathUtils.clamp;
// curva lisa por pontos [a, b], sem passar do ponto entre dois deles
function curva(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return x => { x = lim(x, p[0][0], p[n - 1][0]); let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t; return (1 + 2 * t) * u * u * p[i][1] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * p[i + 1][1] - t * t * u * h * m[i + 1]; };
}
const [ALTO, LARGO, CINTURA, BAIXO] = [1, 2, 3, 4].map(k => curva(CORPO.map(q => [q[0], q[k]]))), QUINA = 2.5;
const dolado = (z, y) => { const c = CINTURA(z), w = LARGO(z); if (y <= c) return w * (1 - .07 * ((c - y) / (c - BAIXO(z))) ** 2); return w * (1 - lim((y - c) / (ALTO(z) - c), 0, 1) ** QUINA) ** (1 / QUINA); }; // meia largura na altura y
const emcima = (x, z) => { const c = CINTURA(z); return c + (ALTO(z) - c) * (1 - lim(Math.abs(x) / LARGO(z), 0, 1) ** QUINA) ** (1 / QUINA); }; // altura no lugar (x, z)
const nalatura = (x, y, za, zb) => { for (let k = 0; k < 22; k++) { const m = (za + zb) / 2; if (emcima(x, m) > y) za = m; else zb = m; } return (za + zb) / 2; }; // o z em que a superfície passa por (x, y); za: do lado do teto

function malha(linhas, fecha = false) { // linhas: listas de pontos do mesmo tamanho
  const pos = [], uv = [], idx = [], n = linhas[0].length; linhas.forEach((l, i) => l.forEach((p, k) => { pos.push(...p); uv.push(k / (n - 1), i / (linhas.length - 1)); if (i && k) { const q = i * n + k, a = q - n - 1; idx.push(a, q - 1, a + 1, a + 1, q - 1, q); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (fecha) { const a = g.attributes.normal; for (let i = 0; i < linhas.length; i++) { const p = i * n, q = p + n - 1, v = new THREE.Vector3(a.getX(p) + a.getX(q), a.getY(p) + a.getY(q), a.getZ(p) + a.getZ(q)).normalize(); for (const k of [p, q]) a.setXYZ(k, v.x, v.y, v.z); } } return g;
}
function carroceria() {
  const zs = []; for (let i = 0; i <= 96; i++) zs.push(1.86 - 3.76 * (.5 - Math.cos(i / 96 * Math.PI) / 2) ); // mais fina nas pontas
  return malha(zs.map(z => { const w = LARGO(z), c = CINTURA(z), b = BAIXO(z), t = ALTO(z), meio = []; for (let k = 0; k <= 7; k++) { const y = b + (c - b) * k / 7; meio.push([dolado(z, y), y, z]); } for (let k = 1; k <= 18; k++) { const a = k / 18 * Math.PI / 2; meio.push([w * Math.cos(a) ** (2 / QUINA), c + (t - c) * Math.sin(a) ** (2 / QUINA), z]); } return [[0, b, z], ...meio, ...meio.slice(0, -1).reverse().map(([x, y, q]) => [-x, y, q]), [0, b, z]]; }), true);
}
// para-lama: em volta da roda, do bico até o estribo; [ângulo, distância do alto dele ao eixo da roda]
const PARALAMA = { frente: [[-5, .65], [10, .67], [30, .665], [50, .605], [70, .54], [90, .505], [115, .465], [140, .485], [160, .55], [176, .625]], tras: [[-5, .675], [10, .69], [30, .675], [50, .62], [70, .56], [90, .525], [115, .48], [140, .49], [160, .55], [176, .62]] };
function paralama(l, frente) {
  const raio = curva(frente ? PARALAMA.frente : PARALAMA.tras), s = frente ? 1 : -1, linhas = [], a0 = -5;
  for (let i = 0; i <= 40; i++) { const g = a0 + (176 - a0) * i / 40, a = g * Math.PI / 180, ro = raio(g), ri = Math.min(ro - .02, .375), fora = .775 - .05 * Math.max(0, 1 - (g - a0) / 45) ** 2 - .02 * Math.max(0, (g - 140) / 36), dentro = .28, linha = [];
    for (let k = 0; k <= 14; k++) { const t = k / 14 * Math.PI / 2, x = dentro + (fora - dentro) * Math.sin(t) ** .86, r = ri + (ro - ri) * Math.cos(t) ** .8; linha.push([l * x, RR + Math.sin(a) * r, s * (EIXO + Math.cos(a) * r)]); } linha.push([l * (fora - .025), RR + Math.sin(a) * (ri - .004), s * (EIXO + Math.cos(a) * (ri - .004))]); linhas.push(linha); }
  return malha(linhas);
}
// um contorno de quinas arredondadas, com n pontos, a partir de um polígono
function contorno(pts, r) { const s = new THREE.Path(), n = pts.length, ir = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(d / l, .5); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; pts.forEach((p, i) => { const a = ir(p, pts[(i + n - 1) % n], r), b = ir(p, pts[(i + 1) % n], r); i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(...p, ...b); }); s.closePath(); return s.getSpacedPoints(56).map(p => [p.x, p.y]); }
const chapa = (borda, por) => { const cx = borda.reduce((a, p) => a + p[0], 0) / borda.length, cy = borda.reduce((a, p) => a + p[1], 0) / borda.length; return malha(Array.from({ length: 7 }, (_, i) => borda.map(([a, b]) => por(cx + (a - cx) * Math.max(.001, i / 6), cy + (b - cy) * Math.max(.001, i / 6))))); }; // o miolo do contorno, deitado na superfície
const fio = (pts, r, fechado = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), fechado, 'centripetal'), Math.min(90, pts.length * 3), r, 6, fechado);
const entre = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export function fusca(mola, cor = CORES.fusca) {
  const g = new THREE.Group(), corpo = new THREE.Group(), fixo = new THREE.Group(), real = new THREE.Group(), { CROMO, LATAO, CREME, PRETO, PNEU } = tintas(), caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c), deitado = (r, c, n = 14) => new THREE.CylinderGeometry(r, r, c, n).rotateZ(Math.PI / 2); real.scale.setScalar(K); fixo.add(real);
  const COR = esmalte(cor, .12, { side: THREE.DoubleSide }), VERMELHO = new THREE.MeshPhongMaterial({ color: '#c8141c', emissive: '#4a0408', shininess: 90 }), AMBAR = new THREE.MeshPhongMaterial({ color: '#f09a2a', emissive: '#3a2004', shininess: 90 }), FAROL = new THREE.MeshPhongMaterial({ color: '#f4f4ea', emissive: '#4a4836', shininess: 110 }), VIDRO = esmalte('#22333f', .28, { side: THREE.DoubleSide }), RISCO = new THREE.MeshLambertMaterial({ color: '#2f6286' });
  peca(real, carroceria(), COR); for (const l of [-1, 1]) for (const f of [true, false]) peca(real, paralama(l, f), COR);
  // vidros: porta, janela de trás, para-brisa e o vidro traseiro, com a borracha e o friso
  const vidro = (borda, por) => { peca(real, chapa(borda, por(.004)), VIDRO); peca(real, fio(borda.slice(0, -1).map(p => por(.004)(...p)), .015, true), PRETO); peca(real, fio(borda.slice(0, -1).map(p => por(.013)(...p)), .0065, true), CROMO); };
  for (const l of [-1, 1]) { const por = d => (z, y) => [l * (dolado(z, y) + d), y, z]; vidro(contorno([[.47, .925], [.27, 1.29], [-.2, 1.325], [-.24, .925]], .07), por); vidro(contorno([[-.34, .925], [-.32, 1.315], [-.6, 1.24], [-.8, 1.08], [-.86, .93]], .08), por); }
  const deFrente = (za, zb, s) => d => (x, y) => [x, y + d * .5, nalatura(x, y, za, zb) + s * d]; vidro(contorno([[-.51, 1.075], [-.41, 1.35], [0, 1.385], [.41, 1.35], [.51, 1.075], [0, 1.06]], .09), deFrente(0, .72, 1)); vidro(contorno([[-.36, 1.12], [-.29, 1.34], [.29, 1.34], [.36, 1.12]], .1), deFrente(-.3, -1.5, -1));
  // o teto de lona aberto
  { const borda = contorno([[-.3, .2], [.3, .2], [.31, -.4], [-.31, -.4]], .1), por = d => (x, z) => [x, emcima(x, z) + d, z]; peca(real, chapa(borda, por(.005)), PRETO); peca(real, fio(borda.slice(0, -1).map(p => por(.008)(...p)), .016, true), CREME); for (const [z, r] of [[-.43, .032], [-.475, .038], [-.525, .032]]) peca(real, fio(entre(-.31, .31, 10).map(x => [x, emcima(x, z) + r * .6, z]), r), CREME); }
  // riscos das portas, do capô e da tampa do motor
  for (const l of [-1, 1]) {
    const lado = (pts, r, m, d = .001) => peca(real, fio(pts.map(([z, y]) => [l * (dolado(z, y) + d), y, z]), r, false), m);
    lado([[.52, .9], [.55, .7], [.55, .5], [.5, .37]], .005, RISCO); lado([[-.29, 1.36], [-.285, 1.1], [-.285, .8], [-.31, .55], [-.36, .37]], .005, RISCO); lado(entre(.5, -.36, 6).map(z => [z, .365]), .005, RISCO);
    lado(entre(1.5, -1.55, 34).map(z => [z, CINTURA(z) + .012]), .0085, CROMO, .003); // o friso da cintura
    peca(real, new THREE.CapsuleGeometry(.012, .1, 3, 8).rotateX(Math.PI / 2), CROMO, l * (dolado(-.17, .77) + .022), .765, -.17);
    const sobre = (pts, m, r) => peca(real, fio(pts.map(([x, z]) => [l * x, emcima(l * x, z) + .002, z]), r), m); sobre([[0, .74], [.25, .75], [.4, .82], [.43, 1], [.4, 1.25], [.33, 1.5], [.2, 1.7], [0, 1.78]], RISCO, .006); sobre([[0, -1.33], [.22, -1.34], [.33, -1.42], [.34, -1.56], [.28, -1.7], [.15, -1.79], [0, -1.81]], RISCO, .006); // capô e tampa
    // farol, dentro do para-lama, com o aro cromado; pisca em cima, grelhinha da buzina e lanterna atrás
    const farol = new THREE.Group(); peca(farol, new THREE.CylinderGeometry(.118, .125, .2, 26).rotateX(Math.PI / 2), COR, 0, 0, -.08); peca(farol, new THREE.TorusGeometry(.106, .017, 8, 30), CROMO, 0, 0, .02); peca(farol, new THREE.SphereGeometry(.102, 22, 10).scale(1, 1, .38), FAROL, 0, 0, .012); farol.position.set(l * .545, .665, 1.735); farol.rotation.x = -.14; real.add(farol);
    peca(real, new THREE.SphereGeometry(.036, 12, 8).scale(1, .8, 2), CROMO, l * .565, .842, 1.4); peca(real, new THREE.SphereGeometry(.03, 10, 8).scale(1, .8, 1), AMBAR, l * .565, .845, 1.462); peca(real, new THREE.SphereGeometry(.045, 14, 8).scale(1, .62, .3), CROMO, l * .5, .5, 1.845);
    peca(real, new THREE.SphereGeometry(.058, 14, 10).scale(1, 1.55, .75), CROMO, l * .585, .66, -1.778); peca(real, new THREE.SphereGeometry(.05, 14, 10).scale(1, 1.55, .8), VERMELHO, l * .585, .665, -1.796);
    peca(real, caixa(.2, .025, 1.22), PRETO, l * .665, .335, -.01); peca(real, caixa(.012, .03, 1.24), CROMO, l * .768, .336, -.01); // estribo
    peca(real, fio([[l * .62, .9, .5], [l * .7, .93, .53], [l * .73, .97, .53]], .007), CROMO); peca(real, new THREE.SphereGeometry(.055, 14, 8).scale(1, 1, .35), CROMO, l * .74, 1.0, .53); // retrovisor
    peca(real, fio([[l * .3, .27, -1.6], [l * .3, .265, -1.98]], .024), CROMO); peca(real, fio([[l * .1, 1.045, nalatura(l * .1, 1.045, 0, .85) + .015], [l * .4, 1.09, nalatura(l * .4, 1.09, 0, .85) + .018]], .006), PRETO); // escapamentos e limpadores
    for (let k = 0; k < 7; k++) peca(real, caixa(.014, .008, .085).rotateX(-.72), PRETO, l * (.045 + k * .03), emcima(.1, -1.24) + .003, -1.24); // as grelhas embaixo do vidro
  }
  peca(real, fio(entre(.78, 1.76, 14).map(z => [0, ALTO(z) + .004, z]), .009), CROMO); const escudo = peca(real, new THREE.CylinderGeometry(.045, .045, .02, 22), LATAO, 0, ALTO(1.63) + .012, 1.63); escudo.rotation.x = .85; peca(real, new THREE.CapsuleGeometry(.013, .09, 3, 8).rotateZ(Math.PI / 2), CROMO, 0, .6, 1.795); // friso, escudo liso e puxador do capô
  { const luz = peca(real, new THREE.SphereGeometry(.05, 14, 8).scale(1.5, .7, 1), COR, 0, .8, -1.63); luz.rotation.x = -.6; const placa = peca(real, caixa(.32, .11, .012), CREME, 0, .555, -1.86); placa.rotation.x = .35; } // luz da placa e a placa
  for (const s of [1, -1]) { // para-choques: lâmina, garras e o tubo de cima
    const F = s > 0 ? 1.975 : -2.055, arco = (y, d) => [[-.765, y, F - s * .3], [-.745, y, F - s * .15], [-.62, y, F - s * .045], [-.3, y, F - s * .008], [0, y, F], [.3, y, F - s * .008], [.62, y, F - s * .045], [.745, y, F - s * .15], [.765, y, F - s * .3]].map(([x, yy, z]) => [x, yy, z - s * d]);
    for (const [y, r, d] of [[.395, .03, .012], [.42, .034, 0], [.45, .03, .012]]) peca(real, fio(arco(y, d), r), CROMO); peca(real, fio([[-.6, .45, F - s * .06], [-.52, .56, F - s * .04], [-.3, .565, F - s * .01], [0, .565, F], [.3, .565, F - s * .01], [.52, .56, F - s * .04], [.6, .45, F - s * .06]], .014), CROMO); for (const l of [-1, 1]) peca(real, new THREE.CapsuleGeometry(.03, .17, 4, 10), CROMO, l * .3, .48, F + s * .02);
  }
  { const flores = tela(512, 128, (k, w, h) => { k.clearRect(0, 0, w, h); for (const [x, y, r] of [[.2, .6, 38], [.5, .48, 56], [.8, .6, 36]]) flor(k, x * w, y * h, r, x * 9); }), m = new THREE.MeshLambertMaterial({ map: flores, transparent: true, alphaTest: .5, side: THREE.DoubleSide }); for (const l of [-1, 1]) peca(real, malha(entre(.5, .66, 4).map(y => entre(.32, -.1, 8).map(z => [l * (dolado(z, y) + .004), y, z]))), m); } // um raminho de ipê em cada porta
  fundir(fixo); corpo.add(fixo); g.add(corpo);
  const corda = new THREE.Group(), chave = fazChave(); fundir(chave); chave.scale.setScalar(.42); corda.position.set(0, .7 * K, -1.7 * K); corda.rotation.y = Math.PI / 2; corda.add(chave); corpo.add(corda); // a chave de corda, na tampa do motor
  const volante = new THREE.Group(); corpo.add(volante); // por dentro, não se vê
  const rodas = RODAS.map(r => {
    const eixo = new THREE.Group(), roda = new THREE.Group(), L = LARGA / 2, perfil = [[R * .62, -L * .8], [R * .8, -L], [R * .94, -L * .88], [R, -L * .55], [R, L * .55], [R * .94, L * .88], [R * .8, L], [R * .62, L * .8]].map(([a, b]) => new THREE.Vector2(a, b));
    peca(roda, new THREE.LatheGeometry(perfil, 28).rotateZ(Math.PI / 2), PNEU); peca(roda, new THREE.RingGeometry(R * .64, R * .84, 30).rotateY(r.l * Math.PI / 2), CREME, r.l * (L * 1.02)); peca(roda, deitado(R * .64, LARGA * .78, 26), CREME); peca(roda, new THREE.TorusGeometry(R * .62, R * .025, 5, 28).rotateY(Math.PI / 2), CROMO, r.l * L * .84); peca(roda, new THREE.SphereGeometry(R * .4, 20, 10).scale(.36, 1, 1), CROMO, r.l * L * .78); // banda branca e calota
    for (let k = 0; k < 10; k++) peca(roda, caixa(.003, R * .06, R * .13).translate(0, R * .52, 0).rotateX(k * Math.PI / 5), PRETO, r.l * L * .79);
    fundir(roda); eixo.position.set(r.x, R, r.z); eixo.add(roda); g.add(eixo); peca(eixo, deitado(.01, .16, 7), PRETO, -r.l * .1);
    return { ...r, eixo, roda, mola: peca(g, mola(.018, 4, .006), CREME, r.l * .12, R, r.z) };
  });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, corpo, rodas, volante, chave, jeito: JEITO, banco: [0, .2, -.03], fogo: [.11, .1, -.77] };
}
