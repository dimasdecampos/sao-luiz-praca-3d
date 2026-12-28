// O interior da Matriz São Luís de Tolosa, a partir do Street View de dentro (set. 2014, depois da reconstrução):
// nave com abóbada pintada de azul com frisos creme e cruzes, arcos dos dois lados sobre pilares com pilastras, naves
// laterais com altares de toalha verde, coro sobre a entrada com guarda-vento de madeira e vidro, piso de ladrilho
// hidráulico (creme, verde e vermelho), bancos de madeira avermelhada, lustres, e no fundo o presbitério mais alto,
// com a grade de mármore branco, o altar e o retábulo branco e dourado entre dois vitrais azuis.
// Só é baixado quando o boneco chega perto da porta (cidade.js). Tudo fica no sistema da igreja (escadas.js):
// k para a frente (a porta), lz para o lado, y a partir do piso do adro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { iluminar, QUENTE, NA_IGREJA } from './noite.js';

// aqui dentro a luz vem sempre do mesmo lado: o sol que anda na praça (noite.js) atravessaria as paredes e deixaria o altar no escuro
const luzDeDentro = sh => {
  iluminar(sh, false);
  // à noite, a mesma luz do chão à abóbada (o mapa das luzes da praça para no meio da parede, para não clarear o telhado)
  const deFora = /vec4 lampiao = texture2D[^;]+;\s*float perto = [^;]+;/;
  sh.fragmentShader = sh.fragmentShader.replace(deFora, `vec4 lampiao = vec4(${QUENTE.map(c => (c * NA_IGREJA).toFixed(4)).join(', ')}, 1.); float perto = 1.;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
      reflectedLight.directDiffuse = directionalLights[0].color * .73 * max(0., dot(inverseTransformDirection(normal, viewMatrix), vec3(-.582, .733, -.352))) * BRDF_Lambert(diffuseColor.rgb);
      reflectedLight.indirectDiffuse *= 1.17;
    #endif`);
};
import { semSoleira } from './modelos.js';

// igreja: o sistema da Matriz (escadas.js); escala: a da Matriz em cidade.js
export function montarInterior(igreja, escala) {
  const { F, W } = igreja;
  const DW = 2.1 * escala, DH = 4.3 * escala; // vão da porta (modelos.js)
  const kF = F - .6 * escala - .03, kB = -F + .6, WI = W / 2 - .55; // faces de dentro da frente, do fundo e dos lados
  const NV = 5.5, PIL = .9, ARCO = 5, TOPO = 9.8, FORRO = 9.2, CUME = 11.8; // meia largura da nave, pilar, nascença dos arcos, cornija, forro das laterais, alto da abóbada
  const kCoro = F - 5.2, kCruz = -11, kPres = -14.5, kAlto = kPres - 2, ALTO = .6; // coro, último pilar, degraus do presbitério e o piso dele
  const PILARES = Array.from({ length: 6 }, (_, i) => kCoro + (kCruz - kCoro) * i / 5);
  const FILEIRAS = []; for (let k = kCruz + 1.6; k <= kCoro - 1.2; k += 1) FILEIRAS.push(k);
  const BANCOS = [[1, NV - .5]]; // de lz a lz, dos dois lados: só duas fileiras, uma de cada lado do corredor; as naves laterais ficam livres (usuário, 28/12/2026)
  const ALTARES = [9.25, 0, -8]; // altares laterais, encostados nas paredes de fora
  const JANELAS = [13.5, 5, -5].map(k => k * escala / 1.15); // as janelas das laterais, nos mesmos lugares de fora

  // ---------- materiais ----------
  const lam = (cor, brilho = '#3a2a12', extra = {}) => new THREE.MeshLambertMaterial({ color: cor, emissive: brilho, ...extra });
  const luz = cor => new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide });
  const M = {
    parede: lam('#efd3a0'), pilastra: lam('#f5e2bc'), branco: lam('#fbf5e6', '#4a4232'), marmore: lam('#eeebe4', '#3c3a36'),
    madeira: lam('#7b3020', '#1e0c06'), escura: lam('#5a2516', '#140804'), ouro: lam('#d6aa45', '#4a3410'), verde: lam('#2f7a52', '#0e2418'),
    ferro: lam('#3a3632', '#121110'), vidro: luz('#fff3d6'), cristal: luz('#fff7e0'), azul: luz('#4f7fd0'), manto: lam('#3f5f9e', '#101a30'),
    pele: lam('#e2c4a0', '#30261a'), vermelho: lam('#8e2a26', '#200806'),
  };
  const pecas = new Map(); // material → geometrias (viram uma malha só)
  const por = (geo, m) => { (pecas.get(m) || pecas.set(m, []).get(m)).push(geo.index ? geo.toNonIndexed() : geo); };
  // caixa de k0 a k1, de y0 a y1, de l0 a l1
  const caixa = (k0, k1, y0, y1, l0, l1, m) => por(new THREE.BoxGeometry(Math.abs(k1 - k0), Math.abs(y1 - y0), Math.abs(l1 - l0)).translate((k0 + k1) / 2, (y0 + y1) / 2, (l0 + l1) / 2), m);
  const dosLados = f => { f(1); f(-1); };
  const cil = (r0, r1, h, k, y, l, m, n = 8) => por(new THREE.CylinderGeometry(r0, r1, h, n).translate(k, y + h / 2, l), m);
  const bola = (r, k, y, l, m) => por(new THREE.SphereGeometry(r, 8, 6).translate(k, y, l), m);
  const cone = (r, h, k, y, l, m, n = 6) => por(new THREE.ConeGeometry(r, h, n).translate(k, y + h / 2, l), m);

  // contorno em arco (redondo ou ogival) de largura w e altura h, com a base em 0
  const arco = (w, h, f = new THREE.Shape(), ogival = false) => {
    f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h - w / 2);
    if (ogival) { f.quadraticCurveTo(w / 2, h - w * .15, 0, h); f.quadraticCurveTo(-w / 2, h - w * .15, -w / 2, h - w / 2); } else f.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
    f.lineTo(-w / 2, 0); return f;
  };
  // painel plano em arco, de frente para a direção (dk, dl), com a base em (k, y, l)
  const painel = (w, h, k, y, l, dk, dl, m, ogival = false) => {
    const geo = new THREE.ShapeGeometry(arco(w, h, new THREE.Shape(), ogival), 8), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + .5, uv.getY(i) / h); // a pintura (vitral) cobre o painel inteiro
    geo.rotateY(Math.atan2(dk, dl)); geo.translate(k, y, l); por(geo, m);
  };

  // ---------- paredes ----------
  dosLados(s => caixa(kB - .5, kF + .03, 0, CUME + .3, s * WI, s * (WI + .12), M.parede)); // paredes de fora: finas, para não aparecerem nas janelas, que têm fundo (modelos.js)
  caixa(kB - .5, kB, 0, CUME + .3, -WI, WI, M.parede); // fundo
  { // frente, com o vão da porta
    const f = new THREE.Shape(); f.moveTo(-WI, 0); f.lineTo(WI, 0); f.lineTo(WI, CUME + .3); f.lineTo(-WI, CUME + .3); f.lineTo(-WI, 0);
    f.holes.push(arco(DW, DH, new THREE.Path()));
    const geo = new THREE.ExtrudeGeometry(f, { depth: .03, bevelEnabled: false, curveSegments: 12 }); geo.rotateY(Math.PI / 2); geo.translate(kF - .03, 0, 0); por(semSoleira(geo), M.parede);
    const moldura = arco(DW + .5, DH + .25, new THREE.Shape()); moldura.holes.push(arco(DW, DH, new THREE.Path()));
    const g2 = new THREE.ExtrudeGeometry(moldura, { depth: .08, bevelEnabled: false, curveSegments: 12 }); g2.rotateY(Math.PI / 2); g2.translate(kF - .1, 0, 0); por(semSoleira(g2), M.madeira);
  }
  // as arcadas: parede sobre os pilares, com os arcos vazados, de um lado e do outro da nave
  dosLados(s => {
    const f = new THREE.Shape(); f.moveTo(kCruz - PIL / 2, 0); f.lineTo(kCoro + PIL / 2, 0); f.lineTo(kCoro + PIL / 2, TOPO); f.lineTo(kCruz - PIL / 2, TOPO); f.lineTo(kCruz - PIL / 2, 0);
    for (let i = 0; i < 5; i++) {
      const a = PILARES[i + 1] + PIL / 2, b = PILARES[i] - PIL / 2, w = b - a, h = new THREE.Path();
      h.moveTo(a, 0); h.lineTo(b, 0); h.lineTo(b, ARCO); h.absarc((a + b) / 2, ARCO, w / 2, 0, Math.PI, false); h.lineTo(a, 0); f.holes.push(h);
    }
    const geo = new THREE.ExtrudeGeometry(f, { depth: PIL, bevelEnabled: false, curveSegments: 14 }); geo.translate(0, 0, s > 0 ? NV : -NV - PIL); por(geo, M.parede);
    for (const k of PILARES) { // pilastras do lado da nave, com os capitéis
      caixa(k - .38, k + .38, 0, TOPO, s * (NV - .14), s * NV, M.pilastra);
      caixa(k - .5, k + .5, ARCO - .3, ARCO, s * (NV - .2), s * (NV + PIL + .1), M.branco);
      caixa(k - .48, k + .48, TOPO - .7, TOPO - .4, s * (NV - .22), s * NV, M.branco);
      caixa(k - .45, k + .45, 0, .5, s * (NV - .18), s * (NV + PIL + .08), M.pilastra);
    }
    caixa(kB, kF, TOPO - .05, TOPO + .3, s * (NV - .3), s * NV, M.branco); // cornija ao longo da nave
    for (let i = 0; i < 5; i++) { const k = (PILARES[i] + PILARES[i + 1]) / 2; painel(1.7, .85, k, 8.3, s * (NV - .02), 0, -s, M.vidro); } // lunetas
    // presbitério e sacristias dos lados dele; o coro e as bases das torres na frente
    caixa(kB, kPres, 0, TOPO, s * NV, s * WI, M.parede);
    caixa(kB, kPres, TOPO - .05, TOPO + .3, s * (NV - .3), s * NV, M.branco);
    caixa(kCoro, kF, 0, TOPO, s * NV, s * WI, M.parede);
    caixa(-19.2, -18, 0, 2.7, s * (NV - .06), s * NV, M.madeira); // portas das sacristias
    caixa(-19.4, -17.8, 2.7, 2.9, s * (NV - .08), s * NV, M.branco);
  });
  // forro das laterais e a abóbada da nave (pintada)
  dosLados(s => caixa(kPres, kCoro, FORRO, FORRO + .2, s * (NV + PIL), s * WI, M.pilastra));
  dosLados(s => caixa(kPres, kCruz - PIL / 2, FORRO, TOPO, s * NV, s * (NV + PIL), M.parede)); // a viga do cruzeiro: sem ela se via o lado de fora por uma fresta
  const meia = NV, flecha = CUME - TOPO, R = (meia * meia + flecha * flecha) / (2 * flecha), ab = Math.asin(meia / R);
  const abobada = new THREE.Mesh(new THREE.CylinderGeometry(R, R, kF - kB, 40, 1, true, Math.PI / 2 - ab, ab * 2), new THREE.MeshLambertMaterial({ map: pintarAbobada(kB, kF, PILARES, kPres, kCoro), emissive: '#ffffff', emissiveIntensity: .18, side: THREE.DoubleSide }));
  abobada.rotation.z = Math.PI / 2; abobada.position.set((kB + kF) / 2, CUME - R, 0);
  if (abobada.material.map) abobada.material.emissiveMap = abobada.material.map;

  // janelas das laterais, portas do cruzeiro e as janelas do coro
  dosLados(s => {
    for (const k of JANELAS) { painel(1.5, 3.05, k, 5.95, s * (WI - .02), 0, -s, M.pilastra); painel(1.27, 2.76, k, 6.1, s * (WI - .04), 0, -s, M.vidro); }
    const kp = (kPres + kCruz - PIL / 2) / 2; // porta lateral do cruzeiro, em arco, com a bandeira de vidro
    painel(2.2, 4.1, kp, 0, s * (WI - .02), 0, -s, M.madeira); painel(1.6, 3.7, kp, 0, s * (WI - .05), 0, -s, M.escura); painel(1.5, 1.05, kp, 3.7 - 1.05 + .3, s * (WI - .07), 0, -s, M.vidro);
    caixa(kp - .8, kp + .8, 2.75, 2.85, s * (WI - .1), s * (WI - .05), M.madeira);
  });
  painel(1.95 * escala, 2.8 * escala, kF - .04, 5.5 * escala, 0, -1, 0, M.vidro);
  dosLados(s => painel(1.05 * escala, 2.4 * escala, kF - .04, 5.5 * escala, s * 4 * escala, -1, 0, M.vidro));

  // ---------- coro e guarda-vento ----------
  caixa(kCoro, kF, 5, 5.4, -NV, NV, M.pilastra);
  caixa(kCoro - .12, kCoro + .05, 5.4, 6.35, -NV, NV, M.pilastra); caixa(kCoro - .2, kCoro + .1, 6.35, 6.5, -NV, NV, M.branco); // parapeito do coro
  caixa(kCoro - .2, kCoro + .1, 4.95, 5.05, -NV, NV, M.branco);
  dosLados(s => {
    caixa(kCoro, kCoro + .25, 0, 5, s * 1.4, s * NV, M.madeira);
    for (const l of [2.2, 3.4, 4.6]) painel(.8, 2.6, kCoro - .02, .9, s * l, -1, 0, M.vidro);
    caixa(kCoro - .05, kCoro + .3, 0, 3.9, s * 1.25, s * 1.45, M.escura);
  });
  caixa(kCoro, kCoro + .25, 3.75, 5, -1.4, 1.4, M.madeira); painel(2.2, .7, kCoro - .02, 4.05, 0, -1, 0, M.vidro); // bandeira sobre a passagem

  // ---------- piso, presbitério, grade, altar e retábulo ----------
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(kF - kB, WI * 2).rotateX(-Math.PI / 2).translate((kB + kF) / 2, .01, 0), new THREE.MeshLambertMaterial({ map: ladrilho(kF - kB, WI * 2), emissive: '#2a2010' }));
  const passadeira = new THREE.Mesh(new THREE.PlaneGeometry(kCoro - kPres, 2).rotateX(-Math.PI / 2).translate((kPres + kCoro) / 2, .015, 0), new THREE.MeshLambertMaterial({ map: faixa(kCoro - kPres), emissive: '#2a2010' }));
  for (let i = 0; i < 4; i++) caixa(kPres - .5 * (i + 1), kPres - .5 * i, 0, .15 * (i + 1), -NV, NV, M.marmore); // degraus
  caixa(kB, kAlto, 0, ALTO, -NV, NV, M.marmore);
  dosLados(s => { // grade de comunhão: mármore branco com balaústres, aberta no meio
    caixa(kAlto - .3, kAlto - .05, ALTO, ALTO + .12, s * .7, s * NV, M.branco); caixa(kAlto - .32, kAlto - .03, ALTO + .92, ALTO + 1.05, s * .7, s * NV, M.branco);
    for (let l = .85; l < NV - .1; l += .24) cil(.05, .07, .8, kAlto - .17, ALTO + .12, s * l, M.branco, 6);
    caixa(kAlto - .32, kAlto - .03, ALTO, ALTO + 1.1, s * .55, s * .75, M.branco);
  });
  { const y = ALTO, k0 = kB; // retábulo-mor: branco com dourados, pináculos, nicho no meio com a imagem do padroeiro
    caixa(k0, k0 + 1.4, y, y + 1, -2.9, 2.9, M.branco); caixa(k0 + 1.38, k0 + 1.42, y + .15, y + .85, -2.7, 2.7, M.ouro);
    caixa(k0, k0 + .7, y + 1, y + 6, -2.7, 2.7, M.branco);
    caixa(k0 + .7, k0 + 1.1, y + 1, y + 1.7, -.5, .5, M.ouro); // sacrário
    painel(1.5, 3.1, k0 + .72, y + 2, 0, 1, 0, M.vermelho, true); painel(1.7, 3.35, k0 + .71, y + 1.9, 0, 1, 0, M.ouro, true);
    dosLados(s => { painel(.9, 2, k0 + .72, y + 2.4, s * 1.75, 1, 0, M.azul, true); painel(1.05, 2.2, k0 + .71, y + 2.3, s * 1.75, 1, 0, M.ouro, true); });
    for (const l of [-2.65, -1.15, 1.15, 2.65]) { caixa(k0 + .6, k0 + .85, y + 1, y + 6.6, l - .12, l + .12, M.branco); cone(.2, 1.1, k0 + .72, y + 6.6, l, M.ouro, 4); }
    caixa(k0, k0 + .8, y + 6, y + 7.4, -.75, .75, M.branco); cone(.75, 2.2, k0 + .4, y + 7.4, 0, M.branco, 4); cone(.16, .7, k0 + .4, y + 9.5, 0, M.ouro, 4);
    caixa(k0 + .38, k0 + .42, y + 10.1, y + 10.8, -.04, .04, M.ouro); caixa(k0 + .38, k0 + .42, y + 10.5, y + 10.58, -.22, .22, M.ouro);
    caixa(k0 + .68, k0 + .74, y + 5.9, y + 6.05, -2.75, 2.75, M.ouro);
    santo(k0 + 1.05, y + 2.05, 0, 1.15, M.manto); dosLados(s => santo(k0 + 1, y + 2.45, s * 1.75, .8, M.branco));
    // altar e ambão
    caixa(-20.4, -19.4, y, y + .95, -1.3, 1.3, M.marmore); caixa(-19.42, -19.38, y + .15, y + .8, -1, 1, M.ouro); caixa(-20.45, -19.35, y + .95, y + 1, -1.38, 1.38, M.branco);
    caixa(-18.1, -17.5, y, y + 1.15, -3.95, -3.35, M.marmore); caixa(-18.2, -17.4, y + 1.15, y + 1.22, -4.05, -3.25, M.madeira);
    caixa(-18.8, -18.2, y, y + .9, 3.4, 4.2, M.madeira);
  }
  // vitrais azuis dos dois lados do retábulo e o óculo lá no alto
  const vitral = new THREE.MeshBasicMaterial({ map: pintarVitral(), side: THREE.DoubleSide });
  dosLados(s => { painel(1.5, 3.6, kB + .02, 4.4, s * 4, 1, 0, M.pilastra); painel(1.2, 3.3, kB + .04, 4.55, s * 4, 1, 0, vitral); });
  por(new THREE.CircleGeometry(.75, 16).rotateY(Math.PI / 2).translate(kB + .04, 10.3, 0), M.azul);
  por(new THREE.RingGeometry(.75, .95, 16).rotateY(Math.PI / 2).translate(kB + .03, 10.3, 0), M.ouro);

  // ---------- bancos, altares laterais e lustres ----------
  for (const k of FILEIRAS) for (const [a, b] of BANCOS) dosLados(s => {
    const l0 = s * a, l1 = s * b;
    caixa(k - .2, k + .2, .42, .47, Math.min(l0, l1), Math.max(l0, l1), M.madeira); // assento
    caixa(k + .17, k + .23, .5, 1, Math.min(l0, l1), Math.max(l0, l1), M.madeira); // encosto
    caixa(k - .38, k - .3, .14, .22, Math.min(l0, l1), Math.max(l0, l1), M.escura); // genuflexório
    for (const l of [l0, l1]) caixa(k - .4, k + .25, 0, 1.02, l - .04, l + .04, M.escura); // cabeceiras
  });
  for (const k of ALTARES) dosLados(s => {
    caixa(k - .9, k + .9, 0, 1, s * (WI - .65), s * WI, M.branco); caixa(k - .8, k + .8, .1, .85, s * (WI - .67), s * (WI - .64), M.verde);
    caixa(k - .7, k + .7, 1, 2.6, s * (WI - .25), s * WI, M.branco); painel(.9, 1.5, k, 1.05, s * (WI - .27), 0, -s, M.azul, true);
    santo(k, 1, s * (WI - .45), .85, M.manto);
  });
  for (const k of [...PILARES.slice(0, 5).map((p, i) => (p + PILARES[i + 1]) / 2), -20]) lustre(k, k < kPres ? 7.6 : 7);

  function santo(k, y, l, h, roupa) { // imagem: manto, cabeça e auréola dourada
    cil(.08 * h, .2 * h, .8 * h, k, y, l, roupa); bola(.1 * h, k, y + .9 * h, l, M.pele);
    por(new THREE.TorusGeometry(.13 * h, .015, 4, 12).rotateY(Math.PI / 2).translate(k - .03, y + .95 * h, l), M.ouro);
  }
  function lustre(k, y) { // lustre de cristal pendurado da abóbada
    cil(.02, .02, CUME - .3 - y, k, y + .5, 0, M.ouro, 4);
    cil(.12, .35, .6, k, y - .1, 0, M.ouro); bola(.22, k, y + .55, 0, M.cristal);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.cos(a) * .62, z = Math.sin(a) * .62; bola(.09, k + x, y + .1, z, M.cristal); cone(.05, .22, k + x * .8, y - .25, z * .8, M.cristal, 4); }
    por(new THREE.TorusGeometry(.6, .025, 4, 16).rotateX(Math.PI / 2).translate(k, y, 0), M.ouro);
  }

  // ---------- junta tudo ----------
  const grupo = new THREE.Group();
  for (const [m, geos] of pecas) {
    const limpas = geos.map(g => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
    grupo.add(new THREE.Mesh(mergeGeometries(limpas), m));
  }
  grupo.add(chao, passadeira, abobada);
  grupo.position.set(igreja.x, igreja.adro, igreja.z); grupo.rotation.y = igreja.giro;

  // ---------- onde se pisa: altura sobre o adro, ou Infinity (parede, pilar, banco, altar) ----------
  let aberta = false;
  const altura = (k, lz) => {
    const a = Math.abs(lz);
    if (k >= kF) return aberta && a < DW / 2 - .35 ? 0 : Infinity; // a espessura da parede: só o vão da porta, se aberta
    if (k <= kB + .3 || a >= WI - .3) return Infinity;
    if (k > kCoro - .3) { // entrada, debaixo do coro
      if (a > NV - .3) return Infinity;
      if (k < kCoro + .55 && a > 1.1) return Infinity; // guarda-vento
      if (k > kF - 1.6 && a > 1.05 && a < 1.6) return Infinity; // as folhas abertas da porta
      return 0;
    }
    for (const p of PILARES) if (Math.abs(k - p) < PIL / 2 + .25 && a > NV - .3 && a < NV + PIL + .25) return Infinity;
    if (k < kPres) {
      if (a > NV - .3) return Infinity; // paredes do presbitério
      if (k > kAlto) return .15 * Math.min(4, Math.ceil((kPres - k) / .5)); // degraus
      if (k > kAlto - .55 && a > .5) return Infinity; // grade
      if (k < kB + 1.75 && a < 3.2) return Infinity; // retábulo
      if (k > -20.7 && k < -19.1 && a < 1.6) return Infinity; // altar
      if (k > -18.4 && k < -17.2 && lz < -3.1 && lz > -4.3) return Infinity; // ambão
      if (k > -19.1 && k < -17.9 && lz > 3.1 && lz < 4.5) return Infinity;
      return ALTO;
    }
    if (a > WI - .95 && ALTARES.some(c => Math.abs(k - c) < 1.15)) return Infinity;
    // os bancos contam como um bloco só: o vão entre duas fileiras (20 cm) é estreito demais para o boneco
    if (k > FILEIRAS[0] - .5 && k < FILEIRAS[FILEIRAS.length - 1] + .35 && BANCOS.some(([l0, l1]) => a > l0 - .2 && a < l1 + .2)) return Infinity;
    return 0;
  };
  // por onde se anda lá dentro (para o passeio): o retângulo da igreja, da porta ao fundo
  const area = [[kF + .7, -WI], [kF + .7, WI], [kB, WI], [kB, -WI]].map(([k, l]) => igreja.fora(k, l));
  // a câmera fica dentro da nave (debaixo do forro e fora das paredes)
  const naNave = (x, y, z) => {
    const [k, lz] = igreja.local(x, z), a = Math.abs(lz), h = y - igreja.adro;
    if (k < kB + .25 || k > kF - .15 || a > WI - .25 || h < .25) return false;
    if (k > kCoro && (a > NV - .2 || (h > 4.8 && h < 5.6))) return false;
    if (k < kPres && a > NV - .2) return false;
    if (a > NV - .2 && a < NV + PIL + .2 && k > kCruz - PIL) { // pilares e a parede sobre os arcos
      const i = PILARES.findIndex((p, j) => j < 5 && k <= p && k >= PILARES[j + 1]);
      if (i < 0) return false;
      const ka = PILARES[i + 1] + PIL / 2 + .2, kb = PILARES[i] - PIL / 2 - .2, r = (kb - ka) / 2, d = k - (ka + kb) / 2;
      if (Math.abs(d) >= r || h > ARCO + Math.sqrt(r * r - d * d) - .2) return false;
    }
    return h < (a < NV ? TOPO - .2 : FORRO - .2);
  };
  // onde dá para sentar (passeio.js): cada banco, virado para o altar. Entra-se pelo corredor (o do meio, ou o lateral
  // para os bancos de fora), anda de lado no vão até o lugar e senta de costas para o encosto
  const bancos = [];
  for (const k of FILEIRAS) for (const [l0, l1] of BANCOS) for (const s of [1, -1]) {
    const lc = s * (l0 + l1) / 2, [cx, cz] = igreja.fora(k, lc), unir = ([x, z]) => { const m = Math.hypot(x - cx, z - cz); return [(x - cx) / m, (z - cz) / m]; };
    const frente = unir(igreja.fora(k - 1, lc)), eixo = unir(igreja.fora(k, lc + 1)), corredor = s * (l0 < 2 ? l0 - .55 : l1 + .5);
    bancos.push({
      c: [cx, cz], eixo, frente, y: igreja.adro + .47, meia: (l1 - l0) / 2, uso: (l1 - l0) / 2 - .3,
      assento: u => ({
        trilho: [igreja.fora(k - .48, corredor), igreja.fora(k - .48, lc + u), igreja.fora(k + .05, lc + u)],
        y: igreja.adro + .47, giro: Math.atan2(frente[0], frente[1]), chao: igreja.adro,
      }),
    });
  }
  grupo.traverse(o => { for (const m of [o.material].flat()) if (m?.isMeshLambertMaterial) m.onBeforeCompile = luzDeDentro; });
  return { grupo, altura, area, naNave, piso: chao, bancos, abrir(sim) { aberta = sim; } };
}

// ---------- pinturas (canvas) ----------
const tela = (w, h, desenho) => { const c = document.createElement('canvas'); c.width = w; c.height = h; desenho(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// a abóbada: painéis azuis com frisos creme e dourados, uma cruz em cada tramo e quadros ovais dos lados
function pintarAbobada(kB, kF, pilares, kPres, kCoro) {
  const L = kF - kB, PX = 40; // px por metro ao longo da nave
  return tela(512, Math.min(2048, Math.round(L * PX)), (g, w, h) => {
    const y = k => (k - kB) / L * h; // o alto da tela fica no fundo (altar)
    g.fillStyle = '#4c80c4'; g.fillRect(0, 0, w, h);
    // bordas junto à cornija, verdes e douradas
    for (const x of [0, w - 46]) { g.fillStyle = '#b9c77e'; g.fillRect(x, 0, 46, h); g.fillStyle = '#d8b35a'; g.fillRect(x + (x ? 0 : 38), 0, 8, h); }
    // grade de painéis
    g.strokeStyle = '#efe2bf'; g.lineWidth = 6;
    for (let x = 46; x <= w - 46; x += (w - 92) / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let k = kB; k < kF; k += 1.4) { g.beginPath(); g.moveTo(46, y(k)); g.lineTo(w - 46, y(k)); g.stroke(); }
    g.fillStyle = '#6f9ad2';
    for (let x = 46; x < w - 46; x += (w - 92) / 4) for (let k = kB; k < kF; k += 1.4) g.fillRect(x + 14, y(k) + 12, (w - 92) / 4 - 28, 1.4 * h / L - 24);
    // arcos transversais sobre os pilares
    for (const k of [...pilares, kPres, kCoro]) { g.fillStyle = '#f1e6c6'; g.fillRect(0, y(k) - 14, w, 28); g.fillStyle = '#c99a45'; g.fillRect(0, y(k) - 16, w, 4); g.fillRect(0, y(k) + 12, w, 4); }
    // em cada tramo: a cruz no medalhão do meio e dois quadros ovais
    const centros = pilares.slice(0, -1).map((p, i) => (p + pilares[i + 1]) / 2).concat([(kB + kPres) / 2, (kCoro + kF) / 2]);
    for (const k of centros) {
      const cy = y(k);
      g.fillStyle = '#efe2bf'; g.beginPath(); g.arc(w / 2, cy, 62, 0, 7); g.fill();
      g.strokeStyle = '#c99a45'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#b5432f'; g.fillRect(w / 2 - 10, cy - 46, 20, 92); g.fillRect(w / 2 - 46, cy - 10, 92, 20);
      g.fillStyle = '#e0a849'; g.beginPath(); g.arc(w / 2, cy, 12, 0, 7); g.fill();
      for (const x of [w * .2, w * .8]) {
        g.fillStyle = '#d7c49a'; g.beginPath(); g.ellipse(x, cy, 44, 70, 0, 0, 7); g.fill();
        g.fillStyle = '#9fae8a'; g.beginPath(); g.ellipse(x, cy + 14, 30, 40, 0, 0, 7); g.fill();
        g.fillStyle = '#c47e5a'; g.beginPath(); g.arc(x, cy - 22, 12, 0, 7); g.fill();
        g.strokeStyle = '#c99a45'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, cy, 44, 70, 0, 0, 7); g.stroke();
      }
    }
  });
}

// ladrilho hidráulico: creme com a flor verde de quatro pétalas e cantos vermelhos (ladrilhos de 40 cm)
function ladrilho(L, W) {
  const t = tela(128, 128, (g, w) => {
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#9b3a2c'; for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { g.beginPath(); g.arc(x, y, w * .22, 0, 7); g.fill(); }
    g.fillStyle = '#3f7d5c';
    for (let i = 0; i < 4; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate(i * Math.PI / 2); g.beginPath(); g.ellipse(0, -w * .2, w * .09, w * .2, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#9b3a2c'; g.beginPath(); g.arc(w / 2, w / 2, w * .07, 0, 7); g.fill();
    g.strokeStyle = 'rgba(80,60,40,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(L / .4, W / .4);
  return t;
}
// a passadeira do corredor do meio: borda vermelha e losangos verdes
function faixa(L) {
  const t = tela(64, 256, (g, w, h) => {
    g.fillStyle = '#e6d8b8'; g.fillRect(0, 0, w, h); // a tela vai de uma beira à outra da passadeira (de cima para baixo)
    g.fillStyle = '#8f3428'; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22);
    g.fillStyle = '#3f7d5c'; g.beginPath(); g.moveTo(w / 2, h / 2 - 50); g.lineTo(w / 2 + 26, h / 2); g.lineTo(w / 2, h / 2 + 50); g.lineTo(w / 2 - 26, h / 2); g.fill();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(L / .5, 1);
  return t;
}
// vitral: azul com pedacinhos coloridos e uma figura clara no meio
function pintarVitral() {
  return tela(64, 160, (g, w, h) => {
    g.fillStyle = '#2f5fb8'; g.fillRect(0, 0, w, h);
    const cores = ['#4f86de', '#2747a0', '#d9b24a', '#b23a3a', '#5aa0e6'];
    for (let y = 0; y < h; y += 10) for (let x = 0; x < w; x += 10) { g.fillStyle = cores[(x * 7 + y * 3) % 5]; g.globalAlpha = .55; g.fillRect(x + 1, y + 1, 8, 8); }
    g.globalAlpha = 1; g.fillStyle = '#f3e7c8'; g.beginPath(); g.ellipse(w / 2, h * .55, 12, 34, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, h * .3, 9, 0, 7); g.fill();
    g.strokeStyle = '#d9b24a'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * .3, 13, 0, 7); g.stroke();
  });
}
