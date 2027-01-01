// As brincadeiras da praça em 2D (mapa.js): o João Paulino e a Maria Angu, a pipoqueira e os pombos, a caça ao Saci e o caderninho.
// As regras são as do 3D (bonecoes.js, gigante.js, pipoca.js, saci.js): aqui só se desenha de outro jeito. Os bonecões seguem a hora do servidor,
// então quem está no 2D e quem está no 3D vê os dois no mesmo lugar. Os desenhos vêm de img/mapa-gente.png (filme/mapa_gente.py).
import { bonecoes } from './bonecoes.js';
import { gigante, GIRO } from './gigante.js';
import { completou } from './argolas.js';
import { pipoca } from './pipoca.js';
import { caca } from './saci.js';
import { GESTO } from './gestos.js';
import { souXerife } from './xerife.js';
import { brinquedos2d } from './mapa-brinquedos.js';

const FAIXA = { maria: 0, joao: 3, carrinho: 6, saci: 7 }, LADO = 56; // cada desenho ocupa um quadrado de LADO pontos, com o pé no meio da base; frente, lado (para a esquerda) e costas
export const CARRINHO = [21.975, 25.152]; // o mesmo lugar do 3D (data/mapa.json, vida.carrinho); a copa da árvore da frente fica transparente ali (vulto)
export const clareira = p => Math.hypot(p[0] - CARRINHO[0], p[1] - CARRINHO[1]) < 6; // em volta da pipoqueira, a pessoa, os pombos e a pipoca também se veem através da copa
const VOO_MAX = 9, PEGAR = 3; // metros do voo de quem leva a mãozada; vezes que se pega o Saci numa caçada só para virar bonecão
const ler = (c, senao) => { try { return JSON.parse(localStorage.getItem(c)) ?? senao; } catch { return senao; } };
const gravar = (c, v) => { try { localStorage.setItem(c, JSON.stringify(v)); } catch { /* vale só nesta visita */ } };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function festa({ m, folha: desenhos, andar, altura, no, eu, gente, rede, casca, area, som, ar, emPe, sombra, noite, naCapa, irPara, saltar, avisar, versao, longe, distanciaDe, naTela, direcao }) {
  const vagas = { aviao: [-25, 1.5], carro: [-16.3, -16.66] }; // o carrinho espera um pouco mais para o meio da rua do que no 3D, onde o telhado não o tapa
  let toys = null; // o aviãozinho e o carrinho, que chegam depois da praça
  const montado = () => !!toys?.dentro;
  const [cx, cz, raio] = m.coreto, { lado: [lu, lv], cima: [cu, cv] } = m.vista, vida = { ...m.vida, carrinho: CARRINHO }, chao = (x, z) => altura([x, z]) ?? 0;
  const corte = (n, vira = false) => { const c = document.createElement('canvas'); c.width = c.height = LADO; const q = c.getContext('2d'); if (vira) { q.translate(LADO, 0); q.scale(-1, 1); } q.drawImage(desenhos, n * LADO, 0, LADO, LADO, 0, 0, LADO, LADO); return c; };
  const figuras = Array.from({ length: 8 }, (_, n) => corte(n));
  const xyz = b => ({ x: b.p[0], y: b.h, z: b.p[1] }), LONGE = { x: 1e4, y: 0, z: 1e4 };

  // ---------- os bonecões ----------
  // onde cai quem levou a mãozada: o mais longe que der, num lugar de onde se volta andando (a mesma ideia de passeio.js)
  function queda([x, z], vx, vz) {
    const h0 = chao(x, z), rumo = Math.atan2(vz, vx);
    for (const d of [8, 7, 6, 5, 4, 3]) for (const a of [0, .3, -.3, .6, -.6, .9, -.9]) {
      const c = Math.cos(rumo + a), s = Math.sin(rumo + a), p = [x + c * d, z + s * d]; if (!andar.livre(p) || Math.abs(chao(...p) - h0) >= .6) continue;
      let limpo = true; for (let k = .5; k < d && limpo; k += .5) limpo = dist([x + c * k, z + s * k], [cx, cz]) > raio; if (limpo && andar.rota(p, [x, z]).length) return p;
    }
    return null;
  }
  const grade = m.gigantes.grade, bois = bonecoes({ add() {} }, { x: m.gigantes.centro[0], z: m.gigantes.centro[1] }, {
    chao, naPraca: () => true, grade, gente: () => [naCapa() || montado() ? LONGE : xyz(eu), ...[...gente.values()].map(xyz)],
    tapa(vx, vz) {
      if (souXerife() /* ninguém o derruba */ || eu.sentado || eu.voo || eu.gigante || naCapa() || montado()) return; const ate = queda(eu.p, vx, vz); if (!ate || dist(eu.p, ate) > VOO_MAX) return;
      const de = eu.p.slice(); eu.voo = { de, ate, t: 0 }; eu.rota = []; eu.banco = null; rede.voar(de, ate); som.tapa(); treme = .35; fez('tapa');
    },
  });
  let treme = 0;
  const dentro = qual => { let q = eu.gigante === qual ? [rede.id, eu] : null; for (const g of gente) if (g[1].gigante === qual && (!q || g[0] < q[0])) q = g; return q; }; // a mesma conta do 3D: vale o id menor
  const euNo3D = { get gigante() { return eu.gigante; }, set gigante(q) { eu.gigante = q; eu.rota = []; rede.avisar(); if (q) fez('bonecao'); }, donoDe(q) { const d = dentro(q); return d && d[1] !== eu ? d[0] : null; }, get posicao() { return xyz(eu); } };
  const livre = () => !eu.sentado && !eu.banco && !eu.voo && !naCapa() && !montado(), recorde = () => +ler('praca-saci-recorde', 0) || 0;
  const ser = gigante(area, casca, {
    eu: () => euNo3D, bonecoes: () => bois, livre, entrou() { eu.gesto = null; som.entrar(); }, saiu() {}, girar: () => rede.dizer(GESTO + GIRO),
    desafio: { feito: () => completou() || recorde() >= PEGAR, texto: `Para virar bonecão, pegue o Saci ${PEGAR} vezes numa caçada só, ou passe por todas as argolas com o aviãozinho.`, icone: 'ir', botao: 'Ir até o Saci', ir: () => saltar(pertoDe(vida.saci)) },
  });
  function boi(qual, n) { // um deles, com os braços de pano que abrem no giro
    const o = bois.lugar(qual); if (!o) return null; const p = [o.x, o.z], h = chao(o.x, o.z);
    return [p, () => {
      const { rumo, abre, fase, tam } = bois.pose(qual), vx = Math.sin(rumo), vz = Math.cos(rumo), dx = vx * lu + vz * lv, dy = vx * cu + vz * cv, vista = Math.abs(dx) > Math.abs(dy) ? 1 : dy > 0 ? 2 : 0, base = figuras[FAIXA[qual] + vista];
      const q = tela.getContext('2d'); q.clearRect(0, 0, LADO, LADO); const tomba = Math.sin(fase) * 1.5;
      const pano = qual === 'maria' ? ['#2747a8', '#f08a3c'] : ['#c8322a', '#f3c14a'], braco = l => { // o braço aberto: a manga de chita e a mão
        const c = abre * 17 * (vista === 1 ? .55 : 1); if (c < 3) return; const y0 = 25, x0 = LADO / 2 + l * 10; for (let i = 0; i < c; i++) { const x = Math.round(x0 + l * i), y = Math.round(y0 + (1 - abre) * i * .9 + Math.sin(fase + i * .3) * .8); q.fillStyle = '#2c182c'; q.fillRect(x, y - 1, 1, 7); q.fillStyle = i > c - 4 ? '#e8b48c' : i % 5 === 2 ? pano[1] : pano[0]; q.fillRect(x, y, 1, 5); }
      };
      if (vista !== 1) { braco(-1); braco(1); } else braco(vx * lu + vz * lv > 0 ? -1 : 1);
      // gingando: a cabeça tomba mais que o pé
      for (let y = 0; y < LADO; y += 4) { const k = Math.round(tomba * (1 - y / LADO)); q.save(); if (vista === 1 && dx > 0) { q.translate(LADO, 0); q.scale(-1, 1); } q.drawImage(base, 0, y, LADO, 4, (vista === 1 && dx > 0 ? -k : k), y, LADO, 4); q.restore(); }
      sombra(p, h, 11); const r = emPe(tela, p, h, { n, alto: 3.9, escala: Math.max(.05, tam), pulo: Math.abs(Math.sin(fase)) * 1.6, cor: [255, 255, 255, 70] }); const d = dentro(qual);
      if (d) nomes.push([d[1] === eu ? '' : d[1].perfil.nome, r.x, r.y + 4, null, d[1] === eu]);
    }];
  }
  const tela = document.createElement('canvas'); tela.width = tela.height = LADO; let nomes = [];

  // ---------- os pombos e a pipoca ----------
  const pouso = () => { for (let i = 0; i < 40; i++) { const [x, z] = i % 2 ? [cx, cz] : vida.pousos[Math.floor(Math.random() * vida.pousos.length)], a = Math.random() * 6.283, r = i % 2 ? 6.5 + Math.random() * 7 : Math.random() * 2.5, p = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (andar.livre(p)) return p; } return [2.2, 13.37]; };
  const pombos = Array.from({ length: 14 }, () => ({ p: pouso(), voo: null, t: Math.random() * 3, vira: false, grao: null, come: 0 })), graos = [];
  const voar = (o, ate) => { o.voo = { de: o.p, ate, t: 0, dura: .7 + dist(o.p, ate) * .07 }; o.vira = no(ate)[0] < no(o.p)[0]; o.grao = null; o.come = 0; };
  const aves = {
    ativa: false, medo: 2, comeu: 0, dormem: () => noite() >= .6, sobra: () => graos.length > 0, limpar() { graos.length = 0; for (const o of pombos) o.grao = null; },
    jogar({ x, z }, giro) { // um punhado na frente do boneco; se ali não dá, para o lado mais perto
      for (const a of [0, .6, -.6, 1.2, -1.2, 2, -2, 3.1, 0, .6, -.6, 1.2, -1.2, 2, -2, 3.1].map((a, i) => [a, i > 7])) { const c = [x + Math.sin(giro + a[0]) * 2.2, z + Math.cos(giro + a[0]) * 2.2]; if (!andar.livre(c) || (!a[1] && !visto(c))) continue; for (let i = 0; i < 5; i++) { const p = [c[0] + Math.random() * 1.6 - .8, c[1] + Math.random() * 1.6 - .8]; if (andar.livre(p) && (a[1] || visto(p))) graos.push({ p, de: [x, z], t: 0 }); } som.graos(); return true; }
      return false;
    },
  };
  function pombo(o, dt) {
    if (o.voo) { const v = o.voo; v.t = Math.min(1, v.t + dt / v.dura); o.p = [v.de[0] + (v.ate[0] - v.de[0]) * v.t, v.de[1] + (v.ate[1] - v.de[1]) * v.t]; if (v.t === 1) o.voo = null; return; }
    if (aves.dormem()) return;
    const susto = b => { const d = dist(b.p, o.p); return b === eu && aves.ativa ? b.andando && d < aves.medo : b.andando && d < 2; };
    if ((!naCapa() && susto(eu)) || [...gente.values()].some(susto)) { let ate = pouso(); if (aves.ativa) for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, p = [eu.p[0] + Math.cos(a) * 6, eu.p[1] + Math.sin(a) * 6]; if (andar.livre(p)) { ate = p; break; } } voar(o, ate); return; }
    if (graos.length) {
      if (!graos.includes(o.grao)) { o.come = 0; o.grao = graos.filter(g => g.t >= 1).sort((a, b) => dist(a.p, o.p) + pombos.filter(q => q !== o && q.grao === a).length * 5 - dist(b.p, o.p) - pombos.filter(q => q !== o && q.grao === b).length * 5)[0] || null; }
      if (o.grao) {
        const g = o.grao, d = dist(o.p, g.p); if (d > 4) { const q = [g.p[0] + Math.random() - .5, g.p[1] + Math.random() - .5]; voar(o, andar.livre(q) ? q : g.p); return; }
        if (d < .25) { if ((o.come += dt) > .45) { graos.splice(graos.indexOf(g), 1); o.grao = null; o.come = 0; aves.comeu++; som.bicada(); if (aves.comeu >= 10) fez('pipoca'); } } else { const f = Math.min(1, 1.9 * dt / d); o.vira = no(g.p)[0] < no(o.p)[0]; o.p = [o.p[0] + (g.p[0] - o.p[0]) * f, o.p[1] + (g.p[1] - o.p[1]) * f]; }
        return;
      }
    }
    if ((o.t -= dt) < 0) { o.t = .4 + Math.random() * 2; const p = [o.p[0] + Math.random() * .8 - .4, o.p[1] + Math.random() * .8 - .4]; if (andar.livre(p)) { o.vira = no(p)[0] < no(o.p)[0]; o.p = p; } }
  }
  const jogoPipoca = pipoca(casca, { carrinho: { x: vida.carrinho[0], z: vida.carrinho[1] }, aves: () => (naCapa() || eu.gigante || montado() ? null : aves), eu: { get posicao() { return xyz(eu); }, giro: () => eu.rumo, jogar() { eu.gesto = 0; eu.ate = performance.now() + 500; } } });

  // ---------- o Saci ----------
  const pecas = [], jogoSaci = caca(casca, { casa: { x: vida.saci[0], z: vida.saci[1] }, centro: { x: m.gigantes.centro[0], z: m.gigantes.centro[1] }, coreto: { x: cx, z: cz, raio }, livre: (x, z) => andar.livre([x, z]), chao, eu: () => ({ posicao: xyz(eu) }), pode: () => !naCapa(), ocupado: () => jogoPipoca.jogando || !!eu.gigante || montado() });
  const saci = { grupo: { visible: true }, p: vida.saci, colocar(x, z) { this.p = [x, z]; }, olhar() {}, andar() {}, gesto() {} };
  jogoSaci.montar({ add: o => pecas.push(o) }, () => saci); const colunas = pecas.filter(o => !o.isInstancedMesh); // os três redemoinhos: saci.js mexe neles e aqui se desenha no lugar deles
  const FOLHAS = ['#c9a13b', '#b5792b', '#7f9a3c', '#e2c25a'];
  function redemoinho(f, canto, p, forca, t) {
    const [x, y] = no(p), X = x - canto[0], Y = y - canto[1], T = 46 * forca;
    for (let i = 0; i < 9; i++) { const k = ((i / 9 + t * .5) % 1), r = 3 + k * 11, a = t * 9 + k * 7; f.fillStyle = `rgba(255,244,214,${.34 * forca * (1 - k * .6)})`; f.fillRect(Math.round(X + Math.cos(a) * r * .3 - r), Math.round(Y - k * T), Math.round(r * 2), 1); }
    for (let i = 0; i < 26; i++) { const k = (i / 26 + t * .22) % 1, a = i * 2.4 + t * (8 - k * 3), r = 3 + k * 12; f.fillStyle = FOLHAS[i % 4]; f.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y - 1 - k * T + Math.sin(a) * r * .4), Math.sin(a * 2) > 0 ? 2 : 1, 1 + (i % 3 === 0)); }
  }

  // ---------- o caderninho: o que há para fazer na praça ----------
  const COISAS = [
    ['banco', 'Sentar num banco', 'Toque num banco da praça'], ['cao', 'Fazer carinho no caramelo', 'Toque no cachorro'], ['fala', 'Dizer alguma coisa', 'Botão Falar'],
    ['pipoca', 'Dar 10 pipocas aos pombos', 'No carrinho da pipoqueira'], ['saci', 'Pegar o Saci', 'Siga o redemoinho de folhas'], ['tapa', 'Levar uma mãozada dos bonecões', 'Fique perto enquanto eles giram'],
    ['matriz', 'Visitar a Matriz', 'A igreja, no alto do desenho'], ['carro', 'Dirigir o carrinho', 'Está na rua de baixo, do lado esquerdo'], ['aviao', 'Voar no aviãozinho', 'Está na rua de baixo'], ['argolas', 'Passar por todas as argolas', 'No aviãozinho, toque em Argolas'], ['bonecao', 'Ser um bonecão', `Pegue o Saci ${PEGAR} vezes ou complete as argolas`],
  ];
  const feitas = new Set([].concat(ler('jogo3d-caderninho', [])).filter(c => COISAS.some(o => o[0] === c))), pronto = () => `${feitas.size} de ${COISAS.length}`; let fogos = 0;
  function fez(qual) {
    if (naCapa() || feitas.has(qual)) return; feitas.add(qual); gravar('jogo3d-caderninho', [...new Set([].concat(ler('jogo3d-caderninho', []), ...feitas))]); /* com as que só existem no 3D (caderninho.js) */ op.querySelector('small').textContent = pronto(); const tudo = feitas.size === COISAS.length;
    som.conquista(); fogos = tudo ? 9 : 1.2; avisar(tudo ? 'Caderninho completo! A praça toda é sua.' : `✔ ${COISAS.find(c => c[0] === qual)[1]} (${pronto()})`);
  }
  const caderno = casca.folha('caderninho', 'Caderninho da praça', null, 'folha-ajuda', null, () => {
    caderno.corpo.textContent = ''; for (const [c, nome, dica] of COISAS) { const l = document.createElement('div'), x = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small'), q = document.createElement('i'); l.className = `linha caderno-linha${feitas.has(c) ? ' feita' : ''}`; q.textContent = feitas.has(c) ? '✔' : ''; b.textContent = nome; s.textContent = feitas.has(c) ? 'Feito!' : dica; x.append(b, s); l.append(q, x); caderno.corpo.append(l); }
  });
  const op = casca.opcao('gesto', 'Caderninho', pronto(), () => caderno.mostrar(true));
  const brilhos = [];

  // nada na frente, nos pés nem no corpo: a pessoa não some atrás de uma árvore
  function visto(p) { if (clareira(p)) return true; const h = altura(p) || 0, [x, y] = no(p, h), W = m.vista.W, H = m.vista.H; for (const s of [0, 8, 16]) { const X = Math.round(x), Y = Math.round(y - s); if (X < 0 || Y < 0 || X >= W || Y >= H || longe[Y * W + X] < distanciaDe(p, h + s / 13) - 2) return false; } return true; }
  function pertoDe([x, z]) { const frente = Math.atan2(-cv, -cu), [X0, Y0] = no([x, z]), atras = p => { const [X, Y] = no(p); return Y < Y0 + 1 && Y > Y0 - 50 && Math.abs(X - X0) < 28; }; /* tapado pelo próprio carrinho */ for (const alcance of [3.2, 8]) for (let r = 2; r < alcance; r += .5) for (let i = 0; i < 12; i++) { const a = frente + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, p = [x + Math.cos(a) * r, z + Math.sin(a) * r]; /* de preferência na frente, para quem olha */ if (andar.livre(p) && dist(p, [x, z]) > 1.2 && (alcance > 4 || (visto(p) && !atras(p)))) return p; } return [x, z]; }
  casca.aqui.before(casca.aqui.querySelector('.mapa-aviso')); // o aviso numa linha só dele
  const seguirAviao = () => { const b = toys?.voo.brinquedos.find(q => q.tipo === 'aviao'); if (b && toys.voo.em !== b) { vagas.aviao[0] = b.pos.x; vagas.aviao[1] = b.pos.z; } return vagas.aviao; }; // o avião fica onde pousou
  const aoLado = ([x, z]) => { for (const l of [-2.3, 2.3]) { const p = [x + lu * l, z + lv * l]; if (andar.livre(p)) return p; } return pertoDe([x, z]); }; // para não tapar o brinquedo
  let pegos = 0;
  brinquedos2d({ m, versao, carrinhoDaPipoca: CARRINHO, no, distanciaDe, longe, andar, eu, gente, casca, area, ar, emPe, noite, naCapa, rede, direcao, fez, avisar, queda, vagas: { aviao: { x: vagas.aviao[0], z: vagas.aviao[1] }, carro: { x: vagas.carro[0], z: vagas.carro[1] } }, pertoDe, ocupado: () => jogoPipoca.jogando || jogoSaci.jogando }).then(b => { b.ligarTela(naTela); toys = b; }).catch(e => console.warn('Sem o aviãozinho e o carrinho:', e));
  
  return {
    get dirigindo() { return montado(); }, foco: () => toys.foco(), apontar(p) { toys?.apontar(p); }, get toys() { return toys; },
    fez, pombos,
    get treme() { return treme; }, get jogando() { return jogoSaci.jogando || jogoPipoca.jogando; },
    escondido: b => (b === eu && montado()) || ['joao', 'maria'].some(q => b.gigante === q && dentro(q)?.[1] === b), // está dentro de um bonecão: não se desenha a pessoa
    // o gesto que veio da rede; devolve se era o giro de um bonecão
    giro(id, n) { if (n !== GESTO + GIRO) return false; for (const q of ['joao', 'maria']) if (dentro(q)?.[0] === id) bois.girar(q, true); return true; },
    girar() { if (!eu.gigante) return false; ser.rodar(); return true; },
    // o toque no desenho: na pipoqueira ou no Saci, o boneco vai até perto
    tocar(ponto) {
      seguirAviao(); for (const [p, alto] of [[vida.carrinho, 34], ...(saci.grupo.visible ? [[saci.p, 22]] : []), ...(toys ? [[vagas.aviao, 18], [vagas.carro, 16]] : [])]) { const [x, y] = no(p); if (Math.abs(ponto[0] - x) < 15 && ponto[1] < y + 4 && ponto[1] > y - alto) { irPara(eu, p === saci.p && jogoSaci.jogando ? p : p === vagas.aviao || p === vagas.carro || p === vida.carrinho ? aoLado(p) : pertoDe(p), jogoSaci.jogando); return true; } }
      return false;
    },
    lugares: [['Pipoqueira', 'pipoqueira', aoLado(vida.carrinho)], ['Saci', 'saci', pertoDe(vida.saci)], ['Aviãozinho', 'aviao', () => aoLado(seguirAviao())], ['Carrinho', 'carro', aoLado(vagas.carro)], ['Bonecões', 'bonecoes', () => { const o = bois.lugar('maria'); return o ? pertoDe([o.x, o.z]) : [2.2, 13.37]; }]],
    quadro(dt) {
      treme = Math.max(0, treme - dt); bois.quadro(dt, Object.fromEntries(['joao', 'maria'].map(q => { const d = dentro(q); return [q, d && { id: d[0], posicao: xyz(d[1]), rumo: d[1].rumo }]; })));
      for (const g of graos) g.t = Math.min(1, g.t + dt * 2.6); for (const o of pombos) pombo(o, dt);
      if (naCapa()) { jogoSaci.quadro(dt); return; } ser.quadro(); jogoPipoca.quadro(dt); jogoSaci.quadro(dt); toys?.quadro(dt);
      if (jogoSaci.pegos > pegos) { fez('saci'); treme = .15; } pegos = jogoSaci.pegos;
      if (eu.sentado) fez('banco'); if (dist(eu.p, [44.56, 24.33]) < 5) fez('matriz');
    },
    // o que entra na fila do desenho, com os bonecos: [onde, pintar]
    lista(f, canto, t, n, rotulos) {
      nomes = rotulos; const l = [[vida.carrinho, () => { sombra(vida.carrinho, chao(...vida.carrinho), 13); emPe(figuras[FAIXA.carrinho], vida.carrinho, chao(...vida.carrinho), { n, alto: 2.6, vulto: 205 }); }]];
      for (const q of ['maria', 'joao']) { const b = boi(q, n); if (b) l.push(b); }
      if (saci.grupo.visible) l.push([saci.p, () => { const h = chao(...saci.p), pulo = Math.abs(Math.sin(t * 5)) * 4; sombra(saci.p, h, 4); emPe(figuras[FAIXA.saci], saci.p, h, { n, pulo, vira: no(eu.p)[0] > no(saci.p)[0], alto: 1.5 }); }]);
      for (const c of colunas) if (c.visible) { const p = [c.position.x, c.position.z]; l.push([p, () => redemoinho(f, canto, p, c.scale.y, t)]); }
      if (toys) l.push(...toys.lista(f, canto, t, n)); return l;
    },
    // o que fica rente ao chão: pipocas e pombos
    chao(f, canto, t, n, tapado) {
      toys?.chao(f, canto);
      for (const g of graos) { const [ax, ay] = no(g.de), [bx, by] = no(g.p), k = g.t, x = Math.round(ax + (bx - ax) * k - canto[0]), y = Math.round(ay + (by - ay) * k - Math.sin(k * Math.PI) * 12 - (1 - k) * 9 - canto[1]); f.fillStyle = '#2c182c'; f.fillRect(x - 1, y, 4, 2); f.fillStyle = '#fff6d0'; f.fillRect(x, y - 1, 2, 2); }
      for (const o of pombos) {
        const [x, y] = no(o.p), X = Math.round(x - canto[0]), sobe = o.voo ? Math.sin(o.voo.t * Math.PI) * 26 : 0, Y = Math.round(y - canto[1] - sobe), asa = o.voo && Math.floor(t * 11) % 2, bica = !o.voo && (o.come ? Math.floor(t * 9) % 2 : aves.dormem() || Math.floor(t * 2 + o.t) % 3 === 0); if (!o.voo && tapado(x, y, o.p)) continue;
        f.fillStyle = 'rgba(42,22,70,.3)'; f.fillRect(X - 2, Math.round(y - canto[1]) + 1, 5, 1); f.fillStyle = n > .5 ? '#4a4c78' : '#6d7288'; f.fillRect(X - 2, Y - 2, 5, 2); f.fillStyle = n > .5 ? '#8388b8' : '#c9cede'; f.fillRect(X - 1, asa ? Y - 4 : Y - 2, 2, asa ? 2 : 1); f.fillStyle = '#4b8a78'; f.fillRect(o.vira ? X - 3 : X + 2, Y - 3 + (bica ? 2 : 0), 2, 1);
      }
    },
    // por cima de tudo: o "!" no que ainda não se fez, para que lado está o Saci e os fogos
    cima(f, canto, vw, vh, dt, t) {
      if (!naCapa()) {
        const bal = (p, alto) => { const [x, y] = no(p), X = Math.round(x - canto[0]), Y = Math.round(y - canto[1] - alto - Math.abs(Math.sin(t * 3)) * 3); f.fillStyle = '#2c182c'; f.fillRect(X - 3, Y - 10, 7, 12); f.fillStyle = '#ffd23c'; f.fillRect(X - 2, Y - 9, 5, 10); f.fillStyle = '#c8322a'; f.fillRect(X, Y - 8, 1, 5); f.fillRect(X, Y - 2, 1, 2); };
        if (!jogoPipoca.jogando && !feitas.has('pipoca')) bal(vida.carrinho, 48); if (!jogoSaci.jogando && !feitas.has('saci') && saci.grupo.visible) bal(saci.p, 32); if (toys && !montado()) seguirAviao(); if (toys && !montado()) for (const q of ['aviao', 'carro']) if (!feitas.has(q)) bal(vagas[q], 26); toys?.cima(f, canto, t);
        if (jogoSaci.jogando) for (const q of [jogoSaci.onde, jogoSaci.falso]) if (q) { const [x, y] = no([q.x, q.z]), X = x - canto[0], Y = y - canto[1] - 12; if (X > 4 && Y > 4 && X < vw - 4 && Y < vh - 4) continue; const px = Math.round(Math.max(9, Math.min(vw - 10, X))), py = Math.round(Math.max(24, Math.min(vh - 40, Y))); f.fillStyle = 'rgba(44,24,44,.7)'; f.fillRect(px - 6, py - 6, 13, 13); for (let i = 0; i < 7; i++) { const a = t * 6 + i * .9; f.fillStyle = FOLHAS[i % 4]; f.fillRect(Math.round(px + Math.cos(a) * (1 + i * .7)), Math.round(py + Math.sin(a) * (1 + i * .7)), 2, 1); } }
      }
      if ((fogos -= dt) > 0 && Math.random() < dt * (fogos > 1.5 ? 4 : 5)) { const x = vw * (.15 + Math.random() * .7), y = vh * (.12 + Math.random() * .4), c = ['#ffd23c', '#ff6b8b', '#8ce0a4', '#8fd0ff', '#fff6dc'][Math.floor(Math.random() * 5)]; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, v = 14 + Math.random() * 22; brilhos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c }); } }
      for (let i = brilhos.length; i--;) { const b = brilhos[i]; if ((b.t += dt) > 1.1) { brilhos.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 22 * dt; f.globalAlpha = 1 - b.t / 1.1; f.fillStyle = b.c; f.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); } f.globalAlpha = 1;
    },
    testes: { bois, saci: jogoSaci, aves, graos, queda, feitas, vida, recorde, ser }, // para os testes
  };
}
