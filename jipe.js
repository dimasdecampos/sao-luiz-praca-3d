// O jipe 4x4 do Rosário: a mesma lata esmaltada dos outros brinquedos, mas alto, de rodas grandes com cravos, molas compridas, santantônio com faróis,
// guincho e estepe atrás. Quem mexe nele é brinquedos.js, com as mesmas peças do carrinho. A frente para +z.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { CORES, esmalte, tintas, pintura, deLado, chave as fazChave, peca } from './lata.js';

const R = .235, LARGA = .17, RODAS = [1, -1].flatMap(z => [-1, 1].map(l => ({ x: l * .35, z: z * .42, raio: R, larga: LARGA, frente: z > 0, l, topo: .56 })));
// o que muda na hora de dirigir: velocidade, turbo, o degrau que sobe (o carrinho sobe .24), o pulo e a suspensão
const JEITO = { corre: 7.4, voa: 10.6, forca: 7.8, degrau: .42, pulo: 3.6, mola: 190, freio: 7.2, curso: .2, tomba: .3, agarra: 1, sobeGuia: true }; // o único que sobe a guia: é 4x4
// um perfil visto de lado, [z, y], com a largura dada e as quinas arredondadas
const bloco = (pts, larg, q = .02) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: larg - q * 2, bevelSize: q, bevelThickness: q, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, q - larg / 2).rotateY(-Math.PI / 2); };

export function jipe(mola, cor = CORES.jipe) {
  const g = new THREE.Group(), corpo = new THREE.Group(), fixo = new THREE.Group(), { CROMO, LATAO, IPE, CREME, AGUA, PRETO, PNEU, VIDRO } = tintas(), caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c), tubo = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .15), 22, r, 7), deitado = (r, c, n = 14) => new THREE.CylinderGeometry(r, r, c, n).rotateZ(Math.PI / 2), emPe = (r, c, n = 14) => new THREE.CylinderGeometry(r, r, c, n).rotateX(Math.PI / 2);
  const flores = [[.36, .3, 26], [.45, .38, 34], [.54, .31, 24]]; flores.estica = .55; const LATA = esmalte('#ffffff', .09, { map: pintura(cor, flores, .6) }), COR = esmalte(cor, .09, { side: THREE.DoubleSide }), VERMELHO = new THREE.MeshPhongMaterial({ color: '#d3121c', emissive: '#4a0408', shininess: 90 }), FAROL = new THREE.MeshPhongMaterial({ color: '#fff6da', emissive: '#6b5a2a', shininess: 100 });
  const pinta = geo => deLado(geo, -.64, .64, .28, .62);
  peca(fixo, pinta(bloco([[-.6, .32], [.14, .32], [.14, .56], [.08, .57], [.02, .47], [-.16, .47], [-.22, .57], [-.6, .57]], .5)), LATA); // a caçamba, com a porta baixa
  peca(fixo, pinta(bloco([[.1, .32], [.6, .32], [.6, .535], [.1, .575]], .4)), LATA); // o capô
  peca(fixo, caixa(.54, .06, 1.16), PRETO, 0, .29, 0); // o chassi
  peca(fixo, new THREE.CylinderGeometry(1, 1, .012, 24).scale(.165, 1, .15), PRETO, 0, .592, -.1); peca(fixo, new THREE.TorusGeometry(1, .07, 6, 28).rotateX(Math.PI / 2).scale(.17, .2, .155), CREME, 0, .592, -.1); peca(fixo, caixa(.34, .13, .3), PRETO, 0, .525, -.1); // o banco
  for (const r of RODAS) { // para-lamas retos, bem acima da roda
    const x = r.l * .335, z = r.z; peca(fixo, new THREE.CylinderGeometry(R + .075, R + .075, .2, 18, 1, true, Math.PI * .2, Math.PI * .6).rotateZ(Math.PI / 2), COR, x, R + .06, z); peca(fixo, new THREE.TorusGeometry(R + .075, .014, 6, 20, Math.PI * .6).rotateZ(Math.PI * .2).rotateY(Math.PI / 2), PRETO, r.l * .435, R + .06, z);
  }
  // a frente: grade creme com sete rasgos, faróis redondos, guincho e quebra-mato
  peca(fixo, caixa(.42, .2, .03), CREME, 0, .435, .625); for (let k = -3; k <= 3; k++) peca(fixo, caixa(.018, .13, .02), PRETO, k * .032, .435, .636);
  peca(fixo, new THREE.CapsuleGeometry(.036, .6, 4, 10).rotateZ(Math.PI / 2), PRETO, 0, .3, .7); peca(fixo, deitado(.034, .15), LATAO, 0, .345, .72); for (const l of [-1, 1]) peca(fixo, deitado(.046, .014), CROMO, l * .08, .345, .72);
  peca(fixo, tubo([[-.15, .3, .72], [-.15, .5, .72], [-.11, .55, .72], [.11, .55, .72], [.15, .5, .72], [.15, .3, .72]], .014), CROMO); peca(fixo, tubo([[-.15, .45, .72], [.15, .45, .72]], .01), CROMO);
  for (const l of [-1, 1]) {
    peca(fixo, emPe(.047, .03, 18), CROMO, l * .162, .45, .642); peca(fixo, new THREE.SphereGeometry(.038, 14, 8).scale(1, 1, .45), FAROL, l * .162, .45, .656); peca(fixo, new THREE.TorusGeometry(.024, .009, 6, 12), IPE, l * .25, .3, .745); // farol e gancho
    peca(fixo, tubo([[l * .3, .27, .17], [l * .37, .22, .13], [l * .37, .22, -.13], [l * .3, .27, -.17]], .02), AGUA); // estribo
    peca(fixo, caixa(.05, .07, .02), VERMELHO, l * .2, .45, -.63); peca(fixo, tubo([[l * .1, .3, -.55], [l * .11, .28, -.63], [l * .12, .3, -.69]], .02), CROMO);
    peca(fixo, tubo([[l * .2, .56, .13], [l * .19, .74, .08]], .013), CREME); // moldura do para-brisa
    peca(fixo, tubo([[l * .22, .55, -.28], [l * .22, .93, -.28], [l * .19, .98, -.29], [0, .985, -.29]], .02), CROMO); peca(fixo, tubo([[l * .215, .93, -.29], [l * .215, .74, -.46], [l * .22, .56, -.57]], .015), CROMO); // santantônio
  }
  peca(fixo, tubo([[-.19, .74, .08], [.19, .74, .08]], .013), CREME); for (let k = 0; k < 4; k++) { const x = -.135 + k * .09; peca(fixo, emPe(.036, .035, 14), LATAO, x, 1.035, -.275); peca(fixo, new THREE.SphereGeometry(.03, 12, 8).scale(1, 1, .5), FAROL, x, 1.035, -.256); } // os quatro faróis de milha
  peca(fixo, caixa(.56, .05, .05), PRETO, 0, .32, -.66); peca(fixo, tubo([[.225, .5, .3], [.25, .56, .22], [.235, .8, .13], [.235, .85, .13]], .018), PRETO); peca(fixo, caixa(.045, .05, .05), PRETO, .235, .86, .14); // para-choque de trás e respiro
  peca(fixo, caixa(.07, .17, .13), IPE, -.285, .5, -.12 - .1); peca(fixo, deitado(.018, .05), PRETO, -.285, .6, -.2); // galão
  const pneu = (pai, r, larga) => { // com cravos em volta, desencontrados
    const L = larga / 2, perfil = [[r * .56, -L], [r * .86, -L], [r * .95, -L * .75], [r * .95, L * .75], [r * .86, L], [r * .56, L]].map(([a, b]) => new THREE.Vector2(a, b)); peca(pai, new THREE.LatheGeometry(perfil, 24).rotateZ(Math.PI / 2), PNEU);
    for (let k = 0; k < 28; k++) peca(pai, caixa(larga * .5, r * .11, r * .13).rotateX(0).translate((k % 2 ? 1 : -1) * larga * .25, r * .95, 0).rotateX(k * Math.PI / 14), PNEU);
  };
  const estepe = new THREE.Group(); pneu(estepe, R * .86, .12); peca(estepe, deitado(R * .5, .09, 20), CREME); peca(estepe, deitado(R * .16, .14, 12), LATAO); estepe.rotation.y = Math.PI / 2; estepe.position.set(0, .54, -.71); fixo.add(estepe);
  peca(fixo, tubo([[-.23, .57, -.55], [-.235, .9, -.6], [-.25, 1.22, -.68]], .005), PRETO); peca(fixo, new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [-.17, .05], [0, .1]].map(p => new THREE.Vector2(...p))), { depth: .006, bevelEnabled: false }).rotateY(-Math.PI / 2), IPE, -.25, 1.11, -.665); // antena com a bandeirinha
  fundir(fixo); corpo.add(fixo); g.add(corpo);
  const vidro = peca(corpo, new THREE.PlaneGeometry(.37, .18), new THREE.MeshPhongMaterial({ color: '#9fd4ee', transparent: true, opacity: .34, side: THREE.DoubleSide, envMap: LATA.envMap, reflectivity: .4, depthWrite: false }), 0, .65, .105); vidro.rotation.x = -.27;
  const chave = fazChave(); fundir(chave); chave.scale.setScalar(.72); chave.position.set(.25, .47, -.02); corpo.add(chave);
  const volante = new THREE.Group(); peca(volante, new THREE.TorusGeometry(.055, .01, 6, 16), PRETO); peca(volante, caixa(.105, .011, .011), CROMO); volante.position.set(0, .655, .045); volante.rotation.x = -.6; corpo.add(volante);
  const rodas = RODAS.map(r => {
    const eixo = new THREE.Group(), roda = new THREE.Group(); pneu(roda, R, LARGA); peca(roda, deitado(R * .57, LARGA * .7, 22), CREME); peca(roda, new THREE.TorusGeometry(R * .57, .012, 6, 24).rotateY(Math.PI / 2), LATAO, r.l * LARGA * .46); peca(roda, deitado(R * .15, .03, 12), LATAO, r.l * LARGA * .42);
    for (let k = 0; k < 6; k++) peca(roda, deitado(R * .085, .008, 10).translate(0, R * .36, 0).rotateX(k * Math.PI / 3), PRETO, r.l * LARGA * .36); // os furos da roda
    fundir(roda); eixo.position.set(r.x, R, r.z); eixo.add(roda); g.add(eixo); peca(eixo, deitado(.018, .26, 8), CROMO, -r.l * .16);
    return { ...r, eixo, roda, mola: peca(g, mola(.034, 5, .012), IPE, r.l * .225, R, r.z) };
  });
  g.traverse(o => { if (o.isMesh && o !== vidro) o.castShadow = true; }); return { g, corpo, rodas, volante, chave, jeito: JEITO, banco: [0, .33, -.1], fogo: [.12, .3, -.72] };
}
