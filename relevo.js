// O relevo das fachadas dos casarões: a parede é aberta em cada vão, o vidro e as folhas ficam para dentro, e as molduras, os peitoris, a cimalha e os
// cantos saltam para fora. Tudo com a mesma pintura (casario.js), numa malha só por fachada: não aumenta o número de desenhos por quadro.
// A sombra da parede dentro de cada vão não vem do mapa de sombras, grosso demais para 20 cm: é uma conta com a direção do sol, e anda com ele.
import * as THREE from 'three';
import { iluminar } from './noite.js';
import { melhoria, aoMudar } from './melhorias.js';

export const FUNDO = .24; // o maciço da casa recua isto, em metros, para caberem os vãos
const PARTES = 10; // de cada arco

// Anotações de quem pinta, nas medidas da pintura (x para a direita, y para baixo, em metros).
// vao: y é o alto do trecho reto (em cima dele vem o arco, se curvo). salto: um contorno convexo que sai d metros da parede
export const anotar = () => ({ vaos: [], saltos: [], vao(x, y, w, base, curvo, recuo) { this.vaos.push({ x, y, w, base, curvo, recuo }); }, salto(pontos, d) { this.saltos.push([pontos, d]); }, barra(x, y, w, h, d) { this.salto([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], d); } });

// o contorno de um vão, da base esquerda à base direita; mais: folga para fora
const contorno = ({ x, y, w, base, curvo }, mais = 0) => {
  const r = w / 2, p = [[x - mais, base]];
  if (curvo) for (let i = 0; i <= PARTES; i++) { const a = Math.PI * i / PARTES; p.push([x + r - Math.cos(a) * (r + mais), y - Math.sin(a) * (r + mais)]); } else p.push([x - mais, y], [x + w + mais, y]);
  p.push([x + w + mais, base]); return p;
};

// as ferramentas: guardam os triângulos. Com L e H, a cor vem da pintura (uv); sem eles, da cor escolhida em tinta() (y continua para baixo: a altura é -y)
function oficina(L = 0, H = 0) {
  const pos = [], nor = [], uv = [], cor = [], fundo = [], tom = new THREE.Color(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  // um triângulo: cantos [x, y, z] da pintura (z para fora), a normal, de onde vem a cor de cada canto e o que há em volta (sombra)
  const tri = (cantos, n, cores = cantos, f = null) => {
    const q = cantos.map(([x, y, z]) => [x - L / 2, H - y, z]); a.set(...q[1]).sub(v.set(...q[0])); b.set(...q[2]).sub(v);
    for (const i of a.cross(b).dot(v.set(...n)) < 0 ? [0, 2, 1] : [0, 1, 2]) { pos.push(...q[i]); nor.push(...n); if (L) uv.push(cores[i][0] / L, 1 - cores[i][1] / H); else cor.push(tom.r, tom.g, tom.b); fundo.push(...(f ? f(cantos[i]) : [0, 0, 1e3, 0])); }
  };
  const quadra = (p, n, cores = p) => { tri([p[0], p[1], p[2]], n, [cores[0], cores[1], cores[2]]); tri([p[0], p[2], p[3]], n, [cores[0], cores[2], cores[3]]); };
  // a face de lado entre p e q, de z0 a z1, virada para longe de (cx, cy) ou para perto dele; a cor sai de um pouco para o lado de (mx, my)
  const lateral = (p, q, z0, z1, [cx, cy], sinal, puxa) => {
    let nx = -(q[1] - p[1]), ny = -(q[0] - p[0]); const l = Math.hypot(nx, ny); if (l < 1e-4) return; nx /= l; ny /= l; // em metros para cima
    if ((nx * ((p[0] + q[0]) / 2 - cx) - ny * ((p[1] + q[1]) / 2 - cy)) * sinal < 0) { nx = -nx; ny = -ny; }
    const cor = ([x, y]) => [x + nx * puxa, y - ny * puxa]; quadra([[...p, z0], [...q, z0], [...q, z1], [...p, z1]], [nx, ny, 0], [cor(p), cor(q), cor(q), cor(p)]);
  };
  const chapa = (pontos, furos, z, f) => {
    const V2 = l => l.map(([x, y]) => new THREE.Vector2(x, -y)), todos = [pontos, ...furos].map(V2);
    if (THREE.ShapeUtils.isClockWise(todos[0])) todos[0].reverse(); for (const h of todos.slice(1)) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
    const l = todos.flat(); for (const t of THREE.ShapeUtils.triangulateShape(todos[0], todos.slice(1))) tri(t.map(i => [l[i].x, -l[i].y, z]), [0, 0, 1], undefined, f);
  };
  // a moldura saltada em volta de um vão
  const moldura = (o, larg, d) => {
    const p = contorno(o), e = contorno(o, larg), meio = [o.x + o.w / 2, (o.y + o.base) / 2];
    for (let i = 0; i < p.length - 1; i++) {
      if (!o.curvo && i === 1) continue; // em cima do vão reto a verga já salta
      quadra([[...e[i], d], [...e[i + 1], d], [...p[i + 1], d], [...p[i], d]], [0, 0, 1]);
      lateral(e[i], e[i + 1], 0, d, meio, 1, -.03); lateral(p[i], p[i + 1], 0, d, meio, -1, -.03);
    }
  };
  // a parede em volta da espessura de um vão, e a sombra que ela faz num ponto a z metros para dentro
  const beiras = (o, ate, soleira = true) => { const p = contorno(o), cx = o.x + o.w / 2; p.forEach((q, i) => { if (soleira || i < p.length - 1) lateral(q, p[(i + 1) % p.length], -ate, 0, i > p.length - 2 ? [cx, o.y] : [cx, (o.y + o.base) / 2], -1, -.03); }); };
  const noVao = (o, z) => ([x, y]) => [x - o.x - o.w / 2, o.y - y, o.curvo ? -o.w / 2 : o.w / 2, z];
  // um contorno convexo saltado de z0 até z1
  const bloco = (p, z0, z1, f) => {
    const c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
    for (let i = 1; i < p.length - 1; i++) tri([[...p[0], z1], [...p[i], z1], [...p[i + 1], z1]], [0, 0, 1], undefined, f);
    p.forEach((q, i) => lateral(q, p[(i + 1) % p.length], z0, z1, c, 1, -.02));
  };
  // comRelevo: quantos pontos são da versão com relevo; os outros são da lisa, para quem desligar (melhorias.js)
  const pronta = comRelevo => {
    const g = new THREE.BufferGeometry(), total = pos.length / 3; for (const [nome, l, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', cor, 3], ['fundo', fundo, 4]]) if (l.length) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, n));
    g.userData.comRelevo = comRelevo; aoMudar(() => (melhoria.relevo.value ? g.setDrawRange(0, comRelevo) : g.setDrawRange(comRelevo, total - comRelevo))); return g;
  };
  return { lateral, chapa, moldura, beiras, noVao, bloco, pronta, tinta: c => tom.set(c), pontos: () => pos.length / 3 };
}

function geometria(L, H, { vaos, saltos }) {
  const { lateral, chapa, moldura, beiras, noVao, bloco, pronta, pontos } = oficina(L, H);
  const parede = [[0, 0], [L, 0], [L, H], [0, H]], quinas = () => { for (const x of [0, L]) lateral([x, 0], [x, H], -FUNDO - .03, 0, [L / 2, H / 2], 1, -.03); };
  chapa(parede, vaos.map(o => contorno(o)), 0, ([, y]) => [0, .32 - y, 1e3, .15]); // a cimalha faz sombra na parede
  quinas();
  for (const o of vaos) { chapa(contorno(o), [], -o.recuo, noVao(o, o.recuo)); beiras(o, o.recuo); moldura(o, .16, .05); }
  for (const [p, d] of saltos) bloco(p, 0, d);
  const comRelevo = pontos(); chapa(parede, [], 0); quinas();
  return pronta(comRelevo);
}

// fundo: a que distância este ponto está do meio e do alto do vão, a meia largura (negativa: vão em arco) e quanto ele recua
const comSombra = sh => {
  iluminar(sh);
  sh.vertexShader = 'attribute vec4 fundo;\nvarying vec4 vFundo;\nvarying vec2 vDesvio;\n' + sh.vertexShader.replace('#include <shadowmap_vertex>', `
    vec3 paraFora = normalize(modelMatrix[2].xyz); float bate = dot(rumoSol, paraFora);
    vFundo = fundo; vDesvio = bate > .02 ? vec2(dot(rumoSol, normalize(modelMatrix[0].xyz)) / length(modelMatrix[0].xyz), rumoSol.y / length(modelMatrix[1].xyz)) / bate * fundo.w * length(modelMatrix[2].xyz) : vec2(0.);
    #ifdef USE_SHADOWMAP
      worldPosition.xyz -= modelMatrix[2].xyz * position.z; // a sombra das árvores, das sacadas e das casas vale no plano da parede; a do próprio vão é a conta abaixo
    #endif
    #include <shadowmap_vertex>`);
  sh.fragmentShader = 'varying vec4 vFundo;\nvarying vec2 vDesvio;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if (vFundo.w > .001) {
      vec2 q = vFundo.xy + vDesvio; float meia = abs(vFundo.z), sai = q.y;
      if (vFundo.z < 0.) sai = q.y > 0. ? length(q) - meia : -1.;
      reflectedLight.directDiffuse *= (1. - smoothstep(-.012, .012, sai)) * (1. - smoothstep(-.012, .012, abs(q.x) - meia));
      if (meia < 100.) reflectedLight.indirectDiffuse *= .84; // lá dentro chega menos céu
    }`);
};
// a fachada pronta, com o pé em y = 0 e a parede em z = 0
export function fachadaEmRelevo(material, L, H, notas) {
  material.onBeforeCompile = comSombra; const malha = new THREE.Mesh(geometria(L, H, notas), material); malha.userData.soRecebe = true; return malha;
}

// Junta as fachadas de cada fileira (mesmo plano, mesma direção) num desenho só, com as pinturas lado a lado numa folha: a rua inteira de casas custa o que custava uma.
// Troca as malhas do grupo pelas juntadas. A altura de cada casa (scale.y) entra nas medidas; por isso serve às ruas, onde ela é quase 1
export function juntarFachadas(grupo, larguraMax = 2048) {
  grupo.updateMatrixWorld(true); const planos = new Map(), eixo = [0, 1, 2].map(() => new THREE.Vector3()), v = new THREE.Vector3(), MARGEM = 4;
  grupo.traverse(o => { if (!o.geometry?.userData.comRelevo) return; o.matrixWorld.extractBasis(...eixo); const n = eixo[2].normalize(), d = v.setFromMatrixPosition(o.matrixWorld).dot(n), k = [n.x, n.z, d].map(q => q.toFixed(1)).join(' '); if (!planos.has(k)) planos.set(k, []); planos.get(k).push(o); });
  for (const lista of planos.values()) {
    if (lista.length < 2) continue;
    let x = 0, y = 0, linha = 0, larga = 0; const lugar = lista.map(o => { const c = o.material.map.image, w = c.width + MARGEM * 2, h = c.height + MARGEM * 2; if (x && x + w > larguraMax) { x = 0; y += linha; linha = 0; } const l = { c, x: x + MARGEM, y: y + MARGEM }; x += w; linha = Math.max(linha, h); larga = Math.max(larga, x); return l; });
    const folha = document.createElement('canvas'), alta = y + linha; folha.width = larga; folha.height = alta; const g = folha.getContext('2d');
    for (const { c, x, y } of lugar) { g.drawImage(c, x - MARGEM, y - MARGEM, c.width + MARGEM * 2, c.height + MARGEM * 2); g.clearRect(x, y, c.width, c.height); g.drawImage(c, x, y); } // a beirada repetida em volta: de longe uma pintura não vaza na outra
    const mapa = new THREE.CanvasTexture(folha); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 8;
    const material = new THREE.MeshLambertMaterial({ map: mapa }); material.defines = { ...lista[0].material.defines }; material.onBeforeCompile = comSombra;
    const base = new THREE.Object3D(); lista[0].matrixWorld.decompose(base.position, base.quaternion, base.scale); base.scale.set(1, 1, 1); base.updateMatrixWorld(true); const volta = base.matrixWorld.clone().invert(), m = new THREE.Matrix4();
    const pos = [], nor = [], uv = [], fundo = [], por = (o, l, de, ate) => {
      const q = o.geometry.attributes, alto = v.setFromMatrixColumn(o.matrixWorld, 1).length(); m.multiplyMatrices(volta, o.matrixWorld);
      for (let i = de; i < ate; i++) {
        v.fromBufferAttribute(q.position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); nor.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i));
        uv.push((l.x + Math.min(1, Math.max(0, q.uv.getX(i))) * l.c.width) / larga, 1 - (l.y + (1 - Math.min(1, Math.max(0, q.uv.getY(i)))) * l.c.height) / alta); fundo.push(q.fundo.getX(i), q.fundo.getY(i) * alto, q.fundo.getZ(i), q.fundo.getW(i));
      }
    };
    lista.forEach((o, i) => por(o, lugar[i], 0, o.geometry.userData.comRelevo)); const comRelevo = pos.length / 3; lista.forEach((o, i) => por(o, lugar[i], o.geometry.userData.comRelevo, o.geometry.attributes.position.count)); const total = pos.length / 3;
    const geo = new THREE.BufferGeometry(); for (const [nome, l, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['fundo', fundo, 4]]) geo.setAttribute(nome, new THREE.Float32BufferAttribute(l, n));
    let longe = false; const escolher = () => (melhoria.relevo.value && !longe ? geo.setDrawRange(0, comRelevo) : geo.setDrawRange(comRelevo, total - comRelevo)); aoMudar(escolher); // de longe basta a lisa
    for (const o of lista) o.removeFromParent(); const malha = new THREE.Mesh(geo, material); malha.position.copy(base.position); malha.quaternion.copy(base.quaternion); malha.userData.soRecebe = true; malha.userData.afastar = sim => { if (sim !== longe) { longe = sim; escolher(); } }; grupo.add(malha);
  }
  return grupo;
}

// Paredes de uma cor só, para prédios sem pintura (a Matriz, modelos.js). Tudo num plano: x para a direita de quem olha de fora, y para cima, z = 0 na parede.
// paredes: { x0, x1, y0, y1, cor, cimalha: [altura, quanto sai], quinas }; vaos, em arco: { x, y (base), w, h, cor, larg e sai (moldura), corMoldura, recuo,
// barras: [[x, y, w, h]] medidas do meio da base, corBarras, peitoril }. Sem cor, o vão atravessa a parede (a porta)
const lisa = new THREE.MeshLambertMaterial({ vertexColors: true });
export function paredesEmRelevo({ paredes, vaos }) {
  const f = oficina(), { lateral, chapa, moldura, beiras, noVao, bloco, tinta } = f; lisa.onBeforeCompile = comSombra;
  const furos = vaos.map(v => ({ ...v, x: v.x - v.w / 2, base: -v.y, y: -(v.y + v.h - v.w / 2), curvo: true, recuo: v.recuo || .24, topo: v.y + v.h, pe: v.y, cx: v.x }));
  const fazer = fundo => {
    for (const { x0, x1, y0, y1, cor, cimalha, quinas } of paredes) {
      const aqui = furos.filter(o => o.cx > x0 && o.cx < x1 && o.pe >= y0 && o.topo < y1 && (fundo || !o.cor));
      tinta(cor); chapa([[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]], aqui.map(o => contorno(o)), 0, cimalha && fundo ? ([, y]) => [0, -y - cimalha[0], 1e3, cimalha[1]] : null);
      if (quinas) for (const x of [x0, x1]) lateral([x, -y0], [x, -y1], -.3, 0, [(x0 + x1) / 2, -(y0 + y1) / 2], 1, 0);
      for (const o of aqui) if (fundo || !o.cor) { tinta(cor); beiras(o, o.cor ? o.recuo : .3, !!o.cor); }
    }
    for (const o of furos) {
      if (!o.cor) continue;
      const z = fundo ? -o.recuo : .012; tinta(o.cor); chapa(contorno(o), [], z, fundo ? noVao(o, o.recuo) : null);
      if (o.larg) { tinta(o.corMoldura); moldura(o, o.larg, o.sai); }
      if (o.peitoril) { const a = o.x - o.larg - .05, b = o.x + o.w + o.larg + .05; tinta(o.corMoldura); bloco([[a, o.base - .02], [b, o.base - .02], [b, o.base + .12], [a, o.base + .12]], 0, o.sai + .05); }
      if (o.barras) { tinta(o.corBarras); for (const [x, y, w, h] of o.barras) { const a = o.cx + x - w / 2, b = -(o.pe + y); bloco([[a, b], [a + w, b], [a + w, b - h], [a, b - h]], z, z + .05, fundo ? noVao(o, o.recuo - .05) : null); } }
    }
  };
  fazer(true); const comRelevo = f.pontos(); fazer(false);
  const malha = new THREE.Mesh(f.pronta(comRelevo), lisa); malha.userData.soRecebe = true; return malha;
}
