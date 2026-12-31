// O corpo do boneco: contínuo e com esqueleto (clavícula, cotovelo, punho e duas juntas em cada dedo). As peças vêm de gente/*.bin.gz (feitas por
// boneco-novo/modelar.py, no Blender); aqui entram a escolha das peças e das cores pelo perfil, os ossos e os movimentos. Quem anda, desvia e senta é o passeio.js.
import * as THREE from 'three';
import { PELES, CABELOS, BARBAS, trajeDeXerife } from './perfil.js';
import { sombraMole } from './tempo.js';
import { iluminar } from './noite.js';

const CAB = ['Curto', 'Longo', null, 'Raspado', 'Chanel', 'Cachos', 'Black', 'Coque', 'Rabo', 'Trancas'], TAPA_ORELHA = [1, 4, 5, 6], CH = [null, 'Palha', 'Bone', 'Couro', 'Cartola', 'Gorro', 'Fitas']; // na ordem das listas do perfil.js
const CABECA = .86; // a cabeça, em relação à da forma feita no Blender: maior que isso fica desproporcional ao corpo
// a criança: cabeça maior para o corpo, pernas mais curtas e passo mais miúdo; usa sempre a forma reta, também na menina
const CRIANCA = { esc: .74, cabeca: 1.06, perna: .91, passo: [5.5, 3.1] }, QUADRIL = .8, encurta = y => (y < QUADRIL ? y * CRIANCA.perna : y - QUADRIL * (1 - CRIANCA.perna));
const juntasDeCrianca = j => Object.fromEntries(Object.entries(j).map(([k, v]) => [k, ['peito', 'cabeca', 'ombro', 'clav', 'quadril', 'joelho', 'pe', 'olhos', 'sobr', 'saia'].includes(k) ? [v[0], encurta(v[1]), v[2]] : v]));
export const BEIRA = .16; // metros: a coxa da criança é curta, e ela senta mais na beira do banco, para a canela cair fora do assento
const LONGE = 13; // metros: daí para lá o corpo é a versão leve

const formas = {};
async function forma(nome) {
  const endereco = new URL(`gente/${nome}.bin.gz${new URL(import.meta.url).search}`, import.meta.url); let r = null; // a mesma versão deste arquivo
  for (let vez = 0; !r; vez++) try { const q = await fetch(endereco); if (!q.ok) throw new Error(`${nome}: ${q.status}`); r = await new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch (e) { if (vez > 2) throw e; await new Promise(ok => setTimeout(ok, 600)); }
  const b = r, t = new DataView(b).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, t))), n = cab.n;
  let em = 4 + t; const pega = (Tipo, q) => { const a = new Tipo(b, em, q); em += Math.ceil(a.byteLength / 4) * 4; return a; };
  return { ...cab, partes: new Map(cab.partes.map(([nm, ...r]) => [nm, r])), pos: pega(Int16Array, n * 3), nor: pega(Int8Array, n * 3), osso: pega(Uint8Array, n * 4), peso: pega(Uint8Array, n * 4), cor: pega(Uint8Array, n), luz: pega(Uint8Array, n), idx: pega(Uint16Array, cab.i) };
}
export const carregar = async () => { [formas.homem, formas.mulher] = await Promise.all([forma('homem'), forma('mulher')]); };

// um material só para todo mundo: a cor vem em cada ponto, e a estampa do tecido é desenhada pela posição na roupa parada
// o voo da mãozada dos bonecões (segundos): no ar, o quique, estirado no chão e levantando; e quanto dura cada gesto
export const NO_AR = 1.25, QUIQUE = .4, ESTIRADO = 1.4, LEVANTA = 1.5, VOO = NO_AR + QUIQUE + ESTIRADO + LEVANTA, DURA = [3.2, 9, 3.6];
const material = new THREE.MeshLambertMaterial({ vertexColors: true });
material.onBeforeCompile = sh => {
  iluminar(sh); // a luz dos lampiões e a rebatida do chão, como nos outros materiais
  sh.vertexShader = 'attribute vec2 pano;\nvarying vec2 vPano;\nvarying vec3 vParado, vVirado;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPano = pano; vParado = position; vVirado = normal;');
  sh.fragmentShader = `varying vec2 vPano;\nvarying vec3 vParado, vVirado;
  float sorte(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9458.5); }
  vec3 flor(vec2 q, vec3 fundo) { // chita: flores grandes, miolo e folhas
    vec2 c = floor(q); vec3 cor = fundo;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 k = c + vec2(float(i), float(j)); float s = sorte(k), a0 = s * 6.28; vec2 d = q - k - .5 - .22 * vec2(cos(a0 * 3.), sin(a0 * 5.)); float r = length(d), a = atan(d.y, d.x) + a0;
      float folha = .47 * pow(abs(cos(a * 1.5)), 6.); if (r < folha) cor = vec3(.02, .22, .07);
      if (r < .30 + .07 * cos(a * 5.)) cor = s < .4 ? vec3(.95, .55, .02) : s < .72 ? vec3(.92, .88, .82) : vec3(.85, .06, .22);
      if (r < .20 + .05 * cos(a * 5.) && r > .13) cor *= .72; if (r < .095) cor = s < .4 ? vec3(.5, .05, .03) : vec3(.95, .6, .05);
    } return cor; }\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if (vPano.x > 3.5) { // o colete do xerife, aberto na frente, por cima da camisa
      float ax = abs(vParado.x), y = vParado.y, abre = mix(.022, .062, clamp((y - .95) / .3, 0., 1.));
      if (y > .86 && !(ax > .172 && y > 1.) && !(vVirado.z > 0. && ax < abre)) diffuseColor.rgb = (vVirado.z > 0. && ax < abre + .009 || y < .872 ? vec3(.10, .045, .02) : vec3(.20, .085, .035)) * vPano.y;
    } else if (vPano.x > .5) {
      vec2 q = vec2(abs(vVirado.x) > .8 ? vParado.z : vParado.x, vParado.y); vec3 base = diffuseColor.rgb;
      if (vPano.x < 1.5) { vec2 f = fract(q / .062); float a = step(f.x, .42), b = step(f.y, .42); base *= 1. - .42 * a - .42 * b * (1. - .35 * a); vec2 g = abs(fract(q / .062 - .21) - .5); base = mix(base, vec3(vPano.y), .5 * max(step(.46, g.x), step(.46, g.y))); }
      else if (vPano.x < 2.5) base = mix(base, vec3(.86 * vPano.y), step(.5, fract(q.y / .058)));
      else base = flor(q / .088, base / max(vPano.y, .1)) * vPano.y;
      diffuseColor.rgb = base;
    }`);
};
const suave = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.min(b, Math.max(a, v));

// as peças do perfil
function escolher(p) {
  const mulher = p.sexo === 1, saci = p.tema === 4, roupa = !mulher && p.roupa > 2 ? 0 : p.roupa ?? (mulher ? 3 : 0), vestido = roupa > 3, baixo = vestido ? (roupa === 5 ? 3 : 2) : p.baixo ?? (p.saia ? 2 : 0), chapeu = p.chapeu || 0, justa = roupa >= 3;
  const calcado = saci ? 4 : p.calcado ?? (mulher ? 3 : 0), t = ['Cabeca', 'Rosto', 'Maos', vestido || justa ? 'Blusa' : ['Camisa', 'Camiseta', 'Moletom'][roupa], ['Calca', 'Bermuda', 'Saia', 'SaiaLonga'][baixo], ['Tenis', 'Bota', 'Chinelo', 'Sapato', 'Pes'][calcado]];
  if (roupa !== 2) t.push('Bracos'); if (baixo) t.push('Pernas'); if (calcado === 2) t.push('Pes'); if (justa && mulher) t.push('Cos');
  if (CAB[p.estilo || 0]) t.push('Cab_' + CAB[p.estilo || 0]); const orelha = !TAPA_ORELHA.includes(p.estilo); if (orelha) t.push('Orelhas');
  if (!mulher && p.barba) t.push(BARBAS[p.barba] + (p.barba === 1 && p.estilo === 2 ? 'Careca' : '')); if (chapeu) t.push('Ch_' + CH[chapeu]);
  t.push(...[[], ['Oculos'], ['OculosEscuros'], ['Mochila'], orelha ? ['Brincos'] : []][p.acessorio || 0]);
  t.push(...[[], ['Lenco'], ['Mascara', 'Colar'], ['Capa', 'FitaDivino'], p.crianca ? [] : ['Cachimbo'], ['FitasCruzadas', 'Paias']][p.tema || 0]);
  return { nomes: t, vestido, porFora: mulher && !justa, cosAlto: p.crianca === 1 && mulher && justa, bota: calcado === 1 };
}

// ---------- o xerife do velho oeste: chapéu de aba virada, estrela no peito e no chapéu, cinto com fivela e coldre. Medidas do corpo parado, em metros ----------
let traje = null;
function pecasDoXerife() {
  const M = (cor, extra) => { const m = new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide, ...extra }); m.onBeforeCompile = iluminar; return m; }, couro = M('#6b3f22'), fita = M('#2a1a12'), ouro = M('#f2b52a', { emissive: '#5a3a00' }), aco = M('#8d9096'), madeira = M('#8a5a34');
  // a copa, com o vinco no alto, e a aba, que sobe dos lados e desce na frente
  const copa = new THREE.CylinderGeometry(.098, .14, .165, 28, 5); { const q = copa.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = Math.max(0, q.getY(i) / .0825); q.setY(i, q.getY(i) - .042 * k * Math.exp(-((x / .04) ** 2)) + .012 * k * (z > 0 ? -1 : 1)); q.setX(i, x * (z > 0 ? 1 - .22 * k : 1)); q.setZ(i, z * 1.08); } copa.computeVertexNormals(); }
  const aba = new THREE.RingGeometry(.128, .27, 40, 5); aba.rotateX(-Math.PI / 2); { const q = aba.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i) * 1.12, r = Math.max(0, Math.hypot(x, z) - .13) / .14; q.setZ(i, z); q.setY(i, r * r * (.085 * (x / .27) ** 2 - .035 * (z / .3) ** 2)); } aba.computeVertexNormals(); }
  const banda = new THREE.CylinderGeometry(.134, .1425, .03, 28, 1, true).scale(1, 1, 1.08);
  // a estrela de cinco pontas, com uma bolinha em cada uma
  const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .44 : 1; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } f.closePath();
  const estrela = new THREE.ExtrudeGeometry(f, { depth: .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .1, bevelSegments: 1 }), ponta = new THREE.SphereGeometry(.15, 8, 6), cinto = new THREE.CylinderGeometry(1, 1, .046, 28, 1, true), caixa = new THREE.BoxGeometry(1, 1, 1);
  return { couro, fita, ouro, aco, madeira, copa, aba, banda, estrela, ponta, cinto, caixa };
}
function aparamentar(O, abs, crianca) {
  const t = traje ||= pecasDoXerife(), sobe = crianca ? encurta(1.4) - 1.4 : 0; // sobe: a criança tem a perna mais curta
  const em = (pai, x, y, z) => { const o = new THREE.Group(), q = abs[pai]; o.position.set(x - q[0], y + sobe - q[1], z - q[2]); O[pai].add(o); return o; }, poe = (pai, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); pai.add(o); return o; };
  const estrela = (pai, tam) => { const e = new THREE.Group(); e.scale.setScalar(tam); poe(e, t.estrela, t.ouro); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * .4; poe(e, t.ponta, t.ouro, Math.cos(a) * 1.05, Math.sin(a) * 1.05, .06); } pai.add(e); return e; };
  const ch = em('cabeca', 0, 1.655, -.012); ch.rotation.x = -.05; poe(ch, t.aba, t.couro); poe(ch, t.copa, t.couro, 0, .08); poe(ch, t.banda, t.fita, 0, .018); const ec = estrela(ch, .026); ec.position.set(0, .05, .147); ec.rotation.x = -.22;
  const ep = estrela(em('peito', .088, 1.185, .124), .036); ep.rotation.set(-.12, .3, 0);
  const ci = em('corpo', 0, .905, 0); poe(ci, t.cinto, t.fita).scale.set(.214, 1, .158); poe(ci, t.caixa, t.ouro, 0, 0, .159).scale.set(.052, .044, .012); poe(ci, t.caixa, t.fita, 0, 0, .164).scale.set(.028, .022, .008);
  const co = em('quadrilD', -.222, .80, .03); co.rotation.z = -.06; poe(co, t.caixa, t.couro, 0, -.02, 0).scale.set(.034, .17, .075); poe(co, t.caixa, t.fita, 0, .035, 0).scale.set(.038, .022, .08); const cabo = poe(co, t.caixa, t.madeira, 0, .095, -.02); cabo.scale.set(.022, .075, .032); cabo.rotation.x = -.45; poe(co, t.caixa, t.aco, 0, .07, .012).scale.set(.02, .03, .045);
}

// p: perfil (perfil.js), com os campos novos: roupa, baixo, estampa, estampaBaixo, calcado, acessorio e barba (índices das listas acima)
export function corpoNovo(p) {
  const xerife = p.xerife === 1; if (xerife) p = { ...trajeDeXerife(p), chapeu: 7 }; // 7: o chapéu dele é feito aqui, em aparamentar
  const crianca = p.crianca === 1, f = formas[p.sexo === 1 && !crianca ? 'mulher' : 'homem'], j = crianca ? juntasDeCrianca(f.juntas) : f.juntas, tamCabeca = crianca ? CRIANCA.cabeca : CABECA, g = new THREE.Group(), O = {}, saci = p.tema === 4, { nomes, vestido, porFora, cosAlto, bota } = escolher(p), curta = nomes.includes('Saia');
  const C = c => new THREE.Color(c), pele = C(PELES[p.pele]), escuro = p.pele > 3, mistura = (a, b, k) => C(a).lerp(C(b), k), camisa = C(p.camisa), calca = vestido ? camisa : C(p.calca);
  const cor = { pele, boca: crianca ? mistura(pele, '#a8433c', .5) : mistura(pele, p.sexo ? '#b01f35' : '#7a1f1c', p.sexo ? .62 : .55), cabelo: C(CABELOS[p.cabelo]), camisa, detalhe: mistura(camisa, '#000', .22), calca, cos: mistura(p.calca, '#000', .4), sapato: C(p.sapato || (p.sexo ? '#8a3b2e' : '#6b4428')), sola: C('#efe9dc'), branco: C('#fbf8f2'),
    iris: C(escuro ? '#3a2012' : '#5e3a1c'), traco: C('#170e0b'), brilho: C('#fff'), palha: C('#e2c27a'), couro: C('#7a4a2a'), preto: C('#26201c'), vermelho: C('#c1121f'), amarelo: C('#ffc21a'), verde: C('#22a45d'), azul: C('#1d6fd1'), rosa: C('#ff5d8f'), roxo: C('#7b2cbf'), dourado: C('#e0a92a'), mochila: C('#2f6b4f') };
  const lisa = f.cores.map(c => (c === 'camisa' && xerife ? 4 : c === 'camisa' || (c === 'calca' && vestido) ? p.estampa || 0 : c === 'calca' ? p.estampaBaixo || 0 : 0)); let alto = 0; // alto: do pescoço ao topo do cabelo ou do chapéu
  // junta as peças numa malha só; leve: a versão de longe
  function montar(leve) {
  const partes = nomes.map(n => [n, f.partes.get(leve ? n + '~' : n)]).filter(([, q]) => q);
  const n = partes.reduce((s, [, q]) => s + q[1], 0), ni = partes.reduce((s, [, q]) => s + q[3], 0), pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), cores = new Float32Array(n * 3), oss = new Uint8Array(n * 4), pes = new Uint8Array(n * 4), pano = new Float32Array(n * 2), idx = new Uint16Array(ni);
  const some = nomes.includes('Bermuda') ? .475 : nomes.includes('Saia') ? .56 : .30; let a = 0, b0 = 0; // some: daí para cima a perna está coberta
  for (const [nome, [v0, nv, i0, qi]] of partes) {
    nor.set(f.nor.subarray(v0 * 3, (v0 + nv) * 3), a * 3); oss.set(f.osso.subarray(v0 * 4, (v0 + nv) * 4), a * 4); pes.set(f.peso.subarray(v0 * 4, (v0 + nv) * 4), a * 4);
    const cabelo = p.chapeu && nome.startsWith('Cab_'), bone = nome === 'Ch_Bone', deBaixo = ['Calca', 'Bermuda', 'Saia', 'SaiaLonga'].includes(nome);
    for (let i = 0; i < nv; i++) {
      let x = f.pos[(v0 + i) * 3] / 16000, y = f.pos[(v0 + i) * 3 + 1] / 16000, z = f.pos[(v0 + i) * 3 + 2] / 16000;
      if (cabelo && y > 1.59) { // debaixo do chapéu o cabelo fica rente à cabeça
        const dx = x / .140, dy = (y - 1.58) / .147, dz = (z + .012) / .148, r = Math.hypot(dx, dy, dz), k = mix(1, Math.min(r, 1.025) / r, suave(y, 1.59, 1.645)); x *= k; y = 1.58 + (y - 1.58) * k; z = -.012 + (z + .012) * k;
      }
      if (leve && nome === 'Cab_Raspado') { x *= 1.03; y = 1.5 + (y - 1.5) * 1.03; z = -.012 + (z + .012) * 1.03; } // de longe há menos pontos: afasta da pele, senão ela aparece em manchas
      if (deBaixo && porFora && y > .80) { const k = mix(1, .86, suave(y, .80, .88)); x *= k; z *= k; } // camisa por fora: o cós fica escondido
      if (cosAlto && y > .85 && (nome === 'Calca' || nome === 'Bermuda')) { const k = (y - .85) / .05; y = .85 + k * .105; x *= 1 + .1 * k; z *= 1 + .14 * k; } // a menina usa a forma reta, de cós baixo, com a blusa curta: o cós sobe até ela, senão a barriga fica vazada
      if (nome === 'Pernas' && y > some) { const k = mix(1, .74, suave(y, some, some + .07)), m = Math.sign(x) * .097; x = m + (x - m) * k; z *= k; } // a coxa por baixo do pano é mais fina: ao sentar, a pele furava a bermuda e a saia
      if (nome === 'Calca' && bota && y < .33) { const k = mix(.72, 1, suave(y, .25, .33)), m = Math.sign(x) * .097; x = m + (x - m) * k; z = -.008 + (z + .008) * k; } // calça dentro da bota
      if (crianca) y = encurta(y);
      if (y > alto) alto = y;
      pos[(a + i) * 3] = x; pos[(a + i) * 3 + 1] = y; pos[(a + i) * 3 + 2] = z;
      const s = f.cor[v0 + i], c = cor[f.cores[s]], l = (f.luz[v0 + i] / 255) ** 1.3; cores[(a + i) * 3] = c.r * l; cores[(a + i) * 3 + 1] = c.g * l; cores[(a + i) * 3 + 2] = c.b * l; pano[(a + i) * 2] = bone ? 0 : lisa[s]; pano[(a + i) * 2 + 1] = l;
    }
    for (let i = 0; i < qi; i++) idx[b0 + i] = f.idx[i0 + i] + a; a += nv; b0 += qi;
  }
  const geo = new THREE.BufferGeometry(), at = (nm, arr, t, norm) => geo.setAttribute(nm, new THREE.BufferAttribute(arr, t, norm));
  at('position', pos, 3); at('normal', nor, 3, true); at('color', cores, 3); at('skinIndex', oss, 4); at('skinWeight', pes, 4, true); at('pano', pano, 2); geo.setIndex(new THREE.BufferAttribute(idx, 1)); return geo;
  }

  // ossos: a junta gira pela ponta de cima; ombro com giro zero é o braço caído (a forma foi feita de braços abertos)
  const abs = {}, osso = (nome, pai, x, y, z) => { const o = O[nome] = new THREE.Bone(); abs[nome] = [x, y, z]; const q = pai ? abs[pai] : [0, 0, 0]; o.position.set(x - q[0], y - q[1], z - q[2]); (pai ? O[pai] : g).add(o); return o; };
  const preso = (nome, pai, y) => { const o = O[nome] = new THREE.Bone(); o.position.set(0, y, 0); o.rotation.order = 'ZYX'; O[pai].add(o); };
  osso('corpo', null, 0, 0, 0); osso('peito', 'corpo', ...j.peito); osso('cabeca', 'peito', ...j.cabeca); osso('olhos', 'cabeca', ...j.olhos); osso('sobr', 'cabeca', ...j.sobr);
  for (const [s, l] of [['D', -1], ['E', 1]]) {
    osso('clav' + s, 'peito', l * j.clav[0], j.clav[1], j.clav[2]); osso('ombro' + s, 'clav' + s, l * j.ombro[0], j.ombro[1], j.ombro[2]).rotation.z = l * j.abre; preso('cotovelo' + s, 'ombro' + s, -j.braco); preso('mao' + s, 'cotovelo' + s, -j.ante); O['mao' + s].rotation.order = 'YXZ';
    j.dedos.forEach(([a, b], i) => { const de = q => new THREE.Vector3(-l * q[1], -q[0], q[2]); for (const [nm, pai, q] of [['a', O['mao' + s], de(a)], ['b', null, de(b).sub(de(a))]]) { const o = O[`dedo${i}${nm}${s}`] = new THREE.Bone(); o.position.copy(q); (pai || O[`dedo${i}a${s}`]).add(o); } });
    for (const [nm, pai] of [['quadril', 'corpo'], ['joelho', 'quadril' + s], ['pe', 'joelho' + s]]) osso(nm + s, pai, l * j[nm][0], j[nm][1], j[nm][2]);
  }
  osso('saiaF', 'corpo', ...j.saia); osso('saiaT', 'corpo', ...j.saia); osso('barraF', 'saiaF', 0, j.joelho[1], .10); osso('barraT', 'saiaT', 0, j.joelho[1], -.10);
  const ESC = crianca ? CRIANCA.esc : p.sexo === 1 ? 1.03 : 1.08, malhas = [false, true].map(leve => new THREE.SkinnedMesh(montar(leve), material)), esqueleto = new THREE.Skeleton(f.ossos.map(k => O[k])), olho = new THREE.Vector3();
  g.add(...malhas); g.updateMatrixWorld(true); esqueleto.calculateInverses(); malhas[1].visible = false;
  for (const m of malhas) {
    m.bind(esqueleto, m.matrixWorld); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.6);
    // ao ser desenhada, vê a que distância está (contando o zoom da lente) e deixa pronta para o próximo quadro a de perto ou a de longe
    m.onBeforeRender = (_, __, camera) => { if (!camera.isPerspectiveCamera) return; const d = olho.setFromMatrixPosition(camera.matrixWorld).distanceTo(g.position) * Math.tan(camera.fov * Math.PI / 360) / .52, leve = d > (malhas[1].visible ? LONGE - 1 : LONGE + 1); malhas[0].visible = !leve; malhas[1].visible = leve; };
  }
  if (xerife) { aparamentar(O, abs, crianca); alto = Math.max(alto, 1.84 + (crianca ? encurta(1.4) - 1.4 : 0)); }
  O.cabeca.scale.setScalar(tamCabeca); g.scale.setScalar(ESC); g.add(sombraMole(.95, .95));
  if (saci) { O.quadrilD.scale.setScalar(.001); O.quadrilE.position.x = .045; } // uma perna só

  const pernas = ['D', 'E'].map(s => ({ quadril: O['quadril' + s], joelho: O['joelho' + s], pe: O['pe' + s] })), bracos = ['D', 'E'].map(s => ({ clav: O['clav' + s], ombro: O['ombro' + s], cotovelo: O['cotovelo' + s], mao: O['mao' + s], dedos: [0, 1, 2, 3, 4].map(i => [O[`dedo${i}a${s}`], O[`dedo${i}b${s}`]]) }));
  // leva o punho até um ponto (medido a partir do peito), com o cotovelo para o lado de polo; w: quanto disso vale.
  // palma: para onde a palma olha; ponta: para onde os dedos apontam. O antebraço e o punho dividem a torção, como no corpo
  const v1 = new THREE.Vector3(), u = new THREE.Vector3(), S0 = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QC = new THREE.Quaternion(), QA = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), EY = new THREE.Vector3(0, 1, 0);
  function levar(i, alvo, polo, w, palma, ponta) {
    const { clav, ombro, cotovelo, mao } = bracos[i], l = i ? 1 : -1, A = j.braco, B = j.ante; clav.rotation.z = mix(clav.rotation.z, l * .30 * suave(alvo[1], .05, .62), w); clav.rotation.y = mix(clav.rotation.y, -l * .22 * suave(alvo[2], .08, .34), w);
    S0.copy(ombro.position).applyQuaternion(clav.quaternion).add(clav.position); v1.set(...alvo).sub(S0); const L = lim(v1.length(), .08, A + B - .006); v1.normalize();
    Z.set(...polo); Z.addScaledVector(v1, -v1.dot(Z)).normalize(); const al = Math.acos(lim((A * A + L * L - B * B) / (2 * A * L), -1, 1)), be = Math.acos(lim((L * L - A * A - B * B) / (2 * A * B), -1, 1));
    u.copy(v1).multiplyScalar(Math.cos(al)).addScaledVector(Z, Math.sin(al)); Y.copy(u).negate(); Z.copy(v1).addScaledVector(u, -v1.dot(u)).normalize(); X.crossVectors(Y, Z);
    QA.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); ombro.quaternion.slerp(Q.copy(QC.copy(clav.quaternion).invert()).multiply(QA), w); cotovelo.rotation.x = mix(cotovelo.rotation.x, -be, w);
    if (!palma) return;
    QA.multiply(Q.setFromAxisAngle(EX, -be)).invert(); v1.set(...palma).applyQuaternion(QA); const tor = Math.atan2(l * v1.z, -l * v1.x); cotovelo.rotation.y = mix(cotovelo.rotation.y, tor * .45, w); mao.rotation.y = mix(mao.rotation.y, tor * .55, w);
    v1.set(...ponta).applyQuaternion(QA).applyQuaternion(Q.setFromAxisAngle(EY, -tor)).normalize(); mao.rotation.x = mix(mao.rotation.x, lim(Math.atan2(-v1.z, -v1.y), -.6, .6), w); mao.rotation.z = mix(mao.rotation.z, lim(Math.atan2(v1.x, -v1.y), -.9, .9), w);
  }
  // os dedos: 0 mão aberta, 1 solta (meio fechada, o mindinho mais que o indicador), 2 punho fechado
  const ABERTA = [[.05, .10], [.02, .10], [.05, .12], [.11, .16]], SOLTA = [[.34, .42], [.44, .50], [.54, .58], [.64, .66]], PUNHO = [[1.35, 1.65], [1.42, 1.68], [1.45, 1.68], [1.45, 1.62]], DEDAO = [[-.05, .05, .08], [.34, .42, .28], [.62, 1.0, .75]], aperto = [1, 1];
  const fechar = (i, q, w = 1) => { aperto[i] = mix(aperto[i], q, w); };
  function dobrarDedos() {
    bracos.forEach(({ dedos }, i) => {
      const l = i ? 1 : -1, q = aperto[i], k = q < 1 ? q : q - 1, [a, b] = q < 1 ? [ABERTA, SOLTA] : [SOLTA, PUNHO], [c, d] = q < 1 ? [DEDAO[0], DEDAO[1]] : [DEDAO[1], DEDAO[2]];
      dedos.forEach(([x, y], n) => { if (!n) { x.rotation.set(mix(c[0], d[0], k), 0, -l * mix(c[1], d[1], k)); y.rotation.z = -l * mix(c[2], d[2], k); return; } const jeito = .05 * Math.sin(t * .8 + n * 1.3 + i * 2); x.rotation.z = -l * (mix(a[n - 1][0], b[n - 1][0], k) + jeito); y.rotation.z = -l * mix(a[n - 1][1], b[n - 1][1], k); });
    });
  }

  let t = Math.random() * 20, fase = 0, mexe = 0, corre = 0, pisca = 1 + Math.random() * 3, olhaX = 0, olhaY = 0, vaga = 0, vagaAte = 0, sente = 0, danca = 0, gesto = null, tg = 0, voo = null;
  const QY = j.quadril[1], v = new THREE.Vector3(), eixo = new THREE.Vector3(), PENDE = p.sexo ? .15 : .17, base = [j.ombro[0], j.ombro[1] - j.peito[1]];
  const eu = {
    grupo: g, passo: crianca ? CRIANCA.passo : [3.8, 2.3], ossos: O, pernas, bracos, malhas, cabeca: O.cabeca, alto: (alto - j.cabeca[1]) * tamCabeca, modo: 'parado', alvo: null, atento: false, assento: .43, // modo: parado, andar, correr, sentar, chao ou dancar; assento: altura do banco
    acenar() { if (!voo) { gesto = 0; tg = 0; } }, palmas() { if (!voo) { gesto = 2; tg = 0; } }, get voando() { return !!voo; },
    voar() { if (!voo) { voo = { t: 0, z: 0 }; gesto = null; } }, // a mãozada do bonecão: voa de costas, cai, quica, senta e se levanta
    // e: no jogo, quem manda é o passeio.js: { fase, mexe, corre, sente, noChao, assento, gesto, tg }; sem ele (página de teste), vale o modo
    quadro(dt, e) {
      t += dt; const modo = eu.modo, anda_ = modo === 'andar' || modo === 'correr'; if (voo) { voo.t += dt; poseVoo(voo.t); if (voo.t >= VOO) { voo = null; mexe = 0; } return; }
      if (e) { ({ fase, mexe, corre, sente } = e); eu.noChao = e.noChao; if (sente) eu.assento = e.assento; danca = lim(danca + (e.gesto === 1 ? dt * 3 : -dt * 3), 0, 1); gesto = e.gesto === 1 ? null : e.gesto; tg = e.tg; } else {
      mexe += ((anda_ ? 1 : 0) - mexe) * Math.min(1, dt * (anda_ ? 10 : 6)); corre += ((modo === 'correr' ? 1 : 0) - corre) * Math.min(1, dt * 6);
      sente = lim(sente + (modo === 'sentar' || modo === 'chao' ? dt * 2.2 : -dt * 2.2), 0, 1); danca = lim(danca + (modo === 'dancar' ? dt * 3 : -dt * 3), 0, 1); if (sente > 0 && (modo === 'chao' || modo === 'sentar')) eu.noChao = modo === 'chao'; if (anda_) fase += dt * (modo === 'correr' ? 12.5 : 8.6); }
      const anda = 1 - corre, quieto = (1 - mexe) * (1 - danca) * (1 - sente);
      const amplo = (.7 + .3 * corre) * mexe, b = Math.sin(fase) * amplo, { corpo, peito, cabeca, olhos, sobr } = O, resp = Math.sin(t * 1.9), peso = Math.sin(t * .55) * quieto;
      pernas.forEach(({ quadril, joelho, pe }, i) => {
        const q = fase + (i ? Math.PI : 0), l = i ? 1 : -1; quadril.rotation.set((Math.sin(q) * (.57 * anda + .66 * corre) - .22 * corre) * mexe, 0, 0);
        const an = (Math.max(0, -Math.cos(q + .2)) ** 1.5 * 1.1 + .08) * .7, co = Math.max(0, -Math.cos(q + .5)) ** 1.2 * 1.9 + Math.max(0, Math.cos(q)) * .3 + .1, solto = Math.max(0, -peso * l); // a perna sem peso relaxa o joelho
        joelho.rotation.x = (an * anda + co * corre) * mexe + solto * .16; quadril.rotation.x -= solto * .08;
        if (saci) { quadril.rotation.x = -.25 * mexe - Math.cos(fase) * .3 * amplo; joelho.rotation.x = .35 * mexe + Math.cos(fase) * .45 * amplo; }
        // o pé: chega de calcanhar, fica rente ao chão e sai pela ponta
        const plano = -(quadril.rotation.x + joelho.rotation.x), pisa = Math.max(0, Math.cos(q)); pe.rotation.x = plano * (.35 + .65 * pisa * mexe + .65 * (1 - mexe)) * mix(1, .9, mexe) + Math.max(0, Math.sin(q)) * .25 * mexe; quadril.rotation.z = -peso * .035;
      });
      corpo.rotation.set((.03 * anda + .17 * corre) * mexe, b * .10, 0); peito.rotation.set(resp * .012 + (.02 * anda + .06 * corre) * mexe, -b * (.24 + .08 * corre), -peso * .03);
      corpo.position.set(peso * .022 - Math.cos(fase) * (.016 * anda + .006 * corre) * mexe, ((Math.abs(Math.cos(fase)) * .042 - .026) * anda + (Math.abs(Math.sin(fase)) * .085 - .035) * corre) * mexe - Math.abs(peso) * .004, 0);
      if (saci) corpo.position.y = Math.max(0, Math.sin(fase)) * (.18 + .1 * corre) * mexe;
      peito.position.y = j.peito[1] + resp * .0028;
      bracos.forEach(({ clav, ombro, cotovelo, mao }, i) => {
        const l = i ? 1 : -1, a = l * b * (.6 + .2 * corre); ombro.rotation.set(a + resp * .012 + .03, 0, l * (PENDE + resp * .010 + .04 * corre * mexe));
        cotovelo.rotation.set(-.24 - ((.10 + Math.max(0, -a) * .5) * anda + (1.2 + Math.max(0, -a) * .3) * corre) * mexe, 0, 0); mao.rotation.set(-a * .12, -l * .30, -l * .08); clav.rotation.set(0, l * a * .10, l * resp * .012); fechar(i, 1 + .85 * corre * mexe);
      });
      // cabeça: olha para o alvo; sem alvo, de vez em quando olha para um lado
      let ax = 0, ay = 0;
      if (eu.alvo) { g.updateWorldMatrix(true, false); v.copy(eu.alvo); g.worldToLocal(v); ax = Math.atan2(v.x, v.z); ay = Math.atan2(j.olhos[1] + corpo.position.y - v.y, Math.hypot(v.x, v.z)); if (Math.abs(ax) > 1.9) ax = ay = 0; }
      else { if (t > vagaAte) { vaga = Math.random() < .5 ? 0 : (Math.random() - .5) * 1.3; vagaAte = t + 1.5 + Math.random() * 3; } ax = eu.atento ? 0 : vaga * (1 - mexe) * (1 - danca); }
      const k = 1 - Math.exp(-dt * 6); olhaX += (lim(ax, -.95, .95) - olhaX) * k; olhaY += (lim(ay, -.4, .4) - olhaY) * k; let tomba = peso * .02 + olhaX * .05, ergue = piscar(dt);

      if (sente > 0) { // sentado: quadril na altura do assento, coxas para a frente e mãos nelas; no chão, joelhos para cima e mãos neles
        const e = suave(sente, 0, 1), chao = eu.noChao, alto = chao ? .105 : eu.assento / ESC + .088, estica = chao && curta, coxa = estica ? -1.50 : chao ? -2.15 : -Math.PI / 2 + lim((alto - .435) * 1.2, -.3, crianca ? .04 : .25), canela = estica ? .02 : chao ? 1.26 : -coxa;
        corpo.position.y = mix(corpo.position.y, alto - QY, e); corpo.position.z = mix(0, chao ? -.1 : crianca ? BEIRA / ESC : 0, e); peito.rotation.x += (chao ? .16 : .03) * e; corpo.rotation.x += Math.sin(sente * Math.PI) * .30; // inclina para sentar e para levantar
        pernas.forEach(({ quadril, joelho, pe }, i) => { const l = i ? 1 : -1; quadril.rotation.x = mix(quadril.rotation.x, coxa, e); quadril.rotation.z = l * (p.sexo ? (chao && !estica ? .02 : -.03) : .07) * e; joelho.rotation.x = mix(joelho.rotation.x, canela, e); pe.rotation.x = estica ? mix(pe.rotation.x, .25, e) : -(quadril.rotation.x + joelho.rotation.x) * mix(1, .9, e); });
        const by = QY - j.peito[1], perna = j.quadril[1] - j.joelho[1], jy = by - Math.cos(coxa) * perna, jz = -Math.sin(coxa) * perna + .0; // o joelho, visto do peito
        bracos.forEach((_, i) => {
          const l = i ? 1 : -1; if (chao && !estica) levar(i, [l * .125, jy + .115, jz - .085], [l, -.5, -.4], e, [-l * .25, -1, -.2], [-l * .15, -.35, 1]); else levar(i, [l * (p.sexo ? .100 : .135), jy + (crianca ? .15 : .118), jz - .175], [l, -.2, -.8], e, [-l * .12, -1, 0], [-l * .12, -.10, 1]);
          fechar(i, .62, e);
        });
      }
      if (danca > 0) { // no compasso: joelhos marcam, o quadril vai de um lado para o outro e os braços se revezam no alto
        const w = danca, c = t * 11.5, s = Math.sin(c / 2), q = Math.abs(Math.sin(c / 2 + Math.PI / 2)), giro = Math.sin(c / 8) * .5;
        corpo.rotation.y = giro * w; corpo.rotation.z = s * -.05 * w; peito.rotation.z = s * .13 * w; peito.rotation.y = -s * .16 * w; tomba += -s * .10 * w; corpo.position.x = s * .045 * w;
        const baixa = (.018 + .030 * q) * w; corpo.position.y = -baixa;
        pernas.forEach(({ quadril, joelho, pe }, i) => { const l = i ? 1 : -1, sobe = Math.max(0, -s * l) ** 2 * (saci ? 0 : 1), dobra = Math.acos(lim(1 - baixa / .73, -1, 1)); quadril.rotation.x = -dobra - sobe * .42 * w; joelho.rotation.x = dobra * 2 + sobe * .85 * w; quadril.rotation.z = (l * .06 - s * .02) * w; pe.rotation.x = -(quadril.rotation.x + joelho.rotation.x) + sobe * .3 * w; });
        bracos.forEach((_, i) => { const l = i ? 1 : -1, up = suave(Math.sin(c / 4 + (i ? 0 : Math.PI)), -.6, .6), pulso = Math.sin(c + i) * .02; levar(i, [l * mix(.27, .37, up), mix(-.02, .37, up) + pulso, mix(.20, .16, up)], [l, -.5, -.25], w, up > .5 ? [-l * .5, 0, 1] : [-l, -.3, .2], up > .5 ? [l * .1, 1, .1] : [l * .2, -.5, 1]); fechar(i, 1, w); });
      }
      if (gesto !== null) {
        if (!e) tg += dt; const dura = DURA[gesto]; if (tg >= dura) gesto = null;
        else {
          const w = suave(tg, 0, .4) * (1 - suave(tg, dura - .45, dura));
          if (gesto === 0) { // tchau: cotovelo baixo, o antebraço faz o arco e a mão chega um pouco depois, com os dedos soltos
            const c = tg * 7.6, forca = suave(tg, .3, .7) * (1 - suave(tg, dura - .8, dura - .3)), vai = Math.sin(c) * forca, atraso = Math.sin(c - .85) * forca;
            levar(1, [base[0] + .175 + vai * .050, .425 - Math.abs(vai) * .012, .185], [.10, -1, -.30], w, [-.12 + atraso * .12, .04, 1], [.10 + atraso * .30, 1, .06]); fechar(1, .22 + .10 * Math.sin(c - 1.4) * forca, w);
            ergue += .007 * w; tomba += (.07 + .012 * vai) * w; peito.rotation.z += (-.035 + .010 * vai) * w; peito.rotation.y -= .06 * w;
          } else { // palmas: as mãos na frente do peito, uma contra a outra
            const abre = Math.max(0, Math.abs(Math.sin(tg * 8.2)) - .3) / .7, junto = p.sexo ? .021 : .028; // ficam encostadas um instante a cada batida; junto: do punho ao meio, com as palmas coladas
            bracos.forEach((_, i) => { const l = i ? 1 : -1; levar(i, [l * (junto + .085 * abre), .105 - l * .006 - .012 * abre, .262], [l * .45, -1, -.3], w, [-l, 0, .06 * abre], [-l * (.16 - .10 * abre), .75 + l * .10, .75 - l * .10]); fechar(i, .18 + .12 * abre, w); }); ergue += .005 * w; peito.rotation.x += .03 * w;
          }
        }
      }
      cabeca.rotation.set(olhaY - peito.rotation.x - corpo.rotation.x * .8, olhaX - peito.rotation.y - corpo.rotation.y, tomba - corpo.rotation.z * .6 - peito.rotation.z * .6); dobrarDedos();
      sobr.position.y = j.sobr[1] - j.cabeca[1] + ergue; ajeitarSaia();
    },
    remover() { g.removeFromParent(); malhas.forEach(m => m.geometry.dispose()); esqueleto.dispose(); },
    poseVoo,
  };
  function piscar(dt, aberto) { pisca -= dt; if (pisca < -.16) pisca = 1.6 + Math.random() * 3.4; const fecha = aberto !== undefined ? 1 - aberto : pisca < 0 ? Math.sin(-pisca / .16 * Math.PI) : 0; O.olhos.scale.y = 1 - .92 * fecha; return -.004 * fecha; }
  // a frente da saia vai com a coxa mais à frente, e as costas com a mais atrás
  function ajeitarSaia() {
    const a = pernas[saci ? 1 : 0], b = pernas[1], qa = a.quadril.rotation.x, qb = b.quadril.rotation.x, tras = Math.max(qa, qb), e = suave(-tras, .7, 1.4), { saiaF, saiaT, barraF, barraT } = O; // e: sentada, o pano assenta nas coxas e cai do joelho
    saiaF.rotation.x = mix(Math.min(qa, qb) * .95, tras * 1.0, e); saiaT.rotation.x = tras < 0 ? tras * mix(.72, .97, e) : tras * .95; saiaF.scale.set(mix(1, .80, e), 1, mix(1, .52, e)); saiaT.scale.set(mix(1, .80, e), 1, mix(1, .50, e));
    barraF.rotation.x = Math.min(a.joelho.rotation.x, b.joelho.rotation.x) * e; barraT.rotation.x = mix(0, a.joelho.rotation.x * .95, e);
  }
  const clavs = i => bracos[i].clav.rotation.set(0, 0, 0);
  function poseVoo(s0) { // s0: segundos desde a mãozada
    const cai = NO_AR + QUIQUE, ergue = cai + ESTIRADO, { corpo, peito, cabeca, sobr } = O, CHAO = .13;
    const k = s0 < NO_AR ? s0 / NO_AR * .88 : .88 + .12 * (1 - (1 - Math.min(1, (s0 - NO_AR) / QUIQUE)) ** 2), uu = Math.min(1, s0 / NO_AR), q = lim((s0 - NO_AR) / QUIQUE, 0, 1), s = lim((s0 - ergue) / LEVANTA, 0, 1), senta = suave(s, 0, .4), junta = suave(s, .35, .6), pe_ = suave(s, .55, 1);
    let inclina = s0 < NO_AR ? -Math.PI * 2.5 * (1 - (1 - uu) ** 1.3) : -Math.PI / 2, qy = s0 < NO_AR ? mix(QY, CHAO, uu) + 4 * 2.4 * uu * (1 - uu) : CHAO + 4 * .22 * q * (1 - q);
    if (s) { inclina = mix(-Math.PI / 2, -.1, senta) + junta * (1 - pe_) * .6 + .1 * pe_; qy = mix(CHAO, QY, pe_); }
    corpo.rotation.set(inclina, 0, s0 < NO_AR ? Math.sin(uu * Math.PI) * .35 : 0); corpo.position.set(0, qy, 0).sub(eixo.set(0, QY, 0).applyEuler(corpo.rotation)); peito.rotation.set(senta * (1 - pe_) * .15, 0, 0); peito.position.y = j.peito[1]; eu.recuo = k;
    const mole = s0 < NO_AR ? Math.min(1, uu * 6) : (1 - q) * .5;
    // levantando, os pés ficam no chão: esticados à frente, puxados para perto e por fim embaixo do corpo
    const P1 = j.quadril[1] - j.joelho[1], P2 = j.joelho[1] - j.pe[1], dz = mix(mix(.70, .26, junta), 0, pe_), dy = qy - j.pe[1], D = lim(Math.hypot(dy, dz), .1, P1 + P2 - .002);
    const frente = -(Math.atan2(dz, dy) + Math.acos(lim((P1 * P1 + D * D - P2 * P2) / (2 * P1 * D), -1, 1))) - inclina, dobra = Math.PI - Math.acos(lim((P1 * P1 + P2 * P2 - D * D) / (2 * P1 * P2), -1, 1));
    pernas.forEach(({ quadril, joelho, pe }, i) => {
      const l = i ? 1 : -1, b = Math.sin(s0 * 13 + i * 2.4) * mole, w = suave(s, 0, .3); quadril.rotation.set(mix(-.35 * mole + b * .7, frente, w), 0, l * .2 * (1 - junta) * (p.sexo ? .5 : 1)); joelho.rotation.x = mix(.75 * mole + b * .4, dobra, w);
      pe.rotation.x = mix(.5 * (1 - mole) + b * .3, -(inclina + quadril.rotation.x + joelho.rotation.x), suave(s, .2, .5));
    });
    bracos.forEach(({ ombro, cotovelo, mao }, i) => { const l = i ? 1 : -1, b = Math.sin(s0 * 15 + i * 1.9) * mole; ombro.rotation.set(s ? mix(senta * .5, 0, pe_) : -.4 * mole + b, 0, l * mix(mix(1.25, .35, senta), PENDE, pe_) + b * .5); cotovelo.rotation.set(mix(-.25 - .4 * mole, -.24, pe_), 0, 0); mao.rotation.set(0, -l * .30 * pe_, 0); clavs(i); fechar(i, mix(.2, 1, pe_)); }); dobrarDedos();
    const tonto = s0 > cai && s < 1 ? 1 : 0; cabeca.rotation.set(s ? .1 * (1 - pe_) : -.1, 0, tonto * Math.sin(s0 * 5) * .16 * senta * (1 - pe_)); sobr.position.y = j.sobr[1] - j.cabeca[1] + (s0 < NO_AR ? .014 : 0);
    piscar(0, s0 < NO_AR ? 1 : s < .25 ? .08 : 1); ajeitarSaia();
  }
  eu.quadro(0); return eu;
}
