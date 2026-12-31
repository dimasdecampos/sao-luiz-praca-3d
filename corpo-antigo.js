// O corpo simples, de peças soltas, que o jogo usava antes do corpo.js: leve de montar e sem esqueleto. Fica de reserva para a chave "Bonecos novos"
// (melhorias.js) e para o aparelho que não conseguir carregar o corpo novo. Veste o que dá do perfil: o que é só do novo vira o mais parecido.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fundir } from './leve.js';
import { sombraMole } from './tempo.js';
import { PELES, CABELOS, trajeDeXerife } from './perfil.js';
import { NO_AR, QUIQUE, ESTIRADO, LEVANTA, DURA, BEIRA } from './corpo.js';

// peças iguais para todos os bonecos (uma pessoa de 1,75 m; as juntas giram pela ponta de cima)
const capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const COXA = capsula(.075, .34).translate(0, -.22, 0), CANELA = capsula(.06, .34).translate(0, -.22, 0), PE = new THREE.CapsuleGeometry(.055, .15, 4, 10).rotateX(Math.PI / 2).scale(1, .8, 1).translate(0, -.036, .05);
const BRACO = capsula(.05, .24).translate(0, -.16, 0), ANTEBRACO = capsula(.045, .22).translate(0, -.15, 0), MAO = new THREE.SphereGeometry(.05, 6, 5).translate(0, -.04, 0);
const TRONCO = capsula(.15, .3).scale(1, 1, .68), QUADRIL = capsula(.14, .06).scale(1, 1, .7), PESCOCO = new THREE.CylinderGeometry(.05, .055, .1, 8);
// cabeça com nariz e orelhas
const CABECA = mergeGeometries([new THREE.SphereGeometry(.115, 16, 12).scale(.92, 1.08, 1), new THREE.SphereGeometry(.017, 8, 6).scale(.9, 1.15, 1).translate(0, -.012, .115),
  ...[-1, 1].map(l => new THREE.SphereGeometry(.026, 8, 6).scale(.45, 1, .75).translate(l * .107, 0, -.004))]), CABELO = new THREE.SphereGeometry(.122, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55).scale(.93, 1.08, 1.02);
// o rosto em duas cores: o branco dos olhos; pupilas, sobrancelhas e a boca sorrindo
const BRANCO_OLHOS = mergeGeometries([-.04, .04].map(x => new THREE.SphereGeometry(.0185, 10, 8).scale(1, 1.05, .5).translate(x, .018, .1)));
const TRACOS = mergeGeometries([...[-.04, .04].flatMap(x => [new THREE.SphereGeometry(.0105, 8, 6).scale(1, 1.1, .5).translate(x * .97, .017, .1085), new THREE.CapsuleGeometry(.0042, .026, 2, 5).rotateZ(Math.PI / 2 - x * 3).translate(x, .05, .1)]),
  new THREE.TorusGeometry(.032, .0042, 5, 12, Math.PI * .7).rotateZ(Math.PI * 1.15).translate(0, -.03, .103)].map(q => (q.deleteAttribute('uv'), q)));
const ABA = new THREE.CylinderGeometry(.22, .22, .015, 16), COPA = new THREE.CylinderGeometry(.11, .12, .1, 14);
const FITA = new THREE.CylinderGeometry(.121, .121, .025, 14), ABA_COURO = new THREE.CylinderGeometry(.19, .19, .012, 16), COPA_COURO = new THREE.CylinderGeometry(.095, .11, .13, 14);
const BONE = new THREE.SphereGeometry(.127, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, .95, 1.05), BICO = new THREE.BoxGeometry(.17, .012, .1).translate(0, 0, .125);
const CARTOLA = new THREE.CylinderGeometry(.085, .09, .2, 14), ABA_CARTOLA = new THREE.CylinderGeometry(.15, .15, .012, 16), FITA_CARTOLA = new THREE.CylinderGeometry(.092, .092, .04, 14);
// a carapuça do saci: um tubo mole que veste a cabeça e cai para trás, com a barra dobrada. [altura, para trás, raio, inclinação de cada anel]
const ESTRELA = (() => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .02 : .045; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(f, { depth: .012, bevelEnabled: false }); })(); // a do xerife
const GORRO = (() => {
  const aneis = [[0, 0, .127, 0], [.05, 0, .125, 0], [.1, -.006, .108, -.1], [.145, -.022, .084, -.35], [.18, -.052, .06, -.75], [.193, -.092, .041, -1.2], [.183, -.13, .026, -1.7], [.158, -.156, .012, -2.2], [.146, -.162, .001, -2.4]];
  const n = 16, pos = [], idx = [];
  for (const [y, z, r, t] of aneis) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = Math.sin(a) * r; pos.push(Math.cos(a) * r * .96, y - u * Math.sin(t), z + u * Math.cos(t)); }
  for (let j = 0; j < aneis.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const tubo = new THREE.BufferGeometry(); tubo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tubo.setIndex(idx); tubo.computeVertexNormals();
  const barra = new THREE.TorusGeometry(.122, .017, 7, 20).rotateX(Math.PI / 2).scale(.97, 1.15, 1); barra.deleteAttribute('uv');
  return mergeGeometries([tubo, barra]);
})();
const CINTO = new THREE.CylinderGeometry(.146, .146, .036, 14).scale(1, 1, .72), TOCO = capsula(.078, .06).translate(0, -.05, 0);
const CABELO_LONGO = new THREE.CapsuleGeometry(.1, .2, 3, 8).scale(1, 1, .62);
// a saia: um pano até o joelho. Cada anel: [abaixo do quadril, meia largura, meia fundura, quanto acompanha as coxas]
const SAIA = [[-.12, .15, .108, 0], [-.04, .182, .14, .5], [.05, .2, .155, 1], [.19, .212, .165, 1], [.33, .226, .175, 1], [.48, .24, .185, 1]], GOMOS = 20, panos = {};
const pano = cor => (panos[cor] ||= new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide }));
function fazerSaia(cor) {
  const n = GOMOS + 1, pos = new THREE.BufferAttribute(new Float32Array(SAIA.length * n * 3), 3), geo = new THREE.BufferGeometry(), idx = []; let antes = null;
  for (let j = 0; j < SAIA.length - 1; j++) for (let i = 0; i < GOMOS; i++) { const a = j * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setAttribute('position', pos); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.1, 0), .8);
  const malha = new THREE.Mesh(geo, pano(cor)); malha.position.y = .93;
  // a frente do pano vai com a coxa que está mais à frente, e as costas com a que está mais atrás: a perna nunca sai pelo lado
  malha.dobrar = (e, d) => {
    if (antes && Math.abs(antes[0] - e) + Math.abs(antes[1] - d) < .002) return; antes = [e, d];
    const frente = Math.min(e, d), tras = Math.max(e, d), k = 1 - .4 * Math.min(1, Math.max(0, -(e + d) / Math.PI)); // sentada, o pano assenta nas coxas
    SAIA.forEach(([y, rx, rz, w], j) => { for (let i = 0; i < n; i++) {
      const g = i / GOMOS * Math.PI * 2, s = Math.sin(g), f = Math.min(1, Math.max(0, .5 + .8 * s)), a = (tras + (frente - tras) * f) * w, z = s * rz * (1 + (k - 1) * w), c = Math.cos(a), q = Math.sin(a);
      pos.setXYZ(j * n + i, Math.cos(g) * rx, -y * c - z * q, -y * q + z * c);
    } });
    pos.needsUpdate = true; geo.computeVertexNormals();
    const m = geo.attributes.normal; for (let j = 0; j < SAIA.length; j++) { const a = j * n, b = a + GOMOS, v = [0, 1, 2].map(c => (m.getComponent(a, c) + m.getComponent(b, c)) / 2); m.setXYZ(a, ...v); m.setXYZ(b, ...v); } // sem emenda
  };
  malha.dobrar(0, 0); return malha;
}
const LENCO = new THREE.TorusGeometry(.068, .02, 6, 12).rotateX(Math.PI / 2), COLAR = new THREE.TorusGeometry(.112, .012, 6, 18).rotateX(Math.PI / 2).scale(1, 1, .86);
const MASCARA = new THREE.BoxGeometry(.2, .05, .03), PENA = new THREE.ConeGeometry(.015, .1, 5), CAPA = new THREE.BoxGeometry(.36, .78, .025), FAIXA = new THREE.BoxGeometry(.055, .56, .02);
const CACHIMBO = new THREE.CylinderGeometry(.008, .008, .09, 5).rotateX(Math.PI / 2), FORNILHO = new THREE.CylinderGeometry(.018, .014, .04, 6);
const tintas = {}, tinta = cor => (tintas[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
// camisa xadrez do caipira: a cor da pessoa com listras claras e escuras cruzadas
const xadrez = {};
function tintaXadrez(cor) {
  if (xadrez[cor]) return xadrez[cor];
  const t = document.createElement('canvas'); t.width = t.height = 32;
  const g = t.getContext('2d');
  g.fillStyle = cor; g.fillRect(0, 0, 32, 32);
  g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(0, 4, 32, 8); g.fillRect(4, 0, 8, 32);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(20, 0, 3, 32); g.fillRect(0, 20, 32, 3);
  const mapa = new THREE.CanvasTexture(t); mapa.colorSpace = THREE.SRGBColorSpace; mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping; mapa.repeat.set(2, 2);
  return (xadrez[cor] = new THREE.MeshLambertMaterial({ map: mapa }));
}
const ALTO_CABECA = [.135, .18, .17, .215, .28, .25]; // do meio da cabeça até o topo de cada chapéu (0: sem chapéu)
const ESTILO = [0, 1, 2, 0, 1, 0, 0, 0, 1, 1]; // cada cabelo da lista de hoje: 0 curto, 1 comprido, 2 careca
const suave = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, eixo = new THREE.Vector3();

// a mesma tomada do corpoNovo: o passeio.js não sabe qual dos dois está usando
export function corpoAntigo(perfil) {
  if (perfil.xerife) perfil = trajeDeXerife(perfil);
  const p = { ...perfil, estilo: ESTILO[perfil.estilo] ?? 0, chapeu: perfil.chapeu > 5 ? 0 : perfil.chapeu, tema: perfil.tema > 4 ? 0 : perfil.tema, calca: perfil.roupa > 3 ? perfil.camisa : perfil.calca }, crianca = p.crianca === 1, mulher = p.sexo === 1 && !crianca;
  const g = new THREE.Group(); const ESC = crianca ? .74 : mulher ? 1.07 : 1.12; g.scale.setScalar(ESC); // um tico maior, como os casarões; ao volante o grupo encolhe, e as contas do assento usam sempre o ESC
  const corpo = new THREE.Group(), juntas = []; g.add(corpo);
  const pele = PELES[p.pele], cabelo = CABELOS[p.cabelo], camisa = p.camisa, calca = p.calca, tema = p.tema;
  const blusa = tema === 1 ? tintaXadrez(camisa) : camisa; // caipira: xadrez
  const peca = (pai, geo, cor, x, y, z = 0) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? tinta(cor) : cor); o.position.set(x, y, z); pai.add(o); return o; }; // sem sombra de verdade: ela ficaria parada onde o boneco nasceu
  const junta = (pai, x, y) => { const o = new THREE.Group(); o.position.set(x, y, 0); pai.add(o); return o; };
  const saci = tema === 4; // de uma perna só, calção e pé no chão: anda aos pulos
  const pernas = (saci ? [.035] : [-.09, .09]).map(x => {
    const quadril = junta(corpo, x, .93); peca(quadril, COXA, p.saia && !saci ? pele : calca, 0, 0); // de saia, a perna é cor da pele
    const joelho = junta(quadril, 0, -.44); peca(joelho, CANELA, saci || p.saia ? pele : calca, 0, 0); peca(joelho, PE, saci ? pele : '#3a2c22', 0, -.43);
    return { quadril, joelho };
  });
  const bracos = [-1, 1].map(l => {
    const ombro = junta(corpo, l * (mulher ? .158 : .18), 1.41); ombro.rotation.z = l * .1; peca(ombro, BRACO, blusa, 0, 0);
    const cotovelo = junta(ombro, 0, -.3); peca(cotovelo, ANTEBRACO, pele, 0, 0); peca(cotovelo, MAO, pele, 0, -.27);
    return { ombro, cotovelo };
  });
  const quadril = peca(corpo, QUADRIL, calca, 0, .96), tronco = peca(corpo, TRONCO, blusa, 0, 1.22); peca(corpo, PESCOCO, pele, 0, 1.5);
  if (mulher) { tronco.scale.set(.88, 1, .95); quadril.scale.set(1.12, 1, 1.05); }
  if (saci) peca(corpo, TOCO, calca, -.085, .93);
  if (!p.saia && !saci && tema !== 3) peca(corpo, CINTO, '#3a2c22', 0, 1.03).scale.set(mulher ? .98 : 1.02, 1, 1);
  const cabeca = junta(corpo, 0, 1.62); if (crianca) cabeca.scale.setScalar(1.25); peca(cabeca, CABECA, pele, 0, 0);
  if (p.estilo !== 2) peca(cabeca, CABELO, cabelo, 0, .01, -.008).rotation.x = -.5; // inclinado para trás: a testa e os olhos aparecem
  if (p.estilo === 1) peca(cabeca, CABELO_LONGO, cabelo, 0, -.1, -.065);
  peca(cabeca, BRANCO_OLHOS, '#f7f4ee', 0, 0); peca(cabeca, TRACOS, p.pele > 3 ? '#120d0a' : '#33211a', 0, 0);
  // chapéus: palha, boné (da cor da camisa), couro de tropeiro, cartola de folia e o gorro do saci
  if (p.chapeu === 1) { peca(cabeca, ABA, '#e2c27a', 0, .08); peca(cabeca, COPA, '#e2c27a', 0, .13); peca(cabeca, FITA, '#8b3a2b', 0, .1); }
  if (p.chapeu === 2) { peca(cabeca, BONE, camisa, 0, .05); peca(cabeca, BICO, camisa, 0, .075); }
  if (p.chapeu === 3) { peca(cabeca, ABA_COURO, '#7a4a2a', 0, .085); peca(cabeca, COPA_COURO, '#7a4a2a', 0, .15); peca(cabeca, FITA, '#3a2c22', 0, .105); }
  if (perfil.xerife) { peca(cabeca, ESTRELA, '#ffc21a', 0, .15, .2); peca(corpo, ESTRELA, '#ffc21a', .08, 1.27, .16); }
  if (p.chapeu === 4) { peca(cabeca, ABA_CARTOLA, '#7b2cbf', 0, .085); peca(cabeca, CARTOLA, '#7b2cbf', 0, .18); peca(cabeca, FITA_CARTOLA, '#ffc21a', 0, .11); }
  if (p.chapeu === 5) { peca(cabeca, GORRO, '#d62828', 0, .06, -.004).rotation.x = -.2; }
  // temas da cultura local
  if (tema === 1) peca(corpo, LENCO, '#e5243b', 0, 1.47, .005); // caipira: lenço no pescoço
  if (tema === 2) { // carnaval: máscara com pena e colar de miçangas
    peca(cabeca, MASCARA, '#ffc21a', 0, .02, .106).scale.z = .4;
    const pena = peca(cabeca, PENA, '#22a45d', .12, .1, .06); pena.rotation.z = -.7;
    peca(corpo, COLAR, '#ffc21a', 0, 1.45, .012).rotation.x = .3; const colar = peca(corpo, COLAR, '#2ec4b6', 0, 1.41, .016); colar.rotation.x = .3; colar.scale.set(1.22, 1, 1.08);
  }
  if (tema === 3) { // Festa do Divino: capa e fita vermelhas
    const capa = peca(corpo, CAPA, '#c1121f', 0, 1.06, -.13); capa.rotation.x = .08;
    const fita = peca(corpo, FAIXA, '#e5243b', 0, 1.24, .11); fita.rotation.z = .6;
  }
  if (tema === 4 && !crianca) { peca(cabeca, CACHIMBO, '#5a3b22', .035, -.045, .14); peca(cabeca, FORNILHO, '#3a2c22', .035, -.025, .185); } // saci: cachimbo

  g.traverse(o => { if (o.isGroup) juntas.push(o); }); for (const o of juntas) fundir(o, true); // cada parte que se mexe vira uma ou duas malhas
  const saia = p.saia ? fazerSaia(calca) : null; if (saia) corpo.add(saia); // depois de juntar as peças: ela muda de forma com as pernas
  const ajeitarSaia = () => saia?.dobrar(pernas[0].quadril.rotation.x, pernas[pernas.length - 1].quadril.rotation.x);
  g.add(sombraMole(.95, .95));

  // o corpo do voo: rodopia de costas pelo ar, cai estirado, quica, fica um pouco no chão, senta e se levanta
  function poseVoo(t) {
    const cai = NO_AR + QUIQUE, ergue = cai + ESTIRADO;
    const u = Math.min(1, t / NO_AR), q = Math.min(1, Math.max(0, (t - NO_AR) / QUIQUE)), CHAO = .14, s = Math.max(0, Math.min(1, (t - ergue) / LEVANTA));
    const senta = suave(s, 0, .4), junta_ = suave(s, .35, .6), pe = suave(s, .55, 1); // três tempos para levantar
    let inclina = t < NO_AR ? -Math.PI * 2.5 * (1 - (1 - u) ** 1.3) : -Math.PI / 2; // uma volta e um quarto para trás
    let quadril_ = t < NO_AR ? mix(.93, CHAO, u) + 4 * 2.6 * u * (1 - u) : CHAO + 4 * .28 * q * (1 - q);
    if (s) { inclina = mix(-Math.PI / 2, -.1, senta) + junta_ * (1 - pe) * .6 + .1 * pe; quadril_ = mix(CHAO, .93, pe); }
    corpo.rotation.set(inclina, 0, t < NO_AR ? Math.sin(u * Math.PI) * .35 : 0);
    corpo.position.set(0, quadril_, 0).sub(eixo.set(0, .93, 0).applyEuler(corpo.rotation)); // gira pelo quadril, não pelos pés
    const mole = t < NO_AR ? Math.min(1, u * 6) : (1 - q) * .5, dobra = pe < 1 ? Math.acos(Math.min(1, quadril_ / .93)) : 0; // mole: braços e pernas à solta
    pernas.forEach(({ quadril, joelho }, i) => {
      const l = i ? 1 : -1, b = Math.sin(t * 13 + i * 2.4) * mole;
      quadril.rotation.x = s ? mix(mix(0, -1.45, senta), -dobra - inclina, junta_) : -.35 * mole + b * .7;
      joelho.rotation.x = s ? mix(senta * .15, dobra * 2, junta_) : .15 + .6 * mole + b * .4; quadril.rotation.z = l * .22 * (1 - junta_);
    });
    bracos.forEach(({ ombro, cotovelo }, i) => {
      const l = i ? 1 : -1, b = Math.sin(t * 15 + i * 1.9) * mole;
      ombro.rotation.set(s ? mix(senta * .5, 0, pe) : -.4 * mole + b, 0, l * mix(mix(1.35, .35, senta), .1, pe) + b * .5); // no chão, de braços abertos
      cotovelo.rotation.set(mix(-.25 - .4 * mole, -.2, pe), 0, 0);
    });
    ajeitarSaia();
  }
  let olhaX = 0, olhaY = 0; const v = new THREE.Vector3();
  function quadro(dt, eu) {
      const { fase, mexe, corre, sente, noChao, gesto, tg } = eu, anda = 1 - corre; corpo.position.z = 0; pernas.forEach(({ quadril }) => { quadril.rotation.z = 0; });
      const amplo = (.7 + .3 * corre) * mexe, b = Math.sin(fase) * amplo;
      pernas.forEach(({ quadril, joelho }, i) => {
        // positivo: a perna vai para trás. Correndo, a coxa sobe mais à frente do que vai para trás
        const p = fase + (i ? Math.PI : 0); quadril.rotation.x = (Math.sin(p) * (.525 * anda + .62 * corre) - .22 * corre) * mexe;
        if (saci) { quadril.rotation.x = -.25 * mexe - Math.cos(fase) * .3 * amplo; joelho.rotation.x = .35 * mexe + Math.cos(fase) * .45 * amplo; return; }
        // andando, o joelho dobra quando o pé sai do chão e vem para a frente, e só um pouco quando pisa;
        // correndo, o calcanhar sobe quase até o quadril e a perna de apoio amortece a pisada
        const andar = (Math.max(0, -Math.cos(p + .2)) ** 1.5 * 1.1 + .08) * .7, correr = Math.max(0, -Math.cos(p + .5)) ** 1.2 * 1.9 + Math.max(0, Math.cos(p)) * .3 + .1;
        joelho.rotation.x = (andar * anda + correr * corre) * mexe;
      });
      corpo.rotation.y = -b * (.09 + .05 * corre); corpo.rotation.z = 0; // os ombros giram contra o quadril
      bracos.forEach(({ ombro, cotovelo }, i) => {
        const a = (i ? b : -b) * (.62 + .18 * corre); ombro.rotation.z = (i ? .1 : -.1) * (1 - .4 * corre); cotovelo.rotation.z = 0; ombro.rotation.x = a;
        // andando, o braço que vai à frente dobra mais o cotovelo; correndo, cotovelo em ângulo reto, bombeando
        cotovelo.rotation.x = -.2 - ((.12 + Math.max(0, -a) * .5) * anda + (1.25 + Math.max(0, -a) * .3) * corre) * mexe;
      });
      corpo.rotation.x = (.04 * anda + .2 * corre) * mexe; // inclina para a frente (bem mais correndo)
      // andando, sobe no meio do passo e desce quando o pé pisa; correndo é o contrário: no alto entre uma passada e outra (os dois pés no ar)
      corpo.position.y = ((Math.abs(Math.cos(fase)) * .045 - .022) * anda + (Math.abs(Math.sin(fase)) * .085 - .035) * corre) * mexe;
      corpo.position.x = -Math.cos(fase) * (.018 * anda + .006 * corre) * mexe; // o peso passa de um pé para o outro
      if (saci) corpo.position.y = (Math.max(0, Math.sin(fase)) * (.2 + .1 * corre) - .03) * mexe;
      // sentado: coxas para a frente, canelas para baixo, mãos nas coxas e o quadril na altura do assento
      if (sente > 0) {
        const e = sente * sente * (3 - 2 * sente), quadril = eu.assento / ESC + .075 - .93;
        const ir = (o, alvo) => { o.rotation.x += (alvo - o.rotation.x) * e; };
        // noChao: sentado no chão (o cinema do coreto), joelhos dobrados para cima e as mãos neles
        pernas.forEach(({ quadril: q, joelho }) => { ir(q, noChao ? -2.2 : -Math.PI / 2); ir(joelho, noChao ? 1.5 : Math.PI / 2); });
        bracos.forEach(({ ombro, cotovelo }) => { ir(ombro, noChao ? -1 : -.45); ir(cotovelo, noChao ? -.35 : -.75); });
        corpo.position.y += (quadril - corpo.position.y) * e; if (crianca && !noChao) corpo.position.z = BEIRA / ESC * e;
      }
      if (gesto !== null) {
        const t = tg, f = Math.max(0, Math.min(1, t * 4, (DURA[gesto] - t) * 4)); // entra e sai aos poucos
      const ir = (o, eixo, alvo) => { o.rotation[eixo] += (alvo - o.rotation[eixo]) * f; };
      if (gesto === 0) { const { ombro, cotovelo } = bracos[1]; ir(ombro, 'x', 0); ir(ombro, 'z', 2.55); ir(cotovelo, 'x', 0); ir(cotovelo, 'z', .25 + Math.sin(t * 10) * .45); }
      if (gesto === 2) bracos.forEach(({ ombro, cotovelo }, i) => { const l = i ? 1 : -1; ir(ombro, 'x', -1.05); ir(ombro, 'z', -l * (.33 - .26 * Math.abs(Math.sin(t * 8)))); ir(cotovelo, 'x', -.7); });
      if (gesto === 1) {
        const b = Math.sin(t * 6.2);
        corpo.position.y += Math.abs(b) * .06 * f; corpo.rotation.y = Math.sin(t * 3.1) * .55 * f; corpo.rotation.z = b * .07 * f;
        bracos.forEach(({ ombro, cotovelo }, i) => { const l = i ? 1 : -1; ir(ombro, 'x', -1.5 + b * l * .9); ir(ombro, 'z', l * .45); ir(cotovelo, 'x', -1.1); });
        pernas.forEach(({ quadril, joelho }, i) => { const p = Math.max(0, i ? b : -b); ir(quadril, 'x', -p * .75); ir(joelho, 'x', p * 1.15); });
      }
      }
      // a cabeça vira para o alvo (quem fala, ou o telão)
      let ax = 0, ay = 0;
      if (este.alvo) { g.updateWorldMatrix(true, false); g.worldToLocal(v.copy(este.alvo)); ax = Math.atan2(v.x, v.z); ay = Math.atan2(1.62 + corpo.position.y - v.y, Math.hypot(v.x, v.z)); if (Math.abs(ax) > 1.9) ax = ay = 0; }
      const k = 1 - Math.exp(-dt * 6), lim = (n, m) => Math.max(-m, Math.min(m, n)); olhaX += (lim(ax, .95) - olhaX) * k; olhaY += (lim(ay, .4) - olhaY) * k; cabeca.rotation.set(olhaY, olhaX, 0, 'YXZ');
      ajeitarSaia();
  }
  const este = { grupo: g, cabeca, alto: (ALTO_CABECA[p.chapeu] ?? .28) * (crianca ? 1.25 : 1), alvo: null, passo: crianca ? [5, 2.9] : [3.5, 2.1], quadro, poseVoo, acompanhar: ajeitarSaia, remover() { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); } };
  return este;
}
