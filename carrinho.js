// O Pingo-d'Ipê: o carrinho de brinquedo da praça, uma miniatura de metal com desenho próprio. Carroceria lisa de uma peça só, pintura que reflete o céu,
// faixas e flores de ipê, cromados e rodas maiores atrás. Quem mexe nele é brinquedos.js. 1,2 m, a frente para +z.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { CORES, esmalte, tintas, tela, flor, chave as fazChave, peca } from './lata.js';

// a pintura: de lado a lado na largura (0 embaixo, .25 a direita, .5 em cima, .75 a esquerda), da traseira à frente na altura
const pintura = cor => tela(1024, 512, (g, w, h) => {
  g.fillStyle = cor; g.fillRect(0, 0, w, h);
  for (const [a, b, c] of [[.15, .225, CORES.creme], [.143, .152, CORES.ipe], [.223, .232, CORES.ipe]]) for (const l of [a, 1 - b]) { g.fillStyle = c; g.fillRect(l * w, 0, (b - a) * w, h); } // a faixa creme, dos dois lados
  for (const [a, b, c] of [[.458, .478, '#fff3d6'], [.484, .516, '#f7c21a'], [.522, .542, '#fff3d6']]) { g.fillStyle = c; g.fillRect(a * w, 0, (b - a) * w, h); }
  for (const lado of [.3, .7]) for (const [y, r, s] of [[.3, 24, 0], [.42, 34, .02], [.55, 26, -.015], [.66, 17, .015], [.75, 11, -.01]]) flor(g, (lado + s) * w, y * h, r, y * 20); // o ramo de flores, dos dois lados, diminuindo para a frente
});

// carroceria: anéis arredondados ao longo do comprimento [z, meia largura, embaixo, em cima]
const ANEIS = [[-.62, .05, .27, .33], [-.61, .15, .23, .4], [-.55, .2, .19, .45], [-.42, .215, .17, .475], [-.3, .22, .16, .45], [-.2, .225, .155, .405], [.02, .225, .155, .395], [.14, .22, .155, .4], [.3, .21, .16, .37], [.46, .195, .17, .325], [.57, .165, .185, .285], [.62, .11, .2, .26], [.635, .04, .215, .24]];
function casco() {
  const pos = [], uv = [], idx = [], N = 28, pot = v => Math.sign(v) * Math.abs(v) ** .62;
  ANEIS.forEach(([z, l, a, b], i) => { for (let k = 0; k <= N; k++) { const t = k / N * Math.PI * 2 - Math.PI / 2; pos.push(-pot(Math.cos(t)) * l * (Math.sin(t) > 0 ? 1 - .16 * Math.sin(t) : 1), (a + b) / 2 + pot(Math.sin(t)) * (b - a) / 2, z); uv.push(k / N, (z + .635) / 1.27); if (i && k) { const q = i * (N + 1) + k, p = q - N - 1; idx.push(p - 1, q - 1, p, p, q - 1, q); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export const RODAS = [1, -1].flatMap(z => [-1, 1].map(l => ({ x: l * .33, z: z > 0 ? .38 : -.36, raio: z > 0 ? .125 : .165, larga: z > 0 ? .08 : .115, frente: z > 0, l })));

// mola: função que faz a mola de 1 de altura (brinquedos.js)
// cor: a da lataria (os carros dos outros, na corrida)
export function carrinho(mola, cor = CORES.carro) {
  const g = new THREE.Group(), corpo = new THREE.Group(), fixo = new THREE.Group(), { CROMO, LATAO, IPE, CREME, AGUA, PRETO, PNEU, VIDRO } = tintas(), caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c), tubo = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 18, r, 7);
  const LATA = esmalte('#ffffff', .09, { map: pintura(cor), side: THREE.DoubleSide }), COR = esmalte(cor, .09, { side: THREE.DoubleSide });
  peca(fixo, casco(), LATA);
  peca(fixo, new THREE.CylinderGeometry(1, 1, .012, 24).scale(.165, 1, .17), PRETO, 0, .402, -.1); peca(fixo, new THREE.TorusGeometry(1, .07, 6, 28).rotateX(Math.PI / 2).scale(.168, .2, .175), CREME, 0, .404, -.1); // a boca do posto, forrada
  for (const r of RODAS) { const R = r.raio + .035; peca(fixo, new THREE.CylinderGeometry(R, R, r.larga + .05, 18, 1, true, Math.PI * .06, Math.PI * .88).rotateZ(Math.PI / 2), COR, r.x - r.l * .015, r.raio + .025, r.z); }
  for (const l of [-1, 1]) {
    peca(fixo, new THREE.SphereGeometry(.036, 12, 8).scale(1, .8, .6), LATAO, l * .125, .275, .575); peca(fixo, new THREE.SphereGeometry(.027, 10, 8), VIDRO, l * .125, .277, .588); // faróis
    peca(fixo, new THREE.CylinderGeometry(.026, .026, .02, 12).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#d3121c', emissive: '#4a0408', shininess: 90 }), l * .11, .35, -.615);
    peca(fixo, tubo([[l * .2, .26, .2], [l * .262, .21, .12], [l * .268, .185, -.02], [l * .262, .19, -.15]], .024), AGUA); peca(fixo, tubo([[l * .06, .2, -.56], [l * .065, .19, -.63], [l * .07, .2, -.68]], .022), CROMO); // escapamentos
    peca(fixo, caixa(.022, .1, .05), IPE, l * .13, .49, -.52); peca(fixo, new THREE.CylinderGeometry(.03, .022, .07, 10), CROMO, l * .05, .495, -.4); // pés do aerofólio e as cornetas do motor
  }
  peca(fixo, caixa(.46, .014, .11).rotateX(.14), COR, 0, .545, -.54); for (const l of [-1, 1]) peca(fixo, new THREE.CylinderGeometry(.06, .06, .02, 18).rotateZ(Math.PI / 2), IPE, l * .235, .545, -.54);
  for (let k = -2; k <= 2; k++) peca(fixo, caixa(.012, .045, .02), CROMO, k * .028, .24, .625); peca(fixo, new THREE.CapsuleGeometry(.024, .36, 4, 10).rotateZ(Math.PI / 2), AGUA, 0, .175, .625); // grade e lâmina da frente
  fundir(fixo); corpo.add(fixo); g.add(corpo);
  const vidro = peca(corpo, new THREE.CylinderGeometry(.15, .185, .12, 18, 1, true, -Math.PI * .36, Math.PI * .72), new THREE.MeshPhongMaterial({ color: '#9fd4ee', transparent: true, opacity: .38, side: THREE.DoubleSide, envMap: LATA.envMap, reflectivity: .4, depthWrite: false }), 0, .45, -.06); vidro.rotation.x = -.2;
  const chave = fazChave(); fundir(chave); chave.scale.setScalar(.8); chave.position.set(.2, .36, -.3); corpo.add(chave); // em cima da roda de trás, como nos outros dois
  const volante = new THREE.Group(); peca(volante, new THREE.TorusGeometry(.06, .011, 6, 16), PRETO); peca(volante, caixa(.115, .012, .012), CROMO); volante.position.set(0, .455, .02); volante.rotation.x = -.6; corpo.add(volante);
  const rodas = RODAS.map(r => {
    const eixo = new THREE.Group(), roda = new THREE.Group(), R = r.raio, L = r.larga / 2, perfil = [[R * .62, -L], [R * .92, -L], [R, -L * .65], [R, L * .65], [R * .92, L], [R * .62, L]].map(([a, b]) => new THREE.Vector2(a, b));
    peca(roda, new THREE.LatheGeometry(perfil, 22).rotateZ(Math.PI / 2), PNEU); peca(roda, new THREE.CylinderGeometry(R * .63, R * .63, r.larga * .7, 20).rotateZ(Math.PI / 2), PRETO);
    peca(roda, new THREE.TorusGeometry(R * .64, R * .055, 6, 24).rotateY(Math.PI / 2), IPE, r.l * L); peca(roda, new THREE.SphereGeometry(R * .17, 10, 8).scale(.6, 1, 1), CROMO, r.l * L * .95);
    for (let k = 0; k < 5; k++) peca(roda, caixa(L * .3, R * .6, R * .19).translate(0, R * .31, 0).rotateX(k * Math.PI * 2 / 5), CROMO, r.l * L * .85); // cinco raios
    fundir(roda); eixo.position.set(r.x, R, r.z); eixo.add(roda); g.add(eixo); peca(eixo, new THREE.CylinderGeometry(.012, .012, .16, 7).rotateZ(Math.PI / 2), CROMO, -r.l * .1);
    return { ...r, eixo, roda, mola: peca(g, mola(.028, 4, .011), CREME, r.l * .235, R, r.z + (r.frente ? -.02 : .02)) };
  });
  g.traverse(o => { if (o.isMesh && o !== vidro) o.castShadow = true; }); return { g, corpo, rodas, volante, chave };
}
