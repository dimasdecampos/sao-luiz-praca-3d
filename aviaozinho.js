// O Bem-te-vi: o aviãozinho de lata da praça, irmão do helicóptero (helicoptero.js) e do carrinho (carrinho.js). 1,8 m de asa a asa, o nariz para +z;
// o corpo balança em cima do trem de pouso. Quem mexe nele é brinquedos.js.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { CORES, esmalte, tintas, pintura, deLado, chave as fazChave, pa, peca } from './lata.js';

export function aviao(mola) {
  const g = new THREE.Group(), corpo = new THREE.Group(), fixo = new THREE.Group(), trem = new THREE.Group(), { IPE, CREME, LATAO, CROMO, AGUA, PRETO, COURO, PNEU, VIDRO } = tintas(), AZUL = esmalte(CORES.aviao);
  const flores = [[.2, .4, 15], [.32, .36, 21], [.45, .42, 25], [.86, .42, 22]]; flores.estica = .62;
  // o corpo, gordinho na frente e fino atrás
  const perfil = [[.001, -1.08], [.045, -1.06], [.065, -.98], [.12, -.7], [.185, -.4], [.23, -.1], [.245, .15], [.235, .36], [.2, .52], [.15, .6], [.001, .61]].map(([r, z]) => new THREE.Vector2(r, z)), casco = new THREE.LatheGeometry(new THREE.SplineCurve(perfil).getPoints(40), 28).rotateX(Math.PI / 2);
  peca(fixo, deLado(casco, -1.08, .61, -.25, .25), esmalte('#ffffff', .1, { map: pintura(CORES.aviao, flores, .56), side: THREE.DoubleSide }));
  peca(fixo, new THREE.TorusGeometry(.16, .045, 8, 28), IPE, 0, 0, .57); peca(fixo, new THREE.TorusGeometry(.115, .022, 8, 24), LATAO, 0, 0, .61); peca(fixo, new THREE.CylinderGeometry(.11, .11, .03, 20).rotateX(Math.PI / 2), PRETO, 0, 0, .61); // o nariz, como o farol do helicóptero
  peca(fixo, new THREE.CylinderGeometry(1, 1, .02, 24).scale(.15, 1, .18), PRETO, 0, .238, -.08); peca(fixo, new THREE.TorusGeometry(1, .13, 8, 30).rotateX(Math.PI / 2).scale(.158, .19, .19), CREME, 0, .24, -.08); // a boca do posto, forrada
  // asas e cauda: creme com a ponta azul, como as pás da hélice
  for (const l of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(0, -.08, .16); if (l < 0) a.rotation.y = Math.PI; pa(a, .19, .2, .9, .032, CREME, AZUL, .1, .74); fixo.add(a); peca(fixo, new THREE.BoxGeometry(.022, .046, .37), IPE, l * .65, -.08, .16);
    const c = new THREE.Group(); c.position.set(0, .03, -.9); if (l < 0) c.rotation.y = Math.PI; pa(c, .09, .1, .36, .024, CREME, AZUL, .03, .62); fixo.add(c);
    for (const z of [.3]) peca(fixo, new THREE.SphereGeometry(.028, 10, 8), VIDRO, l * .87, -.08, z); // luzinhas nas pontas
  }
  const d = new THREE.Shape(); d.moveTo(.16, 0); d.quadraticCurveTo(.03, .05, -.02, .24); d.quadraticCurveTo(-.05, .33, -.1, .32); d.lineTo(-.1, 0); d.closePath(); peca(fixo, new THREE.ExtrudeGeometry(d, { depth: .022, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 }).translate(0, 0, -.011).rotateY(-Math.PI / 2), AZUL, 0, .04, -.9);
  peca(fixo, new THREE.SphereGeometry(.05, 10, 8), PNEU, 0, -.13, -.92); fundir(fixo); corpo.add(fixo); g.add(corpo, trem);
  // rodas do trem, com o miolo amarelo do carrinho
  for (const l of [-1, 1]) { peca(trem, new THREE.TorusGeometry(.068, .032, 10, 22).rotateY(Math.PI / 2), PNEU, l * .25, -.3, .28); peca(trem, new THREE.CylinderGeometry(.05, .05, .045, 16).rotateZ(Math.PI / 2), IPE, l * .25, -.3, .28); peca(trem, new THREE.SphereGeometry(.02, 8, 6), LATAO, l * .28, -.3, .28); peca(trem, new THREE.CylinderGeometry(.018, .018, .1, 8).rotateZ(Math.PI / 2), AGUA, l * .2, -.3, .28); peca(trem, new THREE.SphereGeometry(.035, 10, 8), AGUA, l * .17, -.28, .28); }
  fundir(trem); const molas = [-1, 1].map(l => peca(g, mola(.034, 3, .013), CROMO, l * .17, 0, .28));
  const leme = (geo, x, y, z) => { const e = new THREE.Group(); e.position.set(x, y, z); peca(e, geo, IPE); corpo.add(e); return e; }, caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c); // presos pela beirada da frente
  const asas = [-1, 1].map(l => leme(caixa(.36, .026, .1).translate(0, 0, -.05), l * .42, -.08, -.03)), profundor = leme(caixa(.5, .022, .08).translate(0, 0, -.04), 0, .03, -1), deriva = leme(caixa(.022, .26, .08).translate(0, 0, -.04), 0, .2, -1.01);
  const helice = new THREE.Group(), VERMELHO = esmalte(CORES.heli); for (const a of [0, Math.PI]) { const b = new THREE.Group(); b.rotation.set(Math.PI / 2, 0, a, 'ZXY'); pa(b, .025, .058, .38, .014, CREME, VERMELHO, .03, .66); helice.add(b); } peca(helice, new THREE.SphereGeometry(.052, 14, 10).scale(1, 1, 1.25), LATAO, 0, 0, .01); fundir(helice); helice.position.z = .69; corpo.add(helice); peca(corpo, new THREE.CylinderGeometry(.02, .02, .08, 8).rotateX(Math.PI / 2), LATAO, 0, 0, .65);
  const chave = fazChave(); fundir(chave); chave.position.set(.17, .05, -.4); corpo.add(chave);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, corpo, helice, trem, molas, asas, profundor, deriva, chave };
}
