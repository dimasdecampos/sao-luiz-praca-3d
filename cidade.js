// São Luiz do Paraitinga em 3D: a Praça Dr. Oswaldo Cruz para passear com o próprio boneco. Os casarões, a Matriz,
// o coreto e as casas em volta são 3D; os morros, o rio e as ruas mais longe (data/vista.json) são pintados no chão.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { igreja, coreto, cruzeiro, funcaoRelevo } from './modelos.js';
import { casario } from './casario.js';
import { passeio, boneco, derrubar, livre as passa, ondeSeAnda, AREA, MOVEIS, ampliar, mudouChao, adiantarCaminhos, baixarCorpos } from './passeio.js';
import { conversa, FRASES } from './conversa.js';
import { painel } from './painel.js';
import { guardado, guardar, sortear } from './perfil.js';
import { opcaoXerife, souXerife } from './xerife.js';
import { praca as montarPraca, CENTRO, POLICIA, EIXO, FRENTE_IGREJA } from './praca.js';
import { escadas } from './escadas.js';
import { entorno, lotes, TIRADAS, dentro as naPlanta } from './entorno.js';
import { casinhas } from './casinhas.js';
import { miolo } from './miolo.js';
import { fundo, soPerto, RAIO_FUNDO } from './fundo.js';
import { paisagem, fita, copaCheia, arvoreDoPasto } from './paisagem.js';
import { projetor } from './projetor.js';
import { circulo } from './circulo.js';
import { exposicao } from './exposicao.js';
import { doca } from './doca.js';
import { agenda } from './agenda.js';
import { rio } from './rio.js';
import { horaCerta } from './programa.js';
import { fundir } from './leve.js';
import { verVistos, todosVistos, semMiudos } from './vistos.js';
import { lentesEspeciais, reforco, endireitar } from './lentes.js';
import { LANTERNA } from './luminarias.js';
import { FORA } from './coreto-ferro.js';
import { noite } from './noite.js';
import { planta } from './tempo.js';
import { corDeFoto } from './cor.js';
import { enfeitar } from './enfeites.js';
import { bichos, lugares } from './bichos.js';
import { bonecoes } from './bonecoes.js';
import { gigante, GIRO } from './gigante.js';
import { pipoca } from './pipoca.js';
import { brinquedos, dentro as noContorno } from './brinquedos.js';
import { argolas, completou } from './argolas.js';
import { caderninho } from './caderninho.js';
import { corridaDeRua, correu } from './corrida.js';
import { veloz } from './veloz.js';
import { caca } from './saci.js';
import { morroDoRosario, doLargo, noLargo, em, cobre, daLadeira, noCarvalho } from './ladeira-relevo.js';
import { guias } from './guias.js';
import { bordas, pisoDosRebaixos } from './rebaixos.js';
import { ladeira, andarNoRosario, reservadoNoRosario, luzesDoRosario, naIgrejaDoRosario, AREAS_DO_ROSARIO } from './ladeira.js';
import { igrejaDoRosario } from './rosario.js';
import { barao, ruaPlana, luzesDaBarao, reservadoNaBarao, emBarao, daBarao, AREAS_DA_BARAO, CRUZA } from './barao.js';
import { domingues, luzesDaDomingues, AREAS_DA_DOMINGUES } from './domingues.js';
import { acertarNiveis } from './niveis.js';
import { gioia, luzesDaGioia, AREAS_DA_GIOIA } from './gioia.js';
import { calcadao, luzesDoCalcadao, AREAS_DO_CALCADAO } from './calcadao.js';
import { cameraLivre } from './camera-livre.js';
import { gestos, GESTO } from './gestos.js';
import { fazemSombra, sombrasDeGente } from './sombras.js';
import { melhoria, aoMudar, quadroFeito, painelDeMelhorias, ritmo, LENTO, anotarPeso, tudoNaFoto, esgotado } from './melhorias.js';
import { rede, velocidade, engasgo, lembrar as anotado } from './carga.js';
import { podeCapturar, capturar } from './captura.js';

const VERSAO = new URL(import.meta.url).search; // o ?v= do index.html vale também para os dados
const carregar = nome => fetch(`data/${nome}.json${VERSAO}`).then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
// o botão 🎬 Vídeo só aparece para quem abriu o endereço com ?gravar; o navegador lembra (?gravar=0 esquece). É só discrição, não é uma tranca
const GRAVAR = (() => {
  const q = new URLSearchParams(location.search).get('gravar');
  try { if (q === '0') localStorage.removeItem('jogo3d-gravar'); else if (q !== null) localStorage.setItem('jogo3d-gravar', '1'); return localStorage.getItem('jogo3d-gravar') === '1'; } catch { return q !== null && q !== '0'; }
})();
const FILME = new URLSearchParams(location.search).has('filme'); // ?filme: a gravação do vídeo (filme/gravar.py) leva o jogo quadro a quadro
if (FILME) { let a = 20261211; Math.random = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); } // o filme sai igual a cada gravação
const PE_CORETO = .12; // o pé do coreto: rente ao calçamento, que fica 15 cm acima do terreno
const DEVAGAR = 1300; // ms para montar a praça: num computador comum leva uns 600; num celular simples, de 2 a 4 mil
const PERTO = 120; // metros do coreto: só o que se vê andando na praça é montado em 3D (a Matriz)

// De onde vêm os dados do mapa. A licença (ODbL) pede o crédito: a linha aparece ao abrir, por mais de 5 segundos, e depois fica só o botão ⓘ
// (osmfoundation.org/wiki/Licence/Attribution_Guidelines)
function creditos(area, novo) {
  const linha = novo('small', 'vista-credito', area, '© OpenStreetMap · Microsoft Building Footprints · ODbL');
  const abrir = novo('button', 'credito-abrir', area, 'i'), caixa = novo('div', 'credito-caixa', area); caixa.hidden = true;
  abrir.title = 'Créditos do mapa'; abrir.setAttribute('aria-label', 'Créditos do mapa'); abrir.setAttribute('aria-expanded', false); caixa.setAttribute('role', 'region'); caixa.setAttribute('aria-label', 'Créditos do mapa');
  const link = (pai, texto, url) => { const a = novo('a', '', pai, texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; };
  novo('b', '', caixa, 'Dados do mapa');
  const ruas = novo('p', '', caixa, 'Ruas e praça: © colaboradores do '); link(ruas, 'OpenStreetMap', 'https://www.openstreetmap.org/copyright');
  const casas = novo('p', '', caixa, 'Construções: '); link(casas, 'Microsoft Building Footprints', 'https://github.com/microsoft/GlobalMLBuildingFootprints');
  const licenca = novo('p', '', caixa, 'Licença: '); link(licenca, 'Open Database License (ODbL)', 'https://opendatacommons.org/licenses/odbl/1-0/');
  const mostrar = sim => { caixa.hidden = !sim; abrir.setAttribute('aria-expanded', sim); };
  abrir.addEventListener('click', () => { mostrar(caixa.hidden); abrir.blur(); });
  addEventListener('pointerdown', ev => { if (!caixa.hidden && !caixa.contains(ev.target) && ev.target !== abrir) mostrar(false); }, true);
  addEventListener('keydown', ev => { if (ev.key === 'Escape') mostrar(false); });
  setTimeout(() => linha.classList.add('some'), 12000); return () => mostrar(true);
}

const acabar = g => { let r; do r = g.next(); while (!r.done); return r.value; }; // faz de uma vez o que sabe ir aos poucos

// area: elemento com a classe .vista; avancar(quanto, texto): avisa a tela de abertura e deixa ela aparecer
// Primeiro só o que se vê e se usa ao abrir (a praça, o coreto, a Matriz e os casarões); o resto entra em segundo plano, com a pessoa já andando (TAREFAS)
export async function criarCidade(area, avancar = async () => {}) {
  const [d, marcos, relevo] = await Promise.all(['vista', 'marcos', 'relevo'].map(carregar));
  // as estradas da outra margem do rio e as trilhas da beira não aparecem (pedido de 31/12/2026): o chão fica em pasto. Continuam em d.ruas, para nada ser construído em cima. [começo da rua no mapa]
  const DE_FORA = [[-194, 118], [24, -307], [-205, 162], [28, -220], [147, -392], [-138, -107], [-488, -958], [20, -15], [30, -224], [97, -39], [19, -110]];
  for (const r of d.ruas) { const [x, z] = r.p[0], fim = r.p[r.p.length - 1]; r.fora = DE_FORA.some(([a, b]) => Math.hypot(x - a, z - b) < 1) && !(fim[0] > -40 && fim[1] > 0); }
  { const v = velocidade(); if (v) anotarPeso('rede', '', v); }
  if (melhoria.bonecos.value && !FILME && rede() === 'rapida') baixarCorpos(); // o código já chegou: a internet está livre
  await avancar(.02, 'Preparando o terreno…');
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const nomes = novo('div', 'vista-nomes', area);
  const casca = doca(area), mostrarCreditos = creditos(area, novo);
  const ALTO = 1.25; // morros um pouco exagerados
  // igrejas um pouco maiores, como no mapa; a Matriz e as Mercês menos, para não passarem por cima das ruas
  const escalaIgreja = nome => (/Matriz|Mercês/.test(nome) ? 1.15 : 1.4);
  // o relevo de perto (um ponto a cada 20 m) e, dele para fora, o da região inteira, mais aberto, até 2 km
  const comSerra = r => { const fino = funcaoRelevo(r), q = r.serra; if (!q) return fino; const E = (r.x1 - r.x0) / (r.nx - 1), F = (r.z1 - r.z0) / (r.ny - 1), xa = r.x0 + r.i0 * E, xb = xa + (r.ni - 1) * E, za = r.z0 + r.j0 * F, zb = za + (r.nj - 1) * F;
    const no = (i, k) => q.data[Math.min(q.nz - 1, Math.max(0, k)) * q.nx + Math.min(q.nx - 1, Math.max(0, i))], largo_ = (x, z) => { const u = (x - q.x0) / q.dx, v = (z - q.z0) / q.dz, i = Math.floor(u), k = Math.floor(v); let h = 0; const peso = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], a = peso(u - i), b = peso(v - k); for (let n = 0; n < 4; n++) for (let m = 0; m < 4; m++) h += a[m] * b[n] * no(i + m - 1, k + n - 1); return h; }; // curvas lisas entre os pontos
    const zero = r.data[0] - fino(xa, za); return (x, z) => { const d = Math.min(x - xa, xb - x, z - za, zb - z), k = Math.min(1, Math.max(0, d / 45)); return k >= 1 ? fino(x, z) : (largo_(x, z) - zero) * (1 - k) + (k ? fino(x, z) * k : 0); }; };
  // o miolo da praça é plano (fotos): o relevo só volta aos poucos dos 15 aos 36 m do coreto; sem isso o chão subia e enterrava a base dele
  const base = comSerra(relevo), PLANO = base(CENTRO.x, CENTRO.z) * ALTO + .3;
  // o rio corre num nível só, abaixo da praça: o relevo (um ponto a cada 20 m) punha trechos dele acima da cidade. Leito plano e barrancos suaves
  const RIO = PLANO - 9, trechosRio = d.rios.filter(r => r.w > 10).flatMap(r => r.p.slice(1).map(([bx, bz], i) => ({ ax: r.p[i][0], az: r.p[i][1], dx: bx - r.p[i][0], dz: bz - r.p[i][1], meia: r.w / 2 })));
  // chamada centenas de milhares de vezes na abertura: cada quadrado de 16 m guarda só os trechos do rio que podem ser o mais perto dali
  const aTrecho = (q, x, z) => { const a = x - q.ax, b = z - q.az, t = (a * q.dx + b * q.dz) / (q.dx * q.dx + q.dz * q.dz || 1), k = t < 0 ? 0 : t > 1 ? 1 : t, ex = a - q.dx * k, ez = b - q.dz * k; return Math.sqrt(ex * ex + ez * ez) - q.meia; };
  const QUADRA = 16, rioPerto = new Map();
  const aoRio = (x, z) => {
    const i = Math.floor(x / QUADRA), k = Math.floor(z / QUADRA), c = i * 4096 + k; let l = rioPerto.get(c), m = Infinity;
    if (!l) { const cx = (i + .5) * QUADRA, cz = (k + .5) * QUADRA, ds = trechosRio.map(q => aTrecho(q, cx, cz)), limite = Math.min(...ds) + QUADRA * 1.42; rioPerto.set(c, l = trechosRio.filter((q, n) => ds[n] <= limite)); }
    for (let n = 0; n < l.length; n++) { const d = aTrecho(l[n], x, z); if (d < m) m = d; }
    return m;
  };
  // o morro atrás do Supermercado Cursino, medido numa foto tirada do coreto (24/12/2026): [direção em graus, subida em graus até a crista]. 0 é leste, -90 é norte.
  // De CRISTA metros do coreto em diante ele desce de novo
  const CRISTA = 212, PERFIL = [[-186, 5.5], [-175, 7.3], [-167, 8], [-156, 8.5], [-147, 8.8], [-135, 9.6], [-124, 10], [-111, 8.6], [-96, 5.6], [-82, 2.5]];
  const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const oeste = (x, z) => { // { d: metros do coreto, g: direção, k: quanto vale o morro da foto (0 a 1) }
    const dx = x - CENTRO.x, dz = z - CENTRO.z; let g = Math.atan2(dz, dx) * 180 / Math.PI; if (g > 90) g -= 360;
    return { d: Math.hypot(dx, dz), g, k: suave(-196, -178, g) * (1 - suave(-98, -76, g)) * (1 - suave(430, 800, Math.hypot(dx, dz))) }; // de longe em diante, o relevo de verdade (paisagem.js)
  };
  // à direita da Matriz, o morro de pasto com as torres no alto (fotos do usuário, 24/12/2026)
  const TORRES = 40, CRISTA_LESTE = 292, PERFIL_LESTE = [[18, 7.4], [25, 8.2], [32, 10.4], [37, 12.1], [TORRES, 12.6], [44, 12], [49, 10.2], [54, 8.2], [58, 8], [63, 8.6], [69, 7.8], [77, 5], [86, 2.4]];
  function morroDasTorres(x, z, h) {
    const dx = x - CENTRO.x, dz = z - CENTRO.z, d = Math.hypot(dx, dz), g = Math.atan2(dz, dx) * 180 / Math.PI, k = suave(16, 27, g) * (1 - suave(70, 88, g)) * (1 - suave(430, 800, d)); if (d < 140 || !k) return h;
    let i = 1; while (i < PERFIL_LESTE.length - 1 && PERFIL_LESTE[i][0] < g) i++; const [a, ta] = PERFIL_LESTE[i - 1], [b, tb] = PERFIL_LESTE[i], u = Math.min(1, Math.max(0, (g - a) / (b - a)));
    const topo = PLANO + 3.5 + Math.tan((ta + (tb - ta) * u) * Math.PI / 180) * CRISTA_LESTE; return h + (topo - h) * k * suave(140, CRISTA_LESTE + 10, d) * (1 - .3 * suave(CRISTA_LESTE + 8, CRISTA_LESTE + 90, d));
  }
  // atrás das casas do Santander, o relevo punha uma serra alta na neblina que da praça não se vê (o usuário, 24/12/2026): ali o horizonte fica baixo
  function semSerra(x, z, h) {
    const dx = x - CENTRO.x, dz = z - CENTRO.z, d = Math.hypot(dx, dz), g = (Math.atan2(dz, dx) * 180 / Math.PI + 360) % 360, k = suave(80, 96, g) * (1 - suave(164, 182, g)) * suave(90, 130, d);
    const teto = PLANO + 1 + d * .012 + Math.max(0, d - 600) * .08; return k && h > teto ? h + (teto + (h - teto) * .07 - h) * k : h;
  }
  function morroDaFoto(x, z, h) {
    const { d, g, k } = oeste(x, z); if (d < 90 || !k) return h;
    let i = 1; while (i < PERFIL.length - 1 && PERFIL[i][0] < g) i++; const [a, ta] = PERFIL[i - 1], [b, tb] = PERFIL[i], u = Math.min(1, Math.max(0, (g - a) / (b - a)));
    const topo = PLANO + 3.5 + Math.tan((ta + (tb - ta) * u) * Math.PI / 180) * CRISTA, pe = Math.min(h, PLANO - 3), sobe = suave(98, CRISTA + 12, d) * (1 - .45 * suave(CRISTA + 8, CRISTA + 130, d));
    return h + (pe + (topo - pe) * sobe - h) * k * suave(90, 118, d);
  }
  const altDoMapa = (x, z) => { const h = comRio(x, z, morroDasTorres(x, z, morroDaFoto(x, z, semSerra(x, z, base(x, z) * ALTO)))), t = Math.min(1, Math.max(0, (Math.hypot(x - CENTRO.x, z - CENTRO.z) - 15) / 21)); return PLANO + (h - PLANO) * t * t * (3 - 2 * t); };
  function comRio(x, z, h) {
    if (Math.hypot(x - CENTRO.x, z - CENTRO.z) < 40) return h;
    const k = Math.min(1, Math.max(0, (aoRio(x, z) - 2) / 10)); return k >= 1 ? h : RIO + (h - RIO) * k * k * (3 - 2 * k);
  }
  // a rua atrás da Matriz, que sobe até a Igreja do Rosário (ladeira.js): o morro dela, medido no Street View, e por onde se pisa
  const altSemRua = acertarNiveis(altDoMapa, PLANO, aoRio); // a praça plana, a Matriz no alto da escadaria e a subida a partir da pracinha (niveis.js)
  const ruaB = ruaPlana(altSemRua, aoRio), BARAO = { foi: false, obra: null }; // a R. Barão do Paraitinga, plana (barao.js)
  const morroR = morroDoRosario(ruaB.alt, ruaB.fino, ruaB.naGioia), alt = morroR.alt, noRosario = andarNoRosario(morroR);
  const LADEIRA = { foi: false, obra: null }; // foi: já montada
  let s = 3; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const um = l => l[Math.floor(sorte() * l.length)];

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); // notebook com duas placas: usa a boa
  // resolução adaptativa: se o computador não dá conta, a imagem perde um pouco de nitidez em vez de travar
  const ESCALA_MAX = Math.min(devicePixelRatio, 2), ESCALAS = [ESCALA_MAX, 1.5, 1.25, 1, .85, .7].filter((e, i, l) => e <= ESCALA_MAX && l.indexOf(e) === i);
  // começa na nitidez que este aparelho aguentou da última vez, em vez de travar de novo até descobrir
  const lembrada = (() => { try { return +localStorage.getItem('jogo3d-nitidez-2'); } catch { return 0; } })();
  let nivel = Math.max(0, ESCALAS.indexOf(lembrada)), somaDt = 0, quadros = 0, calmo = 0, lentas = 0;
  // o olho de peixe (e, menos, a grande angular) amplia o meio da imagem: o desenho é feito maior, para não perder nitidez
  const especiais = lentesEspeciais(renderer); let ampliado = 1, ganho = 1.5; // ganho: quanto maior; num aparelho que sofre, é ele que diminui, e não a nitidez do jogo
  const escala = () => (ampliado > 1 ? Math.max(ESCALAS[nivel], Math.min(2.5, ESCALAS[nivel] * Math.min(ganho, ampliado))) : ESCALAS[nivel]);
  const antesDaLente = () => { const r = reforco(camera); if (r === ampliado) return; ampliado = r; renderer.setPixelRatio(gravando ? (r > 1.3 ? 1.7 : r) : escala()); };
  const nitidez = n => { nivel = n; calmo = 0; renderer.setPixelRatio(escala()); medir(); try { localStorage.setItem('jogo3d-nitidez-2', ESCALAS[n]); } catch { /* sem armazenamento: não lembra */ } };
  renderer.setPixelRatio(ESCALAS[nivel]); renderer.debug.checkShaderErrors = false; // conferir erro obriga a esperar a placa
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // os monumentos não se mexem: as sombras só são refeitas quando o sol anda um pouco (moverSol)
  corDeFoto(renderer);
  area.prepend(renderer.domElement);
  const cena = new THREE.Scene(); cena.fog = new THREE.Fog(0xdfeaef, 210, 520);
  const camera = new THREE.PerspectiveCamera(55, 1, .2, 3400);
  const hemisferio = new THREE.HemisphereLight(0xeaf4ff, 0x8d8a62, 1.7); cena.add(hemisferio); // as luzes mudam com a hora (noite.js)
  // sombras só em volta da praça (cerca de 300 m): mais nítidas e mais leves
  const sol = new THREE.DirectionalLight(0xfff0d4, 2.4); sol.position.set(-410, 520, -245); sol.target.position.set(10, 0, 15); sol.castShadow = true;
  const celularSombra = area.clientWidth < 700;
  sol.shadow.mapSize.setScalar(celularSombra ? 1536 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .06; cena.add(sol, sol.target);
  // rumo: para onde está o sol. A caixa da sombra fica justa em volta da praça; vista do sol baixo, a praça é achatada, e a caixa também
  const SOMBRA = 92, rumoSol = new THREE.Vector3(), MEIOS = [[10, 5, 24], [134, -42, 40], [-62, 60, 24], [2, 128, 24], [62, 96, 26]]; let largo = null, meio = 0; // MEIOS: o meio da caixa da sombra na praça, na ladeira do Rosário e na R. Barão, e a altura que ela cobre (a última, a R. Mons. Ignácio Gioia); meio: qual vale agora
  const sombraDeGente = sombrasDeGente(renderer, cena, rumoSol);
  const refazerSombras = () => { largo?.copasInteiras(); LADEIRA.obra?.mata.inteiras(); BARAO.obra?.mata.inteiras(); BARAO.obra?.outraMata.inteiras(); todosVistos(); renderer.shadowMap.needsUpdate = true; };
  const moverSol = rumo => {
    if (rumoSol.lengthSq() && rumoSol.angleTo(rumo) < .02) return; // pouco mais de um grau: uns cinco minutos
    apontar(rumo); refazerSombras();
  };
  const apontar = rumo => { // a luz e a caixa da sombra naquele rumo (a foto ultrarrealista aponta para o céu inteiro: ultra.js)
    rumoSol.copy(rumo); sol.target.position.set(MEIOS[meio][0], meio === 1 ? morroR.pe + 8 : PLANO, MEIOS[meio][1]); sol.position.copy(sol.target.position).addScaledVector(rumo, 300);
    const alto = SOMBRA * rumo.y + MEIOS[meio][2] * Math.sqrt(1 - rumo.y * rumo.y); Object.assign(sol.shadow.camera, { left: -SOMBRA, right: SOMBRA, top: alto, bottom: -alto, near: 150, far: 450 }); sol.shadow.camera.updateProjectionMatrix();
  };

  // ---------- chão: o terreno de verdade pintado com pasto, matas, ruas e o rio ----------
  // Um pedaço do terreno (cerca de 0,5 km) com a mesma grade do relevo; o piso detalhado da praça (praca.js) fica por cima.
  const R = relevo, W = R.x1 - R.x0, D = R.z1 - R.z0, NX = 215 * 3, NZ = 188 * 3, celular = area.clientWidth < 700, maxTex = renderer.capabilities.maxTextureSize;
  const manchas = Array.from({ length: 2600 }, () => [um(['rgba(160,185,80,.35)', 'rgba(90,125,50,.3)', 'rgba(185,175,95,.22)', 'rgba(120,150,60,.35)']), R.x0 + sorte() * W, R.z0 + sorte() * D, 6 + sorte() * 45, 4 + sorte() * 25, sorte() * 3]);
  const praca = d.verdes.filter(v => v.t === 'park');
  const CHAO_CASAS = '#94a06c'; // quintais
  // a cidade só existe onde há casa montada ou onde se anda; dali em diante é morro, com pasto e mato, sem rua pintada (pedido do usuário, 24/12/2026)
  const quintais = []; // os do miolo das quadras: { x, z, r }
  const montadas = []; // casas de pé: { x, z, r }, postas depois de montar
  const rampa = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Cada quadrado de 8 m guarda só os lados da área que podem ser o mais perto dali; inteiro dentro dela, ou longe, nem faz a conta
  const LOTE = 8, MEIA = LOTE * .7072, passeioPerto = new Map(), aoLado = (i, x, z) => { const [ax, az] = AREA[i], [bx, bz] = AREA[(i + 1) % AREA.length], dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k); };
  const noPasseio = (x, z) => { let d = false; for (let i = 0; i < AREA.length; i++) { const [ax, az] = AREA[i], [bx, bz] = AREA[(i + 1) % AREA.length]; if ((az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax)) d = !d; } return d; };
  const atePasseio = (x, z) => { // metros até a área onde se anda; 0 dentro dela; de 24 em diante, só diz que é longe
    const a = Math.floor(x / LOTE), b = Math.floor(z / LOTE), c = a * 4096 + b; let l = passeioPerto.get(c);
    if (!l) {
      const cx = (a + .5) * LOTE, cz = (b + .5) * LOTE, ds = AREA.map((_, i) => aoLado(i, cx, cz)), d = Math.min(...ds);
      l = d > MEIA && noPasseio(cx, cz) ? 0 : d - MEIA > 24 ? 1e3 : ds.flatMap((v, i) => (v <= d + MEIA * 2 ? [i] : [])); passeioPerto.set(c, l);
    }
    if (l === 0 || l === 1e3) return l;
    if (noPasseio(x, z)) return 0;
    let m = 1e9; for (const i of l) m = Math.min(m, aoLado(i, x, z)); return m;
  };
  const cidade = (x, z) => { // 1 na cidade, 0 no morro
    if (noRosario.nivel(x, z) !== null || ruaB.cobre(x, z) > .5) return 1;
    let m = atePasseio(x, z); if (!m) return 1;
    m = Math.min(m, 20); // de 20 m em diante dá na mesma
    for (const c of montadas) { const a = Math.abs(x - c.x) - c.r, b = Math.abs(z - c.z) - c.r; if (a < m && b < m) m = Math.min(m, Math.sqrt((x - c.x) ** 2 + (z - c.z) ** 2) - c.r); }
    const varzea = (1 - rampa(3, 7, sup(x, z) - PLANO)) * (1 - rampa(125, 165, Math.hypot(x - CENTRO.x, z - CENTRO.z))); // no plano, até a ponte
    return Math.max(1 - rampa(5, 20, m), varzea);
  };
  // onde é mato: manchas largas, de contorno irregular (0 a 1)
  const acaso = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const LN = 640, guardados = new Float64Array(LN * LN).fill(NaN), noNo = (i, k) => { const a = i + LN / 2, b = k + LN / 2; if (a < 0 || b < 0 || a >= LN || b >= LN) return acaso(i, k); const n = b * LN + a, v = guardados[n]; return v === v ? v : (guardados[n] = acaso(i, k)); }; // os mesmos nós são pedidos milhares de vezes: cada um é sorteado uma vez só (1 s a menos na montagem)
  const nuvem = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = rampa(0, 1, x - i), v = rampa(0, 1, z - k); return (noNo(i, k) * (1 - u) + noNo(i + 1, k) * u) * (1 - v) + (noNo(i, k + 1) * (1 - u) + noNo(i + 1, k + 1) * u) * v; };
  const mato = (x, z) => {
    const m = nuvem(x / 46 + 9, z / 46) * .62 + nuvem(x / 17, z / 17 + 5) * .28 + nuvem(x / 7, z / 7) * .1, { d, g, k } = oeste(x, z);
    if (!k) { // atrás da Matriz: poucas árvores entre as casinhas; à direita delas, um tufo de mata e depois o pasto das torres
      const entre = suave(-60, -45, g) * (1 - suave(12, 20, g)) * suave(80, 100, d), tufo = suave(12, 20, g) * (1 - suave(29, 36, g)) * suave(92, 105, d) * (1 - suave(165, 205, d)), pasto = suave(28, 36, g) * (1 - suave(75, 88, g)) * suave(150, 190, d);
      return m * (1 - .45 * entre) * (1 - .14 * pasto) + tufo * .22;
    }
    // o morro da foto: pasto limpo, mata fechada embaixo, atrás do mercado, e uma fila de árvores na crista
    const embaixo = (1 - suave(-160, -143, g)) * (1 - suave(140, 178, d)), crista = (1 - suave(3, 9, Math.abs(d - CRISTA - 4))) * suave(-172, -160, g) * (1 - suave(-122, -112, g));
    return m + (m * .55 + embaixo * .36 + crista * .3 - m) * k;
  };
  const MATO = .54;
  let bairro = []; // as casinhas do morro (TAREFAS)
  function* pintar(x0, z0, x1, z1, T) {
    const e = T / (x1 - x0), tela = document.createElement('canvas'); tela.width = T; tela.height = Math.round((z1 - z0) * e);
    let g = tela.getContext('2d');
    g.fillStyle = '#87a04c'; g.fillRect(0, 0, tela.width, tela.height);
    g.setTransform(e, 0, 0, e, -x0 * e, -z0 * e); // daqui em diante em metros
    for (const [cor, x, z, rx, rz, giro] of manchas) { if (x + rx < x0 || x - rx > x1 || z + rx < z0 || z - rx > z1) continue; g.fillStyle = cor; g.beginPath(); g.ellipse(x, z, rx, rz, giro, 0, 7); g.fill(); }
    const traco = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); };
    const area_ = (p, cor) => { traco(p); g.fillStyle = cor; g.fill(); };
    const linha = (p, w, cor) => { traco(p); g.strokeStyle = cor; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
    for (const v of d.verdes) if (v.t !== 'pitch' && v.t !== 'cemetery') area_(v.p, { wood: '#4d7233', grass: '#93b24f', park: '#9cbd5c', pitch: '#7fae55', cemetery: '#b9b7a6' }[v.t] || '#93b24f');
    for (const r of d.rios) { linha(r.p, r.w + (r.w > 10 ? 36 : 14), '#7f9e48'); linha(r.p, r.w + 12, '#5f7d3a'); linha(r.p, r.w, '#6f6c50'); }
    // o mato do morro: manchas escuras com a beira esfiapada; e, no pasto, capim seco e trilhas de gado acompanhando a encosta
    for (let x = x0; x < x1; x += 3.5, yield) for (let z = z0; z < z1; z += 3.5) {
      const px = x + acaso(x, z) * 3.5, pz = z + acaso(z, x) * 3.5, m = mato(px, pz); if (m < MATO - .05) { if (acaso(px, 3) < .1) { g.fillStyle = 'rgba(176,164,92,.3)'; g.beginPath(); g.ellipse(px, pz, 5, 1.6, acaso(pz, 1) * 3, 0, 7); g.fill(); } continue; }
      g.fillStyle = m < MATO ? 'rgba(92,116,52,.4)' : ['rgba(62,88,42,.75)', 'rgba(74,100,48,.75)', 'rgba(54,80,38,.75)'][Math.floor(acaso(px, pz) * 3)]; g.beginPath(); g.arc(px, pz, 2.6 + acaso(pz, px) * 1.6, 0, 7); g.fill();
    }
    for (const c of bairro) { const v = g.createRadialGradient(c.x, c.z, 0, c.x, c.z, 9); v.addColorStop(0, 'rgba(171,152,116,.75)'); v.addColorStop(1, 'rgba(171,152,116,0)'); g.fillStyle = v; g.fillRect(c.x - 9, c.z - 9, 18, 18); } // quintais de terra do bairro
    // a cidade é pintada numa folha à parte, que some na direção do morro
    const chaoDoMorro = g, folha = document.createElement('canvas'); folha.width = tela.width; folha.height = tela.height; g = folha.getContext('2d'); g.setTransform(e, 0, 0, e, -x0 * e, -z0 * e);
    // a área urbana inteira em cinza clarinho (casas, quintais e miolo das quadras); a beira do rio continua verde
    g.beginPath();
    for (const p of d.urbano) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    // só em volta da praça: ao longe não há casa montada, e quintal ou telhado pintado no morro virava mancha marrom. Dali em diante é verde
    const some = g.createRadialGradient(CENTRO.x, CENTRO.z, 105, CENTRO.x, CENTRO.z, 165); some.addColorStop(0, CHAO_CASAS); some.addColorStop(1, CHAO_CASAS + '00');
    const casasPerto = d.casas.filter(p => Math.hypot(p[0] - CENTRO.x, p[1] - CENTRO.z) < 125 && !TIRADAS.some(([x, z]) => naPlanta(p, x, z)));
    g.fillStyle = some; g.fill('evenodd');
    for (const r of d.rios) linha(r.p, r.w + (r.w > 10 ? 36 : 14), '#7f9e48');
    // as casas, uma a uma (também as da beira do rio e as isoladas): um pouco de quintal em volta.
    // Cada passada é um traço só, para a cor ficar uniforme
    g.beginPath();
    for (const p of casasPerto) { if (p[0] < x0 - 60 || p[0] > x1 + 60 || p[1] < z0 - 60 || p[1] > z1 + 60) continue; g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.lineJoin = g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = g.fillStyle = CHAO_CASAS; g.stroke(); g.fill();
    for (const c of quintais) { if (c.x < x0 - 9 || c.x > x1 + 9 || c.z < z0 - 9 || c.z > z1 + 9) continue; const v = g.createRadialGradient(c.x, c.z, c.r * .3, c.x, c.z, c.r), t = ['98,126,62', '116,142,74', '146,140,98'][Math.floor(acaso(c.x, c.z) * 3)]; v.addColorStop(0, `rgba(${t},.9)`); v.addColorStop(1, `rgba(${t},0)`); g.fillStyle = v; g.fillRect(c.x - c.r, c.z - c.r, c.r * 2, c.r * 2); } // o mato dos quintais
    for (const v of d.verdes) if (v.t === 'park' || v.t === 'pitch' || v.t === 'cemetery') area_(v.p, { park: '#9cbd5c', pitch: '#7fae55', cemetery: '#b9b7a6' }[v.t]); // praças e campos
    for (const r of d.rios) { linha(r.p, r.w + 12, '#5f7d3a'); linha(r.p, r.w, '#6f6c50'); }
    for (const p of d.aguas) area_(p, '#6f6c50');
    for (const r of d.ruas) if (!r.fora) linha(r.p, r.w + 1.6, '#d8cdb8');
    for (const r of d.ruas) if (!r.fora) linha(r.p, r.w * .85, r.w > 3 ? '#a9a196' : '#c4b79c');
    for (const v of praca) linha(v.p, 3, '#e8dfca');
    const mapa = document.createElement('canvas'), nx = mapa.width = 132, nz = mapa.height = 130, q = mapa.getContext('2d'), px = q.createImageData(nx, nz);
    for (let k = 0; k < nz; k++, yield) for (let i = 0; i < nx; i++) px.data[(k * nx + i) * 4 + 3] = 255 * cidade(x0 + (x1 - x0) * (i + .5) / nx, z0 + (z1 - z0) * (k + .5) / nz);
    q.putImageData(px, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(mapa, 0, 0, folha.width, folha.height);
    chaoDoMorro.setTransform(1, 0, 0, 1, 0, 0); chaoDoMorro.drawImage(folha, 0, 0);
    const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  // pedaço da grade do terreno, das colunas i0..i1 e linhas k0..k1
  function terreno(i0, i1, k0, k1, T, opcoes = {}) {
    const x0 = R.x0 + W * i0 / NX, x1 = R.x0 + W * i1 / NX, z0 = R.z0 + D * k0 / NZ, z1 = R.z0 + D * k1 / NZ;
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, i1 - i0, k1 - k0); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, alt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial(opcoes)); m.receiveShadow = true; cena.add(m);
    Object.assign(m.userData, { i0, k0, colunas: i1 - i0 + 1, linhas: k1 - k0 + 1 });
    const pele = m.material; // a do chão de perto; o fundo usa uma cópia (fundo.js)
    m.userData.pintar = function* (t = T) { const nova = yield* pintar(x0, z0, x1, z1, Math.min(t, maxTex)), velha = pele.map; for (const q of new Set([pele, m.material])) { q.map = nova; if (!velha) { q.color.set('#fff'); q.needsUpdate = true; } } velha?.dispose(); };
    return m;
  }
  // só o chão em volta da praça, sem os morros: a névoa esconde a borda
  const col = x => Math.round((x - R.x0) / W * NX), lin = z => Math.round((z - R.z0) / D * NZ);
  const chaoCidade = terreno(col(-340), col(380), lin(-335), lin(375), celular ? 1024 : 1536);
  // os morros vão para a imagem embaçada do fundo (fundo.js); nítido, só o chão de perto
  const longe = [chaoCidade], pontes = [], novas = []; // novas: o que uma tarefa acabou de montar; fica escondido até a placa estar pronta
  const obra = alvo => ({ add(...l) { for (const o of l) { novas.push([o, o.visible]); o.visible = false; alvo.add(o); } } }), partir = (m, folga) => { longe.push(m); obra(cena).add(m, soPerto(m, CENTRO, folga)); };
  const grupos = { miolo: new THREE.Group(), morros: new THREE.Group(), rosario: new THREE.Group(), centro: new THREE.Group() }; cena.add(grupos.miolo, grupos.morros, grupos.rosario, grupos.centro); // cada um com a sua chave em melhorias.js
  cena.add(soPerto(chaoCidade, CENTRO));
  // a altura exata da malha do terreno (os mesmos triângulos), para o que fica rente ao chão não afundar nem flutuar
  const nos = new Map(); // as alturas já calculadas dos cantos da malha
  const sup = (x, z) => {
    const fx = (x - R.x0) / W * NX, fz = (z - R.z0) / D * NZ, i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k;
    const no = (a, b) => { const c = b * 4096 + a; let h = nos.get(c); if (h === undefined) { const m = chaoCidade.userData, i = a - m.i0, j = b - m.k0; nos.set(c, h = i >= 0 && j >= 0 && i < m.colunas && j < m.linhas ? chaoCidade.geometry.attributes.position.getY(j * m.colunas + i) : alt(R.x0 + W * a / NX, R.z0 + D * b / NZ)); } return h; };
    if (u + v <= 1) { const h = no(i, k); return h + (no(i + 1, k) - h) * u + (no(i, k + 1) - h) * v; }
    const h = no(i + 1, k + 1); return h + (no(i, k + 1) - h) * (1 - u) + (no(i + 1, k) - h) * (1 - v);
  };
  // a praça de perto: piso, calçadas, meio-fio, faixas, canteiros, árvores, bancos, postes e o busto
  await avancar(.1, 'Calçando a praça…');
  const cronometro = performance.now();
  // no começo da R. Barão a malha larga do terreno já desce para baixo da rua e puxava o piso da praça junto (25 cm, e um tranco na emenda): ali vale a altura da rua
  // no começo da R. do Carvalho também: a folha da rua fica até 20 cm acima da malha larga, e a emenda era um degrau. O piso da praça chega nela na mesma altura e depois se recolhe, por baixo
  const naEmenda = (x, z) => { const c = x < 68 ? 0 : cobre(x, z); return c ? rampa(.02, .42, c) * (1 - rampa(.62, .97, c)) : 0; };
  const supDaPraca = (x, z) => { const e = naEmenda(x, z), h0 = sup(x, z), h = e ? h0 + (morroR.fino(x, z) - h0) * e : h0, [s, t] = daBarao(x, z); if (s < 11 || s > 26 || Math.abs(t) > 10) return h; const k = rampa(11, 13, s) * (1 - rampa(8, 10, Math.abs(t))); return h + Math.max(0, ruaB.fino(x, z) - h) * k; };
  largo = montarPraca(cena, supDaPraca, d, { sol, rumoSol, celular, aniso: renderer.capabilities.getMaxAnisotropy(), cede: ruaB.cobre }); cena.add(guias(0, PLANO, renderer.capabilities.getMaxAnisotropy()), pisoDosRebaixos(0, largo.altura, renderer.capabilities.getMaxAnisotropy())); // e as guias das ruas em volta

  // Aparelho devagar: a pessoa já anda com o que está em volta do boneco (a praça, o coreto e a Matriz), e o resto vem em camadas, do perto para o longe, saindo de
  // uma névoa que recua (ideia do usuário, 29/12/2026). ?camadas=1 ou 0 força (teste)
  const pedidas = new URLSearchParams(location.search).get('camadas'), devagar = !FILME && (pedidas === null ? performance.now() - cronometro > DEVAGAR : pedidas !== '0');
  const veu = { aberto: 0, longe: devagar ? 62 : 520, quer: devagar ? 62 : 520 }; // até onde se enxerga, em metros, e até onde se vai enxergar

  await avancar(.45, 'Levantando a Matriz e o coreto…');
  // ---------- construções ----------
  const sombrear = (o, onde = cena) => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; // soRecebe: a pele em relevo (relevo.js); quem faz sombra é o maciço atrás dela
  const perto = (x, z) => Math.hypot(x - CENTRO.x, z - CENTRO.z) < PERTO;
  const marcosPerto = marcos.filter(m => perto(m.x, m.y) && m.nome !== 'Coretinho'); // o Coretinho fica atrás das casas: não se vê da praça
  // a Matriz fica no alto da escadaria, sobre o adro; dá para subir nela e no coreto (escadas.js)
  const matriz = marcos.find(m => /Matriz/.test(m.nome)), elpidio = marcos.find(m => m.nome.startsWith('Coreto Elp'));
  const subir = escadas(cena, sup, matriz, escalaIgreja(matriz.nome), { x: elpidio.x, z: elpidio.y, raio: elpidio.raio, giro: -EIXO, base: alt(elpidio.x, elpidio.y) + PE_CORETO });
  const clicaveis = [subir.pecas];
  let fachada = null; // a Matriz de fora (com as folhas da porta)
  for (const m of marcosPerto) {
    const o = m.tipo === 'igreja' ? igreja(m) : m.tipo === 'cruzeiro' ? cruzeiro(m) : coreto(m);
    o.position.y = m === matriz ? subir.alturaIgreja : alt(m.x, m.y) + (m === elpidio ? PE_CORETO : -.3);
    if (m.tipo === 'igreja') o.scale.setScalar(escalaIgreja(m.nome));
    if (m === elpidio) clicaveis.push(o);
    if (m === matriz) fachada = o;
    sombrear(o);
  }
  fundir(subir.pecas);
  // casarões em volta da praça: as peças lisas viram uma malha só; as fachadas têm textura própria
  const casaroes = acabar(casario(alt, true)), solidos = []; // por enquanto só o lugar delas
  function* osCasaroes() {
    const onde = devagar ? obra(cena) : cena, c = yield* casario(alt); yield;
    solidos.push(sombrear(fundir(c.lisos), onde)); yield; solidos.push(sombrear(fundir(c.pintados), onde)); yield; sombrear(c.relevos, onde);
  }
  if (!devagar) { await avancar(.6, 'Pintando os casarões…'); acabar(osCasaroes()); }

  // as outras casas em volta da praça e ao lado da Matriz: cada planta que ainda não tem desenho próprio vira uma casa
  const dentroDe = (pol, x, z) => pol.reduce((r, [ax, az], i) => { const [bx, bz] = pol[(i + 1) % pol.length]; return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !r : r; }, false);
  // retângulos já ocupados: centro, direção (ax, az), meia largura a, meio fundo b
  const ret = (x, z, ax, az, a, b) => ({ x, z, ax, az, a, b });
  const ocupados = [
    ...casaroes.plantas.map(p => ret((p.lote || p).x, (p.lote || p).z, p.fz, -p.fx, p.L / 2, (p.lote || p).D / 2)),
    ...marcosPerto.filter(m => m.tipo === 'igreja').map(m => ret(m.x, m.y, m.ux, m.uy, m.comp / 2 * escalaIgreja(m.nome) + (m === matriz ? 7 : 0), m.larg / 2 * escalaIgreja(m.nome) + 3)),
    ret(POLICIA.x, POLICIA.z, POLICIA.fz, -POLICIA.fx, POLICIA.larg / 2, POLICIA.fundo / 2 + 2),
  ];
  const parqueDaPraca = d.verdes.filter(v => v.t === 'park').map(v => v.p).find(p => dentroDe(p, 0, 0));
  const ocupado = (x, z) => dentroDe(parqueDaPraca, x, z) ||
    ocupados.some(o => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.ax + dz * o.az) < o.a + .8 && Math.abs(-dx * o.az + dz * o.ax) < o.b + .8; });
  // só a primeira fileira: o que se vê andando pela praça, pelo largo e pela pracinha (casarões e igrejas tapam o que está atrás)
  const bloqueios = ocupados.map(o => ({ x: o.x, z: o.z, ux: o.ax, uz: o.az, L: o.a * 2, D: o.b * 2 }));
  // por enquanto sem as casas de fora, que ainda vão ser montadas. No aparelho devagar, nem isso: a névoa esconde, e ele é pintado logo depois de abrir
  if (devagar) chaoCidade.material.color.set('#a7a98f'); else acabar(chaoCidade.userData.pintar(512));

  // ---------- em segundo plano (TAREFAS, no fim) ----------
  let outras = []; const vizinhos = []; // vizinhos: as malhas delas
  function* vizinhas() {
    outras = yield* entorno({ add(...l) { vizinhos.push(...l); obra(cena).add(...l); } }, sup, d.casas, ocupado, CENTRO, AREA, bloqueios, (x, z) => daLadeira(x, z) || reservadoNaBarao(x, z));
    for (const o of [...solidos, fachada, ...novas.map(([o]) => o)]) if (o) o.userData.construcao = true; // o lugar delas fica reservado (miolo.js)
    for (const b of [...bloqueios, ...outras]) montadas.push({ x: b.x, z: b.z, r: Math.hypot(b.L, b.D) / 2 });
  }
  function* oBairro() {
    // o bairro no morro atrás da Matriz: casas simples, sem detalhe (casinhas.js)
    bairro = yield* casinhas({ raio: RAIO_FUNDO, longe, cena: obra(grupos.morros), casas: d.casas, lotes, sup, centro: CENTRO, plano: PLANO, livre: (x, z, r) => cidade(x, z) < .5 && aoRio(x, z) > 14 && !montadas.some(c => Math.hypot(x - c.x, z - c.z) < c.r + r) && !TIRADAS.some(([a, b]) => Math.hypot(x - a, z - b) < 9) });
  }
  function* oMiolo() {
    { // o miolo das quadras, atrás da primeira fileira (miolo.js): só do lado de cá do rio, no plano
      const ruas = d.ruas.flatMap(r => r.p.slice(1).map(([bx, bz], i) => ({ ax: r.p[i][0], az: r.p[i][1], dx: bx - r.p[i][0], dz: bz - r.p[i][1], meia: r.w / 2 }))).filter(q => Math.hypot(q.ax, q.az) < 260);
      const cruza = (x, z, q) => { const a = CENTRO.x - x, b = CENTRO.z - z, den = a * q.dz - b * q.dx; if (Math.abs(den) < 1e-9) return false; const ex = q.ax - x, ez = q.az - z, t = (ex * q.dz - ez * q.dx) / den, k = (ex * b - ez * a) / den; return t > 0 && t < 1 && k >= 0 && k <= 1; };
      const lembrar = f => { const m = new Map(); return (x, z) => { const i = Math.round(x * 2), k = Math.round(z * 2), c = i * 4096 + k; let r = m.get(c); if (r === undefined) m.set(c, r = f(i / 2, k / 2)); return r; }; };
      const livre = lembrar((x, z) => !(LADEIRA.foi && reservadoNoRosario(x, z)) && !reservadoNaBarao(x, z, true) && aoRio(x, z) > 5 && !naPlanta(AREA.flat(), x, z) && ruas.every(q => aTrecho(q, x, z) > .9) && !trechosRio.some(q => cruza(x, z, q)) && !bairro.some(c => Math.hypot(x - c.x, z - c.z) < 6) && !ocupado(x, z) && !TIRADAS.some(([a, b]) => Math.hypot(x - a, z - b) < 7));
      const prontas = [...cena.children.filter(o => o.userData.construcao), ...(LADEIRA.obra?.solidos || []), ...(BARAO.obra?.solidos || [])];
      const cheio = yield* miolo({ cena: obra(grupos.miolo), casas: d.casas, sup, centro: CENTRO, prontas, livre, longe, perto: (x, z) => Math.hypot(x - CENTRO.x, z - CENTRO.z) < RAIO_FUNDO || ruaB.cobre(x, z) > .5 || (LADEIRA.foi && cobre(x, z) > .5) /* em cima da folha da ladeira, nítido */, quintal: (x, z) => (LADEIRA.foi && noRosario.nivel(x, z) !== null ? 2 : sup(x, z) < PLANO + 9) });
      for (const c of cheio.casas) montadas.push({ x: c.x, z: c.z, r: c.r }); quintais.push(...cheio.quintais);
    }
  }
  function* oRio() {
    { // a água, no fundo da calha: uma fita plana (as margens do terreno recortam a beira), e as pontes das ruas que cruzam o rio
      const pos = []; for (const r of d.rios) if (r.w > 10) { const p = fita(r.p.filter(([x, z]) => Math.hypot(x, z) < 760), r.w / 2 + 8, RIO + 1.1, 6, 8) /* em pedaços pequenos: a de perto acaba junto com o barranco de perto (fundo.js) */; for (let i = 0; i < p.length; i += 9) if (Math.min(Math.hypot(p[i], p[i + 2]), Math.hypot(p[i + 3], p[i + 5])) < 460) pos.push(...p.slice(i, i + 9)); }
      const agua = new THREE.BufferGeometry(); agua.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); agua.computeVertexNormals();
      partir(new THREE.Mesh(agua, new THREE.MeshLambertMaterial({ color: '#878a72', side: THREE.DoubleSide })), 18); // a água de perto vai um pouco além do chão de perto, para não abrir furos
      const ponte = [], mureta = [], quad2 = (l, a, b, c, e) => l.push(...a, ...b, ...c, ...a, ...c, ...e);
      // no mapa a rua da ponte vem em pedaços que se encontram no meio do rio: emenda antes, senão a ponte afunda na emenda
      const pedacos = d.ruas.filter(r => r.p.some(([x, z]) => Math.hypot(x, z) < 300)).map(r => ({ w: r.w, p: [...r.p] })), noRio = p => aoRio(...p) < 13, junto = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .5;
      for (let i = 0; i < pedacos.length; i++) for (let j = 0; j < pedacos.length; j++) {
        const a = pedacos[i], b = pedacos[j]; if (i === j || !a.p.length || !b.p.length || Math.abs(a.w - b.w) > 1.5) continue;
        const fim = a.p[a.p.length - 1], ini = a.p[0], liga = noRio(fim) && junto(fim, b.p[0]) ? [a.p, b.p] : noRio(fim) && junto(fim, b.p[b.p.length - 1]) ? [a.p, b.p.reverse()] : noRio(ini) && junto(ini, b.p[0]) ? [b.p.reverse(), a.p] : noRio(ini) && junto(ini, b.p[b.p.length - 1]) ? [b.p, a.p] : null;
        if (liga) { a.p = [...liga[0], ...liga[1].slice(1)]; b.p = []; j = -1; }
      }
      for (const r of pedacos) {
        if (!r.p.length) continue;
        const pts = []; // a rua de 2 em 2 metros
        for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2)); for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
        pts.push(r.p[r.p.length - 1]);
        for (let i = 0; i < pts.length; i++) {
          yield;
          if (Math.hypot(...pts[i]) > 260 || aoRio(...pts[i]) >= 0 || cidade(...pts[i]) < .3) continue; // sem rua, sem ponte
          let a = i, b = i; // a ponte vai até passar o barranco; se a rua vira e segue a margem, para ali
          const segue = (de, para) => { const d = aoRio(...pts[de]); return d < 13 && (d < 3 || aoRio(...pts[para]) > d + .4); };
          while (a > 0 && segue(a, a - 1)) a--; while (b < pts.length - 1 && segue(b, b + 1)) b++;
          const ya = sup(...pts[a]) + .12, yb = sup(...pts[b]) + .12, m = r.w / 2, lados = [];
          for (let k = a; k <= b; k++) { const p = pts[Math.max(a, k - 1)], q = pts[Math.min(b, k + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * m, nz = (q[0] - p[0]) / l * m, h = ya + (yb - ya) * (k - a) / (b - a || 1); lados.push([[pts[k][0] + nx, h, pts[k][1] + nz], [pts[k][0] - nx, h, pts[k][1] - nz]]); }
          const sobe = (p, h) => [p[0], p[1] + h, p[2]];
          for (let k = 1; k < lados.length; k++) { quad2(ponte, lados[k - 1][0], lados[k][0], lados[k][1], lados[k - 1][1]); for (const e of [0, 1]) { const p = lados[k - 1][e], q = lados[k][e]; quad2(mureta, sobe(p, -.9), sobe(q, -.9), sobe(q, 1), sobe(p, 1)); } }
          i = b;
        }
      }
      for (const [l, cor] of [[ponte, '#8f8b84'], [mureta, '#eceae3']]) if (l.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); q.computeVertexNormals(); const o = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide })); pontes.push(o); partir(o); }
    }
  }
  function* aPaisagem() { // sítios, pasto, roças e os morros até o horizonte, para quem voa (paisagem.js)
    const c = chaoCidade.geometry; c.computeBoundingBox(); const { min, max } = c.boundingBox, solta = new THREE.Group(); solta.name = 'paisagem'; grupos.morros.add(solta);
    yield* paisagem({ por: (m, bate) => { obra(bate ? grupos.morros : solta).add(m); longe.push(m); }, perto: { x0: min.x, x1: max.x, z0: min.z, z1: max.z }, sup, alt, centro: CENTRO, RIO, mato, MATO, nuvem, acaso, aoRio, d, cidade, bairro, celular, anisotropia: renderer.capabilities.getMaxAnisotropy() });
  }
  function* asMatas() {
    { // as torres de telefonia, no alto do morro da direita
      const a = TORRES * Math.PI / 180, ferro = new THREE.MeshLambertMaterial({ color: '#a5877f' });
      for (const [k, h] of [[-7, 14], [-1, 27], [5, 24]]) { const x = CENTRO.x + Math.cos(a) * CRISTA_LESTE - Math.sin(a) * k, z = CENTRO.z + Math.sin(a) * CRISTA_LESTE + Math.cos(a) * k, t = new THREE.Mesh(new THREE.CylinderGeometry(.35, 1, h, 4), ferro); t.position.set(x, sup(x, z) + h / 2, z); obra(grupos.morros).add(t); longe.push(t); }
    }
    { // a mata da beira do rio (Street View, na saída da ponte): copas baixas dos dois lados da água, num desenho só
      const naRua = (x, z) => d.ruas.some(r => r.p.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = r.p[i - 1]; if ((ax < x - 20 && bx < x - 20) || (ax > x + 20 && bx > x + 20) || (az < z - 20 && bz < z - 20) || (az > z + 20 && bz > z + 20)) return false; const dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * k, z - az - dz * k) < r.w / 2 + 3.5; }));
      const copa = new THREE.IcosahedronGeometry(1, 1), pc = copa.attributes.position, lugares_ = [], naCasa = (x, z) => d.casas.some(p => Math.abs(p[0] - x) < 60 && Math.abs(p[1] - z) < 60 && dentroDe(Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), x, z));
      for (let i = 0; i < pc.count; i++) { const f = 1 + Math.sin(pc.getX(i) * 6.3) * Math.cos(pc.getZ(i) * 5.1 + pc.getY(i) * 4) * .16; pc.setXYZ(i, pc.getX(i) * f, pc.getY(i) * f, pc.getZ(i) * f); }
      copa.setAttribute('normal', new THREE.BufferAttribute(pc.array.slice(), 3)); copa.normalizeNormals();
      for (const r of d.rios) if (r.w > 10) for (let i = 1; i < r.p.length; i++) {
        const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], l = Math.hypot(bx - ax, bz - az);
        for (let t = 0; t < l; t += 4.5, yield) for (const lado of [-1, 1]) for (const fila of [0, 1]) {
          const f = lado * (r.w / 2 + 3 + fila * 5 + sorte() * 3), u = t + sorte() * 3, x = ax + (bx - ax) * u / l - (bz - az) / l * f, z = az + (bz - az) * u / l + (bx - ax) / l * f, longe = Math.hypot(x - CENTRO.x, z - CENTRO.z);
          if (longe < 45 || longe > 190 || sorte() < .2 || naRua(x, z) || naCasa(x, z)) continue;
          const q = 2.4 + sorte() * 2.2; lugares_.push([x, sup(x, z) + q * .7, z, q, sorte()]);
        }
      }
      const o = new THREE.Object3D(), VERDE = ['#5b7343', '#4f6b39', '#6c8150', '#47602f'];
      for (const fora of [false, true]) {
      const lista = lugares_.filter(p => Math.hypot(p[0] - CENTRO.x, p[2] - CENTRO.z) >= RAIO_FUNDO === fora), mata = new THREE.InstancedMesh(copa, new THREE.MeshLambertMaterial(), lista.length);
      lista.forEach(([x, y, z, q, k], i) => { o.position.set(x, y, z); o.rotation.y = k * 6; o.scale.set(q, q * (.85 + k * .4), q); o.updateMatrix(); mata.setMatrixAt(i, o.matrix); mata.setColorAt(i, new THREE.Color(VERDE[Math.floor(k * 4)])); });
      obra(grupos.morros).add(mata); if (fora) longe.push(mata);
      }
      // o mato do morro: copas onde o chão foi pintado de mato, e uma árvore solta aqui e ali no pasto
      const pes = [];
      for (let x = -320; x < 350; x += 6.5) for (let z = -315; z < 345; z += 6.5) {
        yield;
        const px = x + acaso(x, z + 2) * 6, pz = z + acaso(z, x + 7) * 6, m = mato(px, pz), solta = acaso(px, pz);
        if (m < MATO + .01 && solta > .025 || Math.abs(Math.hypot(px - CENTRO.x, pz - CENTRO.z) - 180) > 120 || oeste(px, pz).k > .5 && oeste(px, pz).d > CRISTA + 16 || aoRio(px, pz) < 9 || bairro.some(c => Math.abs(c.x - px) < 7 && Math.abs(c.z - pz) < 7) || cidade(px, pz) > .06) continue;
        pes.push([px, pz, 2.5 + acaso(pz, px) * 2.6, solta]);
      }
      const TONS = ['#54703a', '#486433', '#5f7b41', '#3f5a2f', '#688345'], ate = p => Math.hypot(p[0] - CENTRO.x, p[1] - CENTRO.z);
      const naMata = p => mato(p[0], p[1]) >= MATO + .01, cheia = copaCheia(), sozinha = arvoreDoPasto();
      for (const [forma, lista, fora] of [[copa, pes.filter(p => ate(p) < RAIO_FUNDO)], [cheia, pes.filter(p => ate(p) >= RAIO_FUNDO && ate(p) < 150 && naMata(p)), true], [cheia, pes.filter(p => ate(p) >= 150 && naMata(p)), true], [sozinha, pes.filter(p => ate(p) >= RAIO_FUNDO && !naMata(p)), true]]) { // as mais perto, arredondadas; na mata, de três moitas; soltas no pasto, com tronco
        const morro = new THREE.InstancedMesh(forma, new THREE.MeshLambertMaterial({ vertexColors: !!forma.attributes.color }), lista.length);
        lista.forEach(([x, z, q, k], i) => { o.position.set(x, sup(x, z) + (forma === sozinha ? -.2 : q * .45), z); o.rotation.set(forma.attributes.color ? 0 : k * 9, k * 4000, 0); if (forma === cheia && forma.attributes.color) q *= 1.12; o.scale.set(q, q * .9, q); o.updateMatrix(); morro.setMatrixAt(i, o.matrix); morro.setColorAt(i, new THREE.Color(TONS[Math.floor(k * 997) % 5])); });
        morro.name = 'mato do morro'; obra(grupos.morros).add(morro); if (fora) longe.push(morro);
      }
    }
  }
  largo.escurecer([...subir.pes, ...casaroes.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1.3, f: .55 }))]);
  refazerSombras();

  // ---------- o passeio: abre direto na praça; o personagem (sorteado na primeira vez, depois o salvo) se muda pelo botão 🧑 (painel.js) ----------
  aoMudar(() => { sol.castShadow = !!melhoria.sombras.value; refazerSombras(); });
  // cada pessoa na praça aparece só como o boneco do passeio (sala.js)
  const piso = (x, z) => { const e = subir.altura(x, z); if (e !== null && e !== undefined) return e; const a = LADEIRA.foi && melhoria.rosario.value ? noRosario.altura(x, z) : null, b = BARAO.foi && melhoria.centro.value ? ruaB.altura(x, z) : null; return a !== null && b !== null ? Math.max(a, b) /* na esquina da R. Floresta as duas folhas se sobrepõem: vale a de cima, a que se vê */ : a ?? b ?? largo.altura(x, z); };
  const aLuz = () => largo.rebater((x, z) => { const y = piso(x, z); return Number.isFinite(y) ? y : largo.altura(x, z); }); // a luz que o chão devolve às paredes (noite.js)
  // o cinema no coreto Elpídio dos Santos: projetor no meio e telão ao fundo, virado para a escada
  const CORETO = piso(elpidio.x, elpidio.y); // a altura do piso do coreto
  const cine = projetor(cena, area, renderer.domElement, {
    x: elpidio.x, z: elpidio.y, chao: CORETO, frente: [Math.cos(EIXO), Math.sin(EIXO)],
    assistindo: sim => assistir(sim), ir: (x, z) => eu.ir(x, z), avisar: f => eu.passarFilme(f),
    ocupar: sim => { // em pé, ninguém passa pelo telão nem pelo projetor; guardado, o coreto fica livre
      if (sim) largo.obstaculos.push(...cine.obstaculos); else for (const o of cine.obstaculos) largo.obstaculos.splice(largo.obstaculos.indexOf(o), 1);
      mudouChao(elpidio.x, elpidio.y, 5);
    },
    fixo: FILME, parou: refazerSombras, meuVideo: GRAVAR, // por enquanto, só para quem tem a chave do ?gravar
    eu: () => ({ id: eu.id, nome: id => { const p = eu.pessoas().find(q => q.id === id); return p && (p.nome || 'Um visitante'); }, onde: eu.posicao, sentado: eu.sentado, sentar: eu.sentar, outros: eu.pessoas().map(p => eu.onde(p.id)) }),
  });
  // a hora do dia: céu, lampiões, janelas acesas e, em dezembro, as luzes de Natal
  const RC = elpidio.raio, giroC = -EIXO, noCanto = (k, r) => { const a = EIXO + Math.PI / 8 + k * Math.PI / 4; return { x: elpidio.x + Math.cos(a) * r, z: elpidio.y + Math.sin(a) * r }; };
  const lanternas = Array.from({ length: 8 }, (_, k) => noCanto(k, RC * .91 + FORA)), igr = subir.igreja;
  const vida = lugares(largo, CENTRO, EIXO, FRENTE_IGREJA), { carrinho } = vida; // pombos, cachorro e pipoqueira (bichos.js)
  { // o jipe, ao pé da escadaria do Rosário, e o Fusca, encostado na guia da Padaria São Luiz: só aparecem com a rua deles montada (brinquedos.js)
    const [jx, jz] = noLargo(-20.5, -2), [ax, az] = noLargo(-30, -2), [fx, fz] = emBarao(97.1, 147.6), [bx, bz] = emBarao(97.1, 130);
    vida.jipe = { x: jx, z: jz, rumo: Math.atan2(ax - jx, az - jz), pronta: () => LADEIRA.foi && !!melhoria.rosario.value }; vida.fusca = { x: fx, z: fz, rumo: Math.atan2(bx - fx, bz - fz), pronta: () => BARAO.foi && !!melhoria.centro.value };
  }
  const daVida = [[carrinho, .85], [vida.cachorro, .55]].filter(([p]) => p).map(([p, r]) => ({ x: p.x, z: p.z, r }));
  const LONGE_VOO = 300; // o avião e o helicóptero voam para qualquer lado, até estes metros do coreto
  // em que eles batem fora da praça: as casas do miolo e do morro, as árvores, as torres e as pontes
  const doFundo = () => [...(grupos.miolo.visible ? grupos.miolo.children : []), ...(grupos.morros.visible ? grupos.morros.children.filter(o => o.name !== 'paisagem') : [])].map(o => [o, o.isInstancedMesh && o.name !== 'bairro' ? 'na árvore' : o.isInstancedMesh || o.name === 'miolo' ? 'na casa' : 'na torre']);
  const ruaPronta = dono => !dono || (dono === 1 ? LADEIRA.foi && !!melhoria.rosario.value : BARAO.foi && !!melhoria.centro.value);
  const voo = brinquedos(area, casca, { vagas: vida, livre: passa, cabe: (x, z) => !largo.barra(x, z) && largo.obstaculos.every(o => { const dx = x - o.x, dz = z - o.z, r = Math.max(.12, o.r - .2); return dx * dx + dz * dz > r * r; }) /* o carrinho é mais estreito que uma pessoa */, derrubar, fechado: (x, z) => naIgreja({ x, z }) && (PORTA[0] - x) * FRENTE_IGREJA.dentro[0] + (PORTA[1] - z) * FRENTE_IGREJA.dentro[1] > 1 /* da porta da Matriz para dentro */, estrada: ondeSeAnda /* o carrinho vai por todas as ruas montadas, até a igreja do Rosário */, bordas: subir.comEscada(bordas(ruaPronta)), ruaPronta, matriz: subir.igreja, alcance: LONGE_VOO, radio: () => cine, olhar: () => Math.atan2(controles.target.x - camera.position.x, controles.target.z - camera.position.z), agua: (x, z) => aoRio(x, z) < 0 && sup(x, z) < RIO + 1.1, naPraca: largo.naPraca, centro: CENTRO, limites: AREA, altura: (x, z) => piso(x, z), coreto: { x: elpidio.x, z: elpidio.y, raio: elpidio.raio, piso: CORETO, eixo: EIXO }, terreno: (x, z) => (LADEIRA.foi && cobre(x, z) > .5 ? noRosario.nivel(x, z) ?? morroR.fino(x, z) : BARAO.foi && ruaB.cobre(x, z) > .5 ? ruaB.fino(x, z) : aoRio(x, z) < 0 ? Math.max(sup(x, z), RIO + 1.1) : sup(x, z)), predios: () => [...solidos.map(o => [o, o === LADEIRA.igreja ? 'na igreja do Rosário' : 'no casarão']), [fachada, 'na igreja'], ...vizinhos.map(o => [o, 'na casa']), ...pontes.map(o => [o, 'na ponte']), ...doFundo()], coisas: () => ({ ...largo, telao: largo.obstaculos.includes(cine.obstaculos[1]) ? cine.obstaculos.slice(1) : [] }), olhos: () => OLHOS, eu: () => eu, teclas: { has: q => teclas.has(q) }, ligado: () => true,
    aproximar: d => { const era = camera.position.distanceTo(controles.target); abertura = null; desvio.set(0, 0, 0); passo.subVectors(camera.position, controles.target).setLength(d); camera.position.copy(controles.target).add(passo); return era; } });
  const corrida = argolas(cena, casca, { voo, centro: CENTRO, limites: AREA, chao: CORETO });
  largo.obstaculos.push(...voo.obstaculos, ...daVida);
  await avancar(.75, 'Acendendo os lampiões…');
  const luzesR = luzesDoRosario(noRosario, morroR.pe), luzesB = luzesDaBarao(ruaB), luzesD = luzesDaDomingues(ruaB), luzesG = luzesDaGioia(ruaB), luzesM = luzesDoCalcadao(ruaB);
  const ceu = noite({
    cena, area, renderer, ceu: { hemisferio, sol }, moverSol, filme: FILME, chao: (x, z) => noRosario.nivel(x, z) ?? ruaB.altura(x, z) ?? sup(x, z),
    minimo: (x, z) => x > 88 && cobre(x, z) ? .13 * cobre(x, z) ** 2 : Math.max(.14 * ruaB.cobre(x, z) * (1 - rampa(3, 14, ruaB.ateGuia(...daBarao(x, z)))), .2 * (1 - rampa(4, 24, atePasseio(x, z)))), // onde se anda nunca fica um breu: a luz espalhada de todos os lampiões e das casas
    lampioes: [...luzesR.lampioes, ...luzesB.lampioes, ...luzesD.lampioes, ...luzesG.lampioes, ...luzesM.lampioes, ...(carrinho ? [{ x: carrinho.x, z: carrinho.z, r: 5, f: .7 }] : []), ...largo.postes.map(([x, , z]) => ({ x, z, r: 7.5, f: .62 })), ...largo.altos.map(([x, , z]) => ({ x, z, r: 12, f: .6 })), { ...largo.monumento, r: 6, f: .5 }, { x: elpidio.x, z: elpidio.y, r: 7.5, f: 1 }, ...lanternas.map(l => ({ ...l, r: 6, f: .6 })), // o coreto: a luz do forro e as oito lanternas
      ...[-9, -3, 3, 9].flatMap(l => [2, 8].map(k => { const [x, z] = igr.fora(igr.F + k, l); return { x, z, r: 9, f: .5 }; })), // a escadaria da Matriz
      ...casaroes.plantas.map(p => ({ x: p.x + p.fx * (p.D / 2 + 2), z: p.z + p.fz * (p.D / 2 + 2), r: Math.max(8, p.L * .7), f: .5 })),
      ...[...Array(5)].map((_, k) => { const [x, z] = igr.fora(igr.F + 14, k * 7 - 14); return { x, z, r: 11, f: .45 }; })], // o largo na frente da escadaria // a luz da rua na frente das casas
    pontos: [...luzesR.pontos, ...luzesB.pontos, ...luzesD.pontos, ...luzesG.pontos, ...luzesM.pontos, ...(carrinho ? [{ x: carrinho.x, y: piso(carrinho.x, carrinho.z) + 1.75, z: carrinho.z, tam: 1.7 }] : []), ...largo.postes.flatMap(([x, y, z, g]) => [-LANTERNA.lado, LANTERNA.lado].map(k => ({ x: x + Math.cos(g) * k, y: y + LANTERNA.y, z: z - Math.sin(g) * k, tam: 2.2 }))),
      ...largo.altos.flatMap(([x, y, z, g]) => [-.6, .6].map(k => ({ x: x + Math.cos(g) * k, y: y + 6.6, z: z - Math.sin(g) * k, tam: 3 }))),
      ...lanternas.map(l => ({ ...l, y: CORETO + 3.24, tam: 3 })), { x: elpidio.x, y: CORETO + 3.8, z: elpidio.y, tam: 3 }],
    // a luz só sobe até o alto na fachada e nas torres; na nave ela para no meio da parede, e o telhado fica no escuro
    igreja: { alto: (x, z) => { if (naIgrejaDoRosario(x, z)) return morroR.pe + (doLargo(x, z)[0] < 4.5 ? 27 : 19); const [k, lz] = igr.local(x, z), T = 4.1 / 19 * igr.W + 1.4; return subir.alturaIgreja + (k > igr.F - .8 || k > igr.F - T && Math.abs(lz) > igr.W / 2 - T ? 14 : 3); }, dentro: (x, z) => { if (naIgrejaDoRosario(x, z)) return .4; const [k, lz] = igr.local(x, z); return k > -igr.F - 1 && k < igr.F + 3 && Math.abs(lz) < igr.W / 2 + 1.5; } },
    natal: (por, cores, branco) => {
      const v3 = new THREE.Vector3(), F = matriz.comp / 2 + .45; fachada.updateMatrixWorld(true);
      // os seis mastros vermelhos, onde chegam os cordões da Matriz: na rua, encostados na guia da praça; cada um desvia do que já está ali
      const { a: sul, c: norte, dentro: pra } = FRENTE_IGREJA, mastros = [], ALTO = 4.6;
      for (let i = 0; i < 6; i++) {
        let melhor = null;
        for (let k = -8; k <= 8; k++) { const t = .1 + i * .16 + k * .008; let x = sul[0] + (norte[0] - sul[0]) * t, z = sul[1] + (norte[1] - sul[1]) * t, passos = 0; while (passos++ < 80 && largo.naPraca(x, z)) { x -= pra[0] * .1; z -= pra[1] * .1; } x -= pra[0] * .3; z -= pra[1] * .3;
          const livre = Math.min(1.2, ...largo.obstaculos.map(o => Math.hypot(o.x - x, o.z - z) - (o.r || 0)).filter(Number.isFinite)) - Math.abs(k) * .02; if (!melhor || livre > melhor[0]) melhor = [livre, x, z]; }
        mastros.push([melhor[1], piso(melhor[1], melhor[2]), melhor[2], ALTO]);
      }
      const paus = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .06, ALTO, 8).translate(0, ALTO / 2, 0), new THREE.MeshLambertMaterial({ color: '#c8371f' }), mastros.length), lugar = new THREE.Matrix4();
      mastros.forEach(([x, y, z], i) => paus.setMatrixAt(i, lugar.makeTranslation(x, y, z)));
      paus.name = 'mastros'; paus.castShadow = true; const pes = mastros.map(([x, , z]) => ({ x, z, r: .12 }));
      const fios = enfeitar(por, cores, branco, {
        coreto: { x: elpidio.x, z: elpidio.y, y: CORETO, R: RC, giro: giroC }, postes: largo.postes, arvores: largo.arvores.filter(a => Math.hypot(a.x - CENTRO.x, a.z - CENTRO.z) < 60), tufos: largo.tufos.filter(a => Math.hypot(a.x - CENTRO.x, a.z - CENTRO.z) < 60), mastros,
        matriz: (y, l) => fachada.localToWorld(v3.set(F, y, l)).toArray(),
      });
      return { fios, mastros: paus, mudou: sim => { // com as luzes apagadas não há mastro: não se vê, não faz sombra e ninguém esbarra
        for (const o of pes) { const i = largo.obstaculos.indexOf(o); if (sim && i < 0) largo.obstaculos.push(o); else if (!sim && i >= 0) largo.obstaculos.splice(i, 1); mudouChao(o.x, o.z, 1); }
        refazerSombras();
      } };
    },
  });
  // de um lado da escadaria da Matriz, a câmera da exposição de fotos; do outro, a régua com o nível do rio. As duas abrem o círculo em volta do boneco
  const roda = circulo(cena, area, renderer, { eu: () => eu }), expo = exposicao(cena, area, { chao: piso, circulo: roda }), regua = rio(cena, area, { chao: piso, circulo: roda }), noCoreto = agenda(area, { onde: { x: elpidio.x, z: elpidio.y }, dentro: cine.perto, circulo: roda }), pontos = [expo, regua, noCoreto];
  for (const q of pontos) q.botao.addEventListener('click', () => abrirPonto(q));
  largo.obstaculos.push(...expo.obstaculos, ...regua.obstaculos);
  clicaveis.push(cine.grupo, expo.grupo, regua.grupo);
  const eu = passeio(cena, { chao: piso, obstaculos: largo.obstaculos, bloqueio: largo.barra }, guardado() || sortear(), () => { ui.listar(); papo.listar(); },
    (id, n, texto, privado) => { if (n === GESTO + GIRO) { const g = gigantes?.dentro && ['joao', 'maria'].find(q => eu.donoDe(q) === id); if (g) gigantes.girar(g, true); return; } if (n >= GESTO) { if (!ui.mudo(id)) eu.gesto(id, n - GESTO); return; } if (!ui.mudo(id) && (texto || FRASES[n])) papo.falou(id, n, texto, privado); }, cine);
  let caderno = null; // caderninho.js
  const papo = conversa(area, nomes, { topo: eu.topo, dizer: (...a) => { caderno?.fez('fala'); return eu.dizer(...a); }, falando: eu.falando, nome: id => (id === null ? eu.perfil.nome : eu.pessoas().find(p => p.id === id)?.nome), doca: casca, sozinho: () => ui.chamar(), pessoas: eu.pessoas, segredo: (...a) => { caderno?.fez('fala'); return eu.segredo(...a); }, denunciar: eu.denunciar });
  const vento = veloz(cena, camera);
  const naRua = corridaDeRua(cena, casca, { voo, eu, altura: (x, z) => piso(x, z), ruas: () => (BARAO.foi ? Promise.resolve() : melhoria.centro.value ? baraoPronta : null), chegarPerto: () => { livreCam.soltar(false); cine.sair(); return paradas.find(q => q.foto === 'carro').por(); } }); eu.aoCorrer = naRua.receber;
  let editando = false;
  const ui = painel(area, nomes, eu, { editando: sim => editar(sim), entrou: () => eu.entrar(), doca: casca, privado: id => papo.com(id), denunciar: id => papo.denunciar(id) }); opcaoXerife(casca, () => eu.xerife()); casca.opcao('info', 'Dados do mapa', 'De onde vieram as ruas e as casas', mostrarCreditos); if (GRAVAR) painelDeMelhorias(casca);
  eu.mostrar(true);
  const morros = fundo({ renderer, cena, centro: new THREE.Vector3(CENTRO.x, PLANO, CENTRO.z), longe, ceu: ceu.astros, luzes: [hemisferio, sol] });
  let animais = { outros: [], quadro() {} }, bichada = null, gigantes = null, horaDaFita = 5; // os bichos, a pipoqueira e os bonecões entram depois; no filme, o relógio dos bonecões é o da gravação
  const jogoPipoca = pipoca(casca, { carrinho, aves: () => (melhoria.bichos.value && animais.pipoca) || null, eu: { posicao: eu.posicao, giro: () => eu.grupo.rotation.y, jogar: () => eu.gesto(null, 0) } });
  const jogoSaci = caca(casca, { casa: vida.saci, centro: CENTRO, coreto: { x: elpidio.x, z: elpidio.y, raio: elpidio.raio }, livre: passa, chao: piso, eu: () => eu, pode: () => !!melhoria.bichos.value, ocupado: () => voo.dentro || jogoPipoca.jogando });
  const naPraca = () => [eu.posicao, ...eu.pessoas().map(p => eu.onde(p.id)).filter(Boolean)];
  const osBichos = () => {
    const antesDeles = new Set(cena.children); animais = bichos(cena, largo, CENTRO, vida, { boneco, chao: piso, noite: () => ceu.noite, gigantes: () => (gigantes?.dentro ? gigantes.onde : []), gente: naPraca });
    jogoSaci.montar(cena, boneco); bichada = { tudo: cena.children.filter(o => !antesDeles.has(o)), dentro: true }; for (const o of bichada.tudo) cena.remove(o); bichada.dentro = false; return bichada.tudo;
  };
  const mostrarBichos = () => { if (foco) return; // desligados, não aparecem, não se mexem e ninguém esbarra neles
    const sim = !!melhoria.bichos.value, ha = largo.obstaculos.includes(daVida[0]);
    if (daVida.length && sim !== ha) { for (const o of daVida) { if (sim) largo.obstaculos.push(o); else largo.obstaculos.splice(largo.obstaculos.indexOf(o), 1); mudouChao(o.x, o.z, 1); } }
    if (!bichada || bichada.dentro === sim) return; bichada.dentro = sim;
    if (sim) cena.add(...bichada.tudo); else for (const o of bichada.tudo) cena.remove(o);
  };
  // João Paulino e Maria Angu, com a chave só deles: ficam mesmo quando os bichos saem para o aparelho dar conta
  const osBonecoes = () => {
    gigantes = bonecoes(cena, CENTRO, { chao: piso, naPraca: largo.naPraca, tapa: (vx, vz) => { if (!voo.dentro && !souXerife()) { eu.tapa(vx, vz); caderno?.fez('tapa'); } } /* de xerife, ninguém o derruba */, gente: naPraca, ...(FILME && { relogio: () => horaDaFita }) });
    gigantes.moveis = MOVEIS.splice(0); gigantes.dentro = false; for (const { grupo } of gigantes.outros) cena.remove(grupo); return gigantes.outros.map(o => o.grupo);
  };
  const mostrarBonecoes = () => {
    const sim = !!melhoria.bonecoes.value && !foco; if (!gigantes || gigantes.dentro === sim) return; gigantes.dentro = sim;
    if (sim) { for (const { grupo } of gigantes.outros) cena.add(grupo); MOVEIS.push(...gigantes.moveis); } else { for (const { grupo } of gigantes.outros) cena.remove(grupo); MOVEIS.splice(0); }
  };
  // ser um deles: a câmera sobe e se afasta, para caber o bonecão
  const serGigante = gigante(area, casca, { irAoAviao: vida.aviao && (() => cartoes.find(l => l.foto.includes('/aviao.')).ir()) /* sem aviãozinho não há desafio */, eu: () => eu, bonecoes: () => (gigantes?.dentro ? gigantes : null), girar: () => eu.dizer(GESTO + GIRO),
    livre: () => !eu.sentado && !eu.voando && !voo.dentro && !cine.vendo && !editando,
    entrou() { teclas.clear(); roda.fechar(); if (livreCam.solta) livreCam.soltar(false); abertura = null; const d = camera.position.distanceTo(controles.target); if (d < 10) camera.position.sub(controles.target).setLength(10).add(controles.target); }, saiu() {} });
  // ---------- o que se monta com a praça já aberta, na ordem; chave: só se a melhoria estiver ligada; suja: muda o que se pinta no chão ----------
  function* aLadeira() { // do pé para o alto: o chão e as casas, e depois a igreja
    const onde = obra(grupos.rosario), feita = yield* ladeira({ onde, morro: morroR, passeio: noRosario, aniso: renderer.capabilities.getMaxAnisotropy(), celular, sol, rumoSol }), igreja_ = yield* igrejaDoRosario(morroR.pe); onde.add(igreja_, guias(1, PLANO));
    clicaveis.push(...feita.alvos, igreja_); solidos.push(...feita.solidos, igreja_); largo.obstaculos.push(...feita.obstaculos); LADEIRA.obra = feita; LADEIRA.igreja = igreja_; for (const c of feita.plantas) montadas.push({ x: c.x, z: c.z, r: Math.hypot(c.L, c.D) / 2 });
  }
  const rosarioPronto = new Promise(ok => { LADEIRA.pronta = () => { if (LADEIRA.foi || !LADEIRA.obra) return; LADEIRA.foi = true; for (const p of AREAS_DO_ROSARIO) ampliar(p); ok(); }; });
  function* aBarao() {
    obra(grupos.centro).add(guias(2, PLANO), pisoDosRebaixos(2, ruaB.chao)); yield;
    const feita = yield* barao({ onde: obra(grupos.centro), rua: ruaB, aniso: renderer.capabilities.getMaxAnisotropy(), celular, sol, rumoSol });
    const outra = yield* domingues({ onde: obra(grupos.centro), rua: ruaB, aniso: renderer.capabilities.getMaxAnisotropy(), celular }), subida = yield* gioia({ onde: obra(grupos.centro), rua: ruaB, aniso: renderer.capabilities.getMaxAnisotropy(), celular }), passeio = yield* calcadao({ onde: obra(grupos.centro), rua: ruaB, aniso: renderer.capabilities.getMaxAnisotropy(), celular, sol, rumoSol }), daBaraoSo = feita.longe; // a R. Cel. Domingues de Castro, até os quatro cantos
    for (const q of ['alvos', 'solidos', 'obstaculos', 'plantas']) feita[q].push(...outra[q], ...subida[q], ...passeio[q]); feita.longe = c => { daBaraoSo(c); outra.longe(c); subida.longe(c); passeio.longe(c); }; feita.outraMata = passeio.mata; feita.bancos = passeio.bancos;
    clicaveis.push(...feita.alvos); solidos.push(...feita.solidos); largo.obstaculos.push(...feita.obstaculos); BARAO.obra = feita; for (const c of feita.plantas) montadas.push({ x: c.x, z: c.z, r: Math.hypot(c.L, c.D) / 2 });
  }
  const baraoPronta = new Promise(ok => { BARAO.pronta = () => { if (BARAO.foi || !BARAO.obra) return; BARAO.foi = true; for (const p of [...AREAS_DA_BARAO, ...AREAS_DA_DOMINGUES, ...AREAS_DA_GIOIA, ...AREAS_DO_CALCADAO]) ampliar(p); ok(); }; });
  const chaoPintado = { nome: 'chão', faz: () => chaoCidade.userData.pintar() };
  // correndo, o aparelho trabalha só para a pista: ela é montada antes de tudo, o resto espera a chegada, e o que não se vê da rua sai do desenho
  let foco = false; const DA_PISTA = ['brinquedos', 'R. Barão do Paraitinga'], podeAgora = q => !foco || DA_PISTA.includes(q.nome), FORA_DA_PISTA = ['miolo', 'morros'], seVe = n => !!melhoria[n].value && !(foco && FORA_DA_PISTA.includes(n));
  const TAREFAS = [
    ...(devagar ? [{ nome: 'chão de longe', faz: () => chaoCidade.userData.pintar(512) }, { nome: 'casarões', ate: 110, faz: osCasaroes }] : []), // ate: até onde a névoa recua quando fica pronta
    { nome: 'brinquedos', *faz() { const antes = new Set(cena.children); voo.montar(cena); for (const o of cena.children) if (!antes.has(o)) { novas.push([o, o.visible]); o.visible = false; } } }, // sem chave: aparecem em qualquer aparelho, e logo
    { nome: 'casas vizinhas', suja: true, ate: 520, faz: vizinhas }, { nome: 'ladeira do Rosário', chave: 'rosario', faz: aLadeira, depois: () => LADEIRA.pronta() }, { nome: 'R. Barão do Paraitinga', chave: 'centro', faz: aBarao, depois: () => BARAO.pronta() }, { nome: 'rio', faz: oRio },
    { nome: 'luz do chão', *faz() { largo.escurecer(outras.map(r => ({ p: planta(r.x, r.z, r.ux, r.uz, r.L, r.D), vai: 1.2, f: .5 }))); yield; yield* aLuz(); } },
    { nome: 'bonecões', chave: 'bonecoes', *faz() { for (const o of osBonecoes()) novas.push([o, null]); } },
    { nome: 'bichos', chave: 'bichos', *faz() { for (const o of osBichos()) novas.push([o, null]); } }, // null: eles mesmos cuidam de aparecer
    { nome: 'bairro', chave: 'morros', suja: true, faz: oBairro }, { nome: 'miolo', chave: 'miolo', suja: true, faz: oMiolo }, chaoPintado, { nome: 'matas', chave: 'morros', faz: asMatas }, { nome: 'paisagem', chave: 'morros', faz: aPaisagem },
  ];
  const feitas = new Set(); let trabalhando = false, aberta_ = false, vindo = false; // vindo: os bonecos novos estão baixando
  const pedirCorpos = () => { vindo = true; return baixarCorpos().finally(() => { vindo = false; }); };
  const respirar = () => new Promise(ok => { const t = setTimeout(ok, 200); requestAnimationFrame(() => { clearTimeout(t); setTimeout(ok); }); }); // deixa sair um quadro
  // o mapa de por onde se anda, adiantado nas folgas, um pouquinho por quadro
  const caminhos = async () => { const g = adiantarCaminhos(); for (let fim = false; !fim;) { await respirar(); if (foco) { await new Promise(ok => setTimeout(ok, 500)); continue; } const a = performance.now(); do fim = g.next().done; while (!fim && performance.now() - a < 3); } };
  async function trabalhar() {
    if (trabalhando) return; trabalhando = true; const gastou = {};
    for (let t; (t = TAREFAS.find(q => !feitas.has(q) && podeAgora(q) && (!q.chave || melhoria[q.chave].value)));) {
      feitas.add(t);
      try {
        const g = t.meio ||= t.faz(), querem = () => podeAgora(t) && (!t.chave || melhoria[t.chave].value); let gasto = 0;
        for (let fim = false; !fim && querem();) { const a = performance.now(); do fim = g.next().done; while (!fim && (FILME || performance.now() - a < 7)); if (fim) t.meio = null; gasto += performance.now() - a; if (!FILME) await respirar(); }
        if (t.chave) gastou[t.chave] = (gastou[t.chave] || 0) + gasto;
        if (t.meio) { feitas.delete(t); continue; } // o automático desligou no meio da montagem: se voltar, continua de onde parou
        for (const [o, v] of novas.splice(0)) { if (!FILME) { await renderer.compileAsync(o, camera, cena).catch(() => {}); await respirar(); } if (v !== null) o.visible = v; }
      } catch (e) { t.meio = null; console.error(t.nome, e); novas.length = 0; } // uma parte que falhe não derruba a praça
      if (t.ate) veu.quer = Math.max(veu.quer, t.ate);
      t.depois?.(); if (t.suja) feitas.delete(chaoPintado); if (t.chave === 'bichos') mostrarBichos(); if (t.chave === 'bonecoes') mostrarBonecoes(); morros.juntar(); ceu.refazer(); refazerSombras();
    }
    for (const [n, ms] of Object.entries(gastou)) if (!FILME) anotarPeso('montar', n, ms);
    trabalhando = false;
  }
  aoMudar(() => {
    for (const n in grupos) if (grupos[n].visible !== seVe(n)) { grupos[n].visible = seVe(n); morros.juntar(); refazerSombras(); } mostrarBichos(); mostrarBonecoes();
    if (aberta_) { trabalhar(); if (melhoria.bonecos.value) pedirCorpos(); }
  });

  function focarNaPista(sim) {
    foco = sim; if (bichada?.dentro) for (const o of bichada.tudo) { if (sim) cena.remove(o); else cena.add(o); }
    for (const n of FORA_DA_PISTA) grupos[n].visible = seVe(n); morros.juntar(); mostrarBonecoes(); refazerSombras(); if (!sim) { mostrarBichos(); if (aberta_) trabalhar(); } else if (aberta_) trabalhar();
  }
  // a foto sai logo depois de um quadro desenhado (antes disso a imagem ainda não existe, depois já foi embora)
  let revelar = null, mini = null;
  let pronta = null; // a foto ultrarrealista espera um quadro com tudo no lugar, e leva uma cópia da câmera
  const fotografou = () => {
    if (pronta) { const c = camera.clone(); c.updateMatrixWorld(); pronta(c); pronta = null; }
    video?.anotar(antes, cena.fog.far); if (mini) { mini(miudo()); mini = null; } if (!revelar) return; const d = renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = d.width; c.height = d.height;
    ceu.pintar(g, c.width, c.height); g.drawImage(d, 0, 0);
    assinar(g, c); revelar(c); revelar = null;
  };
  // a foto pequena das cenas guardadas (camera-livre.js), 16 por 10, tirada do meio do quadro
  const miudo = () => {
    const d = renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 224; c.height = 140; ceu.pintar(g, 224, 140);
    const k = Math.min(d.width / 224, d.height / 140); g.drawImage(d, (d.width - 224 * k) / 2, (d.height - 140 * k) / 2, 224 * k, 140 * k, 0, 0, 224, 140); return c.toDataURL('image/jpeg', .72);
  };
  const miniatura = async () => { const filme = await Promise.race([cine.cena(), new Promise(ok => setTimeout(ok, 400, null))]); return new Promise(ok => { cine.posar(filme); mini = f => { cine.posar(null); ok(f); }; }); };
  const assinar = (g, c) => {
    const px = Math.max(13, Math.round(Math.min(c.width, c.height) * .026)); g.font = `700 ${px}px ${getComputedStyle(area).fontFamily}`; g.textAlign = 'right'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = px * .5;
    g.fillText('São Luiz do Paraitinga · 3d.slparaitinga.com', c.width - px, c.height - px);
  };
  const { foto } = gestos(area, { fazer: n => { if (eu.gigante) { serGigante.rodar(); return; } eu.gesto(null, n); eu.dizer(GESTO + n); }, doca: casca, fotografar: async () => {
    // com o vídeo na tela, no computador: a cena exata, se a pessoa autorizar; senão, a imagem mais próxima que o YouTube oferece
    if (cine.naTela && podeCapturar()) { const c = await capturar(area); if (c) { assinar(c.getContext('2d'), c); return c; } }
    const cena = await cine.cena(); return new Promise(ok => { cine.posar(cena); revelar = tela => { cine.posar(null); ok(tela); }; });
  }, ultra: async (andamento, parou) => { // ultra.js; o jogo fica parado enquanto a foto se revela
    andamento(0, 'Preparando a foto…'); const modulo = await import('./ultra.js'); if (!modulo.podeUltra(renderer)) throw new Error('sem somas na placa');
    const imagem = await cine.cena(); let c = null, comoEra = () => {};
    try {
      cine.posar(imagem); eu.marcas(false); const olho = await new Promise(ok => { pronta = ok; }); // daqui em diante, nenhum quadro do jogo
      renderer.setAnimationLoop(null); posando = true; teclas.clear(); comoEra = tudoNaFoto(); todosVistos();
      const r = area.getBoundingClientRect();
      c = await modulo.revelar({
        renderer, cena, camera: olho, sol, hemisferio, apontar, rumoSol, gente: () => sombraDeGente(eu.posicao), ceu: { astros: ceu.astros, pintar: ceu.pintar }, mata: largo.mata, pessoas: cena.children.filter(o => o.isGroup && fazemSombra(o)),
        dentro: !!dentro?.naNave(olho.position.x, olho.position.y, olho.position.z), lente: especiais.quadro, celular: matchMedia('(pointer: coarse)').matches || r.width < 700, razao: r.width / r.height, noite: ceu.noite, andamento, parou,
      });
      if (c) assinar(c.getContext('2d'), c);
    } finally {
      cine.posar(null); eu.marcas(!livreCam.solta); pronta = null;
      if (posando) { comoEra(); posando = false; ampliado = 1; renderer.setPixelRatio(ESCALAS[nivel]); medir(); refazerSombras(); ceu.refazer(); antes = performance.now(); somaDt = quadros = 0; renderer.setAnimationLoop(t => quadro(t)); }
    }
    return c;
  } });
  let posando = false;
  area.querySelector('.vista-topo').prepend(cine.som);

  // ---------- dentro da Matriz: chegando perto da porta, o interior é baixado (igreja-dentro.js) e a porta abre ----------
  const ig = subir.igreja, PORTA = ig.fora(ig.F + 1.5, 0);
  let dentro = null, baixando = null, porta = 0, aberta = null;
  const aviso = novo('div', 'vista-aviso-igreja', area), avisoTexto = novo('span', '', aviso), avisoBarra = novo('progress', 'carga', aviso); avisoBarra.max = 1; aviso.setAttribute('role', 'status'); aviso.hidden = true;
  const avisar = (v, t) => { aviso.hidden = false; avisoBarra.value = v; avisoTexto.textContent = t; return respirar(); };
  const naIgreja = p => { const [k, lz] = ig.local(p.x, p.z); return k < ig.F && k > -ig.F && Math.abs(lz) < ig.W / 2; };
  const pertoDaPorta = p => Math.hypot(p.x - PORTA[0], p.z - PORTA[1]) < 7 || naIgreja(p);
  let montandoDentro = false;
  function baixar() { // o segundo carregamento
    montandoDentro = true;
    return baixando = (async () => {
      await avisar(.1, 'Abrindo a porta da Matriz…'); const { montarInterior } = await import('./igreja-dentro.js');
      await avisar(.45, 'Acendendo as velas…'); const pronto = montarInterior(ig, escalaIgreja(matriz.nome));
      await avisar(.75, 'Arrumando os bancos…'); await renderer.compileAsync(pronto.grupo, camera, cena).catch(() => {});
      dentro = pronto; cena.add(dentro.grupo); ig.abrir(dentro.altura); ampliar(dentro.area); caminhos(); await avisar(1, 'Pode entrar!');
    })().catch(erro => { console.error(erro); setTimeout(() => { baixando = null; }, 4000); }).finally(() => { aviso.hidden = true; montandoDentro = false; });
  }
  function igrejaQuadro(dt) {
    const gente = [eu.posicao, ...eu.pessoas().map(p => eu.onde(p.id)).filter(Boolean)];
    const alguem = gente.some(pertoDaPorta) || (livreCam.solta && camera.position.y < ig.adro + 9 && pertoDaPorta(camera.position)); // a câmera livre também abre a porta, para a cena passar por ela
    if (!dentro && !baixando && (alguem || Math.hypot(eu.posicao.x - PORTA[0], eu.posicao.z - PORTA[1]) < 14)) baixar();
    if (!dentro) return;
    // a porta abre devagar com alguém perto ou lá dentro, e fecha quando todos saem
    const quer = alguem ? 1 : 0;
    if (porta !== quer) { porta = quer > porta ? Math.min(1, porta + dt * .9) : Math.max(0, porta - dt * .9); fachada.userData.porta(porta * porta * (3 - 2 * porta)); }
    if (aberta !== porta > .7) { aberta = porta > .7; dentro.abrir(aberta); mudouChao(...ig.fora(ig.F, 0), ig.W / 2); } // o caminho passa (ou não) pela porta
    dentro.grupo.visible = Math.hypot(eu.posicao.x - ig.x, eu.posicao.z - ig.z) < 90 || livreCam.solta;
  }

  // toque sem arrastar: o boneco vai até lá
  const abrirPonto = q => { teclas.clear(); cine.sair(); if (abertura) abertura.t = 7; /* a câmera ainda descia: chega já, senão um painel fica no caminho dela */ if (eu.movendo) eu.pular(eu.posicao.x, eu.posicao.z, eu.rumo); q.abrir(distancia); }; // o boneco para onde está
  const pontoDe = o => { for (; o; o = o.parent) { const q = pontos.find(k => k.grupo === o); if (q) return q; } return null; };
  let apertou = null;
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 2 && !cine.vendo && !editando && !roda.aberta) livreCam.soltar(true); // arrastar com o botão direito já solta a câmera
    apertou = e.isPrimary ? [e.clientX, e.clientY] : null;
  });
  renderer.domElement.addEventListener('pointerup', e => {
    if (editando || e.button !== 0 || !apertou || Math.hypot(e.clientX - apertou[0], e.clientY - apertou[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect(), mira = new THREE.Raycaster();
    mira.setFromCamera(endireitar(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera), camera);
    if (roda.aberta) { roda.tocar(mira.ray); return; }
    if (livreCam.solta) { if (livreCam.mostrar()) return; if (!livreCam.levando) { focar(mira); return; } }
    // com a câmera livre, ela pode estar de um lado da porta e o boneco do outro: a igreja de fora também tapa
    const livre = livreCam.solta, laDentro = dentro && (naIgreja(eu.posicao) || livre);
    const [toque] = mira.intersectObjects([...clicaveis, largo.chao, chaoCidade, ...(laDentro ? [dentro.grupo] : []), ...(livre ? [fachada] : [])], true);
    if (voo.dentro) return; // no aviãozinho não se anda
    const banco = acharBanco(mira.ray, toque ? toque.distance + .5 : 300, [...largo.bancos, ...(laDentro ? dentro.bancos : []), ...(BARAO.foi && melhoria.centro.value ? BARAO.obra.bancos : [])]);
    if (eu.gigante) { if (toque) eu.ir(toque.point.x, toque.point.z); } // bonecão não senta nem liga o telão
    else if (banco) eu.sentar(banco.b, banco.u);
    else if (toque && cine.eh(toque.object)) { if (cine.perto(eu.posicao) && !livre) cine.abrir(); else eu.ir(...cine.diante); }
    else if (toque && pontoDe(toque.object)) { const q = pontoDe(toque.object); if (q.perto(eu.posicao) && !livre) abrirPonto(q); else eu.ir(...q.diante); }
    else if (toque) eu.ir(toque.point.x, toque.point.z);
  });
  renderer.domElement.addEventListener('pointermove', e => { // no círculo, a peça embaixo do mouse cresce um pouco
    if (!roda.aberta || e.pointerType !== 'mouse') return;
    const r = renderer.domElement.getBoundingClientRect(), mira = new THREE.Raycaster();
    mira.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); roda.passarPor(mira.ray);
  });
  // câmera livre: o toque escolhe em volta do que ela gira (o boneco, uma árvore, uma fachada, o coreto, o chão)
  function focar(mira) {
    const raio = mira.ray, ponto = new THREE.Vector3(), bola = new THREE.Sphere(); let melhor = null, limite = Infinity;
    const [toque] = mira.intersectObjects([...clicaveis, ...solidos, largo.chao, chaoCidade, ...(dentro && dentro.grupo.visible ? [dentro.grupo] : [])], true);
    if (toque) { limite = toque.distance; melhor = toque.point.clone(); }
    const testar = (x, y, z, r, alvo) => { if (raio.intersectSphere(bola.set(ponto.set(x, y, z), r), ponto) && ponto.distanceTo(raio.origin) < limite) { limite = ponto.distanceTo(raio.origin); melhor = alvo; } };
    for (const t of largo.tufos) { const a = largo.arvores[t.arvore - 1]; testar(t.x, t.y, t.z, t.r * .85, new THREE.Vector3(a.x, t.y, a.z)); }
    testar(eu.posicao.x, eu.posicao.y + 1, eu.posicao.z, .8, peito());
    if (melhor) livreCam.mirar(melhor);
  }
  // o toque pegou num banco? olha onde o raio passa na altura do assento e na do encosto; o mais perto antes de limite
  function acharBanco(raio, limite, bancos) {
    const { origin: o, direction: d } = raio; let melhor = null;
    if (Math.abs(d.y) < 1e-4) return null;
    for (const b of bancos) for (const alto of [b.y + .02, b.y + .4]) {
      const t = (alto - o.y) / d.y; if (t <= 0 || t >= limite) continue;
      const px = o.x + d.x * t - b.c[0], pz = o.z + d.z * t - b.c[1];
      const u = px * b.eixo[0] + pz * b.eixo[1], f = px * b.frente[0] + pz * b.frente[1];
      if (Math.abs(u) <= b.meia + .05 && f > -.45 && f < .3) { limite = t; melhor = { b, u }; }
    }
    return melhor;
  }

  // ---------- câmera: atrás do boneco, dá para girar e aproximar em volta dele ----------
  const controles = new OrbitControls(camera, renderer.domElement);
  Object.assign(controles, { enableDamping: true, dampingFactor: .08, minDistance: 3.5, maxDistance: 140, enablePan: false, screenSpacePanning: false, maxPolarAngle: 118 * Math.PI / 180 }); // passa do horizontal: dá para olhar para o alto
  // arrastar de lado (Shift ou botão direito; dois dedos no celular): a câmera desliza rente ao chão e fica a essa distância do boneco (desvio) até ele andar
  const desvio = new THREE.Vector3(), mirava = new THREE.Vector3(), atualizar = controles.update;
  controles.update = dt => { mirava.copy(controles.target); const mudou = atualizar(dt); if (controles.enablePan) desvio.add(controles.target).sub(mirava); return mudou; };
  let OLHOS = 1.5; // a câmera mira a altura do peito do boneco
  // abre com o boneco virado para a Matriz e a câmera atrás dele, mais afastada (vê-se a igreja de frente)
  const paraIgreja = Math.atan2(PORTA[0] - eu.posicao.x, PORTA[1] - eu.posicao.z);
  eu.olhar(paraIgreja); eu.grupo.rotation.y = paraIgreja;
  const fora = new THREE.Vector3(-Math.sin(paraIgreja), 0, -Math.cos(paraIgreja)).setY(.1).normalize(); // quase na horizontal: vê-se a Matriz de frente, não só o chão
  controles.target.copy(eu.posicao).setY(eu.posicao.y + OLHOS);
  camera.position.copy(controles.target).addScaledVector(fora, 15);
  // abertura: o jogo começa do alto e de longe, atrás do boneco, olhando a Matriz, e a câmera desce devagar até atrás dele.
  // Mexeu (toque, clique, roda, tecla): a descida acelera para não atrapalhar
  const atras = new THREE.Vector3(-Math.sin(paraIgreja), .2, -Math.cos(paraIgreja)).normalize(), FINAL = 9; // onde a câmera termina
  let abertura = FILME ? null : { t: 0, pressa: 1, alvo: new THREE.Vector3(PORTA[0], eu.posicao.y + 8, PORTA[1]),
    olho: eu.posicao.clone().add(new THREE.Vector3(-Math.sin(paraIgreja) * 29, 21, -Math.cos(paraIgreja) * 29)) };
  if (abertura && devagar) { abertura.olho.copy(eu.posicao).addScaledVector(atras, 14).setY(eu.posicao.y + 5); abertura.alvo.copy(eu.posicao).setY(eu.posicao.y + OLHOS + 1); abertura.t = 2; } // de perto: o que está longe ainda não chegou
  if (abertura) { controles.target.copy(abertura.alvo); camera.position.copy(abertura.olho); }
  const apressar = () => { if (abertura) abertura.pressa = 5; };
  renderer.domElement.addEventListener('pointerdown', apressar); addEventListener('keydown', apressar); renderer.domElement.addEventListener('wheel', apressar, { passive: true });

  const peito = () => eu.posicao.clone().setY(eu.posicao.y + OLHOS);
  // onde o botão "Levar boneco" põe o boneco na hora: cada um devolve para onde ele fica virado
  const INICIO = [eu.posicao.x, eu.posicao.z], paraAltar = Math.atan2(ig.x - PORTA[0], ig.z - PORTA[1]), pular = ([x, z], rumo) => { eu.pular(x, z, rumo); return rumo; };
  const paradas = [
    { nome: 'Praça', detalhe: 'O começo do passeio', foto: 'praca', por: () => pular(INICIO, paraIgreja) },
    { nome: 'Coreto', detalhe: 'Telão e agenda da cidade', foto: 'coreto', por: () => { const m = cine.palco.de.meio; return pular(cine.diante, Math.atan2(m.x - cine.diante[0], m.z - cine.diante[1])); } },
    { nome: 'Exposição', detalhe: 'Fotos de São Luiz', foto: 'exposicao', por: () => pular(expo.diante, Math.PI / 2) },
    { nome: 'Rio', detalhe: 'O nível da água agora', foto: 'rio', por: () => pular(regua.diante, Math.atan2(.907, .421)) },
    ...[['aviao', 'Aviãozinho', 'Voar e correr nas argolas', 1], ['carro', 'Carrinho', 'Corrida, rampas e turbo', -1], ['heli', 'Helicóptero', 'Pairar e carregar coisas com o ímã', 1]].filter(([k]) => vida[k]).map(([k, nome, detalhe, lado]) => /* chega pela rua, ao lado do brinquedo: do lado da praça, as árvores tapariam a câmera */ ({ nome, detalhe, foto: k, por: () => { if (k === 'carro') voo.vagaDe(k); const f = k !== 'carro' && voo.ficouDe(k); if (f) return pular([f.x, f.z], f.rumo); const { x, z } = vida[k], d = Math.hypot(CENTRO.x - x, CENTRO.z - z), s = (CENTRO.z - z) / d * lado, c = (x - CENTRO.x) / d * lado; return pular([x + s * 1.6, z + c * 1.6], Math.atan2(-s, -c)); } })),
    { nome: 'Matriz', detalhe: 'Na porta da igreja', foto: 'matriz', por: () => pular(PORTA, paraAltar) },
    { nome: 'Dentro da Matriz', detalhe: 'A nave e o altar', foto: 'altar', por: async () => { if (!dentro) await (baixando || baixar()); if (dentro) return pular(ig.fora(ig.F - 12, 0), paraAltar); } },
  ];
  { // a ladeira e a igreja são montadas depois de abrir: quem chega antes espera um instante
    const la = (nome, detalhe, foto, onde_, para) => paradas.splice(-2, 0, { nome, detalhe, foto, onde: onde_, por: async () => { if (!LADEIRA.foi) { if (!melhoria.rosario.value) return; await avisar(.6, 'Calçando a ladeira…'); await rosarioPronto; aviso.hidden = true; } return pular(onde_, Math.atan2(para[0] - onde_[0], para[1] - onde_[1])); } });
    la('Ladeira', 'A rua que sobe da praça', 'ladeira', em(1, 0), em(60, 0)); la('R. do Carvalho', 'A rua de baixo, ao lado', 'carvalho', noCarvalho(10, .5), noCarvalho(60, 0)); la('Rosário', 'A igreja no alto da ladeira', 'rosario', noLargo(-12.2, 1.2), noLargo(0, 0)); la('Jipe 4x4', 'Rodas grandes: sobe escada e degrau', 'jipe', noLargo(-22.4, -1), [vida.jipe.x, vida.jipe.z]);
    const noCentro = (nome, detalhe, foto, de, para) => paradas.splice(-2, 0, { nome, detalhe, foto, por: async () => { if (!BARAO.foi) { if (!melhoria.centro.value) return; await avisar(.6, 'Calçando a rua…'); await baraoPronta; aviso.hidden = true; } const [x, z] = emBarao(...de), [a, b] = emBarao(...para); return pular([x, z], Math.atan2(a - x, b - z)); } });
    noCentro('R. Barão do Paraitinga', 'As casas coloridas que saem da praça', 'barao', [22, 0], [60, 0]);
    noCentro('R. Domingues de Castro', 'A casinha de 1941 e os casarões', 'domingues', [98, 20], [101, 8]);
    noCentro('Quatro Cantos', 'A Padaria São Luiz, desde 1927', 'cantos', [100, 126], [92.5, 146]);
    noCentro('Fusca', 'Na porta da Padaria São Luiz', 'fusca', [98.9, 146.4], [97.1, 147.6]);
    noCentro('Calçadão e coretinho', 'A R. 31 de Março e a pracinha', 'calcadao', [24.5, 64.6], [32, 74.9]);
    noCentro('R. Mons. Ignácio Gioia', 'A rua que sobe para o Rosário', 'gioia', [74, 137.7], [30, 136]);
  }
  // pela janela Lugares: o boneco aparece lá, com a câmera atrás dele; um clarão curto cobre a troca
  const troca = novo('div', 'troca', area); troca.hidden = true; troca.addEventListener('animationend', () => { troca.hidden = true; });
  const levar = async por => {
    teclas.clear(); voo.descer(); cine.sair(); roda.fechar(); livreCam.soltar(false); abertura = null; const rumo = await por(); if (rumo === undefined) return;
    troca.hidden = false; desvio.set(0, 0, 0); controles.target.copy(eu.posicao).setY(eu.posicao.y + OLHOS); camera.position.copy(controles.target).add(v.set(-Math.sin(rumo) * 7, 1.6, -Math.cos(rumo) * 7).multiplyScalar(Math.max(1, livreCam.vezes * .5))); // com lente fechada, mais longe
  };
  const cartoes = paradas.map(l => ({ ...l, foto: `img/lugares/${l.foto}.webp`, ir: () => levar(l.por) })); casca.lugares(cartoes);
  if (!FILME) { // o caderninho: o que há para fazer, com um atalho para cada coisa
    const cartao = foto => cartoes.find(l => l.foto.endsWith(`/${foto}.webp`))?.ir, longeDe = (x, z) => Math.hypot(eu.posicao.x - x, eu.posicao.z - z), bicho = () => !!melhoria.bichos.value;
    const aoLado = p => p && (() => levar(() => { for (const r of [2.4, 3, 1.8]) for (let i = 0; i < 12; i++) { const a = Math.atan2(CENTRO.x - p.x, CENTRO.z - p.z) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (passa(x, z) && [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].every(([a_, b_]) => Number.isFinite(piso(x + a_, z + b_)))) return pular([x, z], Math.atan2(p.x - x, p.z - z)); } })); // de preferência do lado do coreto; canteiro cercado não tem piso
    const ir = { pipoca: aoLado(carrinho), saci: aoLado(vida.saci), cao: aoLado(vida.cachorro), matriz: cartao('matriz'), rosario: cartao('rosario'), carro: cartao('carro'), corrida: cartao('carro'), aviao: cartao('aviao'), argolas: cartao('aviao'), heli: cartao('heli') };
    const tem = { pipoca: () => bicho() && !!carrinho, saci: () => bicho() && !!vida.saci, cao: () => bicho() && !!vida.cachorro, rosario: () => !!melhoria.rosario.value, corrida: () => !!melhoria.centro.value, tapa: () => !!melhoria.bonecoes.value, bonecao: () => !!melhoria.bonecoes.value, carro: () => !!vida.carro, aviao: () => !!vida.aviao, argolas: () => !!vida.aviao, heli: () => !!vida.heli };
    const noAlto = paradas.find(l => l.foto === 'rosario').onde;
    caderno = caderninho(area, casca, { ir, tem: c => !tem[c] || tem[c](), ocupado: () => voo.dentro || gravando || editando || !!abertura || livreCam.solta || cine.vendo, ja: {
      banco: () => eu.sentado, cao: () => bicho() && !!vida.cachorro && !voo.dentro && longeDe(vida.cachorro.x, vida.cachorro.z) < 2.8, pipoca: () => (animais.pipoca?.comeu || 0) >= 10, saci: () => jogoSaci.pegos > 0, matriz: () => longeDe(...PORTA) < 5,
      rosario: () => LADEIRA.foi && longeDe(...noAlto) < 9, carro: () => voo.dentro && !voo.voa, aviao: () => voo.dentro && voo.em?.tipo === 'aviao', heli: () => voo.dentro && voo.em?.tipo === 'heli', argolas: completou, corrida: correu, bonecao: () => !!eu.gigante } });
  }
  let video = null, gravando = false; // video.js
  // recarregou a página: o boneco continua onde estava, com a câmera no mesmo ângulo e sem a descida da abertura. Vale para esta aba; uma visita nova começa do começo
  const ONDE = 'jogo3d-onde';
  if (!FILME) {
    const lembrar = () => {
      if (gravando) return; const d = camera.position.clone().sub(controles.target), simples = !livreCam.solta && !cine.vendo && !roda.aberta && !abertura && !editando;
      try { sessionStorage.setItem(ONDE, JSON.stringify([eu.posicao.x, eu.posicao.z, eu.rumo, ...(simples ? d.toArray() : [])].map(n => +n.toFixed(3)))); } catch { /* sem armazenamento: começa do começo */ }
    };
    let volta = null; try { volta = JSON.parse(sessionStorage.getItem(ONDE)); } catch { /* idem */ }
    if (Array.isArray(volta) && [3, 6].includes(volta.length) && volta.every(Number.isFinite)) {
      const [x, z, rumo, dx, dy, dz] = volta, naNave = naIgreja({ x, z }), chegar = (px, pz) => {
        eu.pular(px, pz, rumo); controles.target.copy(eu.posicao).setY(eu.posicao.y + OLHOS);
        camera.position.copy(controles.target).add(dx === undefined ? new THREE.Vector3(-Math.sin(rumo) * FINAL, 1.8, -Math.cos(rumo) * FINAL) : new THREE.Vector3(dx, dy, dz).clampLength(3.5, 140));
      };
      abertura = null; chegar(...(naNave ? PORTA : [x, z])); const noPe = [eu.posicao.x, eu.posicao.z];
      if (noRosario.nivel(x, z) !== null) rosarioPronto.then(() => { if (!eu.movendo && Math.hypot(eu.posicao.x - noPe[0], eu.posicao.z - noPe[1]) < 1) chegar(x, z); }); // na ladeira, idem
      if (ruaB.altura(x, z) !== null) baraoPronta.then(() => { if (!eu.movendo && Math.hypot(eu.posicao.x - noPe[0], eu.posicao.z - noPe[1]) < 1) chegar(x, z); });
      if (naNave) (baixando || baixar()).then(() => { if (dentro && !eu.movendo && Math.hypot(eu.posicao.x - PORTA[0], eu.posicao.z - PORTA[1]) < 1) chegar(x, z); }).catch(() => {}); // o interior da igreja chega depois
    }
    addEventListener('pagehide', lembrar); document.addEventListener('visibilitychange', () => { if (document.hidden) lembrar(); });
  }
  const livreCam = cameraLivre(area, { alcance: () => (LADEIRA.foi || BARAO.foi ? 250 : 0), manter: !FILME, lugares: paradas, semMarcas: sim => eu.marcas(!sim), camera, controles, foto, miniatura, centro: CENTRO, boneco: peito, telao: cine.palco, mudou: sim => {
      teclas.clear(); abertura = null; roda.fechar();
      if (sim) { // vindo do cinema, a câmera fica onde está em vez de voltar para o boneco
        if (cine.vendo) { const p = camera.position.clone(), a = controles.target.clone(); cine.sair(); camera.position.copy(p); controles.target.copy(a); }
        return;
      }
      // volta para perto do boneco; andando com outra lente, na distância em que ele cabe no quadro
      const d = v.subVectors(camera.position, controles.target), n = livreCam.vezes, longe = THREE.MathUtils.clamp(15 * n, 6, 22), perto = n > 1.01 ? 4.2 * n : 0; if (d.length() > longe || d.length() < perto) camera.position.copy(controles.target).add(d.clampLength(perto, longe));
    },
    chao: (x, z) => { const h = piso(x, z); return Number.isFinite(h) ? h : largo.altura(x, z); } });

  const medir = () => {
    if (gravando || posando) return; // o vídeo e a foto ultrarrealista têm o seu próprio tamanho
    const r = area.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height); camera.aspect = r.width / r.height; ajustarVista();
  };
  // com o editor aberto o boneco aparece no meio do que sobra da tela (painel ao lado, ou embaixo no celular)
  function ajustarVista() {
    const w = area.clientWidth, h = area.clientHeight;
    if (editando && w) camera.setViewOffset(w, h, w >= 700 ? -190 : 0, w >= 700 ? 0 : h * .27, w, h); else if (cine.vendo && w) camera.setViewOffset(w, h, 0, 45, w, h); else camera.clearViewOffset(); // no cinema, sobe um pouco por causa da barra
    camera.updateProjectionMatrix();
  }
  // editando o personagem: a câmera chega perto, de frente, e fica girando devagar em volta
  function editar(sim) {
    abertura = null;
    cine.sair(); roda.fechar(); livreCam.soltar(false);
    editando = sim; teclas.clear();
    controles.autoRotate = sim; controles.autoRotateSpeed = 1.6;
    if (sim) { camera.position.copy(controles.target).add(new THREE.Vector3(Math.sin(eu.rumo) * 4.6, .35, Math.cos(eu.rumo) * 4.6)); distancia = 4.6; } else if (livreCam.vezes > 1.01) camera.position.sub(controles.target).clampLength(4.2 * livreCam.vezes, 140).add(controles.target); // andando com lente fechada: volta a caber no quadro
    ajustarVista();
  }
  new ResizeObserver(() => { if (area.clientWidth) medir(); }).observe(area); medir();

  // depois de arrastar a câmera, ela espera um pouco antes de voltar para trás do boneco
  let arrastando = false, soltou = -1e9;
  controles.addEventListener('start', () => { arrastando = true; cine.soltar(); });
  controles.addEventListener('end', () => { arrastando = false; soltou = performance.now(); });
  // assistindo ao filme do coreto (projetor.js): a câmera gira em volta do telão e depois volta para o boneco
  const guardada = new THREE.Vector3();
  function assistir(sim) {
    if (sim) livreCam.soltar(false);
    Object.assign(controles, { minDistance: sim ? 1.5 : 3.5, maxDistance: sim ? 25 : 140, minPolarAngle: sim ? .9 : 0, maxPolarAngle: 118 * Math.PI / 180 });
    ajustarVista();
    if (sim) guardada.copy(camera.position).sub(controles.target);
    else { controles.target.copy(eu.posicao).setY(eu.posicao.y + OLHOS); camera.position.copy(controles.target).add(guardada); }
  }
  const eixoY = new THREE.Vector3(0, 1, 0), girar = a => camera.position.sub(controles.target).applyAxisAngle(eixoY, a).add(controles.target);

  // teclado: ↑/W anda para a frente, ↓/S para trás, ←/A e →/D viram (Shift corre)
  const MAPA = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 't', KeyS: 't', ArrowLeft: 'e', KeyA: 'e', ArrowRight: 'd', KeyD: 'd' }, ALTURAS = { KeyQ: 'baixo', KeyE: 'cima' }; // Q e E: só com a câmera livre
  const teclas = new Set();
  addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; // atalhos do navegador
    const qual = MAPA[ev.code] || (livreCam.solta && ALTURAS[ev.code]);
    if (editando || !qual || ev.target.closest?.('input, textarea')) return;
    teclas.add(qual); if (ev.shiftKey) teclas.add('correr'); ev.preventDefault();
  });
  addEventListener('keyup', ev => { teclas.delete(MAPA[ev.code] || ALTURAS[ev.code]); if (ev.key === 'Shift') teclas.delete('correr'); if (![...teclas].some(t => t !== 'correr')) teclas.clear(); pararTeclas(); });
  addEventListener('blur', () => { teclas.clear(); pararTeclas(); });
  const pararTeclas = () => { if (!teclas.has('f') && !teclas.has('t')) eu.soltarTecla(); }; // soltou: o boneco para na hora
  const frente = new THREE.Vector3(), lado = new THREE.Vector3();
  function andarComTeclas() {
    camera.getWorldDirection(frente); frente.y = 0; frente.normalize(); lado.set(-frente.z, 0, frente.x);
    const f = (teclas.has('f') ? 1 : 0) - (teclas.has('t') ? 1 : 0), s2 = (teclas.has('d') ? 1 : 0) - (teclas.has('e') ? 1 : 0);
    if (s2) girar(-s2 * dtTeclas * 2.2); // vira a câmera (e o boneco junto)
    if (!f) { if (s2) eu.olhar(Math.atan2(frente.x, frente.z)); return; }
    eu.ir(eu.posicao.x + frente.x * f * 2.5, eu.posicao.z + frente.z * f * 2.5, { teclado: true, correr: teclas.has('correr') });
  }
  let dtTeclas = 0;
  // dirigindo ou voando: a câmera se põe atrás do brinquedo, baixa, e faz a curva junto com ele. Quem arrasta olha em volta, e ela volta depois
  // no brinquedo, a câmera de trás não entra nas casas nem na igreja: chega mais perto dele, e volta aos poucos
  let solta_ = 99, perto_ = 9, ergue_ = 0; const naParede = (x, z) => !noContorno(AREA, x, z) || (!Number.isFinite(piso(x, z)) && Math.hypot(x - elpidio.x, z - elpidio.y) > elpidio.raio + 2);
  const emVolta = new THREE.Spherical(), daMira = new THREE.Vector3();
  function atrasDoBrinquedo(dt) {
    emVolta.setFromVector3(daMira.subVectors(camera.position, controles.target)); const falta = voo.em.rumo + Math.PI - emVolta.theta, f = Math.atan2(Math.sin(falta), Math.cos(falta)), paira = voo.em.tipo === 'heli' && voo.pilota;
    emVolta.theta += paira && !voo.revela ? (voo.heli.estado.manda && !voo.heli.estado.re ? THREE.MathUtils.clamp(f * .8, -.6, .6) * dt : 0) /* devagar, e só enquanto se manda ele andar: a alavanca vale pelo que se vê */ : f * (1 - Math.exp(-dt * 3.6)); emVolta.phi += ((voo.mega ? THREE.MathUtils.clamp(1.22 + voo.mega.incl * 1.05, .42, 1.4) /* na megarrampa, a câmera fica por cima da tábua */ : voo.noPalco ? 1.32 : voo.noChao ? .95 : voo.noCoreto ? 1.51 : voo.voa ? 1.3 : camera.aspect < 1 ? 1.33 : 1.27 /* mostra o horizonte (ergue_) */) - emVolta.phi) * (1 - Math.exp(-dt * (voo.mega ? 12 : voo.noCoreto ? 7 : 3))); // atravessando o coreto, a câmera se abaixa e passa pelo mesmo vão
    camera.position.copy(controles.target).add(daMira.setFromSpherical(emVolta));
  }

  const v = new THREE.Vector3(), passo = new THREE.Vector3();
  let antes = 0, distancia = 9;
  const escolhida = new THREE.Vector3();
  // com a câmera já no lugar deste quadro: antes, depois de um corte no vídeo, as copas demoravam a encher
  const copas = () => { for (const mata of [largo, LADEIRA.obra?.mata, BARAO.obra?.mata, BARAO.obra?.outraMata]) mata?.cuidar(eu.posicao, camera.position, gravando ? 0 : nivel / Math.max(1, ESCALAS.length - 1), horaCerta(), gravando || FILME); LADEIRA.obra?.longe(camera); BARAO.obra?.longe(camera); verLadeira(); verVistos(camera); for (const q of voo.brinquedos) if (q.m) semMiudos(q.m.g, camera, renderer.domElement.height, q === voo.em); };
  // na ladeira, a caixa das sombras vai para lá; de volta à praça, volta. Com folga, para não ficar trocando
  const verLadeira = () => { const q = livreCam.solta || FILME ? camera.position : eu.posicao, d = q.x * .8 - q.z * .6, [abaixo, adiante] = daBarao(q.x, q.z), agora = BARAO.foi && adiante > (meio === 4 ? 96 : 106) && abaixo < (meio === 4 ? 84 : 74) && abaixo > (meio === 4 ? -36 : -28) ? 4 : LADEIRA.foi && d > (meio === 1 ? 56 : 64) ? 1 : BARAO.foi && abaixo > 60 && adiante > (meio === 3 ? 42 : 52) ? 3 : BARAO.foi && abaixo > (meio === 2 ? 26 : 34) ? 2 : 0; if (agora === meio) return; meio = agora; apontar(rumoSol.clone()); refazerSombras(); };
  // nem com tudo desligado: oferece a versão em fotos (mapa.js). "Agora não" vale por uma semana. ?engasgar=80 atrasa cada quadro, para testar
  const RECUSOU = 'jogo3d-2d-nao', travando = engasgo(), ENGASGAR = +new URLSearchParams(location.search).get('engasgar') || 0; let oferta = null, desde = 0;
  casca.recolher();
  casca.opcao('lugar', 'Praça em 2D', 'Pixel art, leve para qualquer aparelho', () => { anotado('jogo3d-2d', true); location.href = `${location.pathname}?2d=1`; });
  function oferecer() {
    if (oferta || Date.now() - (anotado(RECUSOU) || 0) < 7 * 864e5) return;
    oferta = novo('div', 'oferta-2d', area); oferta.setAttribute('role', 'alertdialog'); novo('p', '', oferta, 'A praça está engasgando neste aparelho. Quer a praça em 2D, mais leve? A conversa continua.');
    novo('button', 'chip principal', oferta, 'Quero a praça em 2D').addEventListener('click', () => { anotado('jogo3d-2d', true); location.href = `${location.pathname}?2d=1`; });
    novo('button', 'chip', oferta, 'Agora não').addEventListener('click', () => { anotado(RECUSOU, Date.now()); oferta.remove(); });
  }
  const quadro = (t, fita, segundo) => { // fita e segundo: só no vídeo (video.js)
    if (!FILME && !gravando && t - antes < 10) return; // tela de 120 Hz ou mais: metade dos quadros basta e poupa a bateria
    quadroFeito(); const bruto = t - antes, dt = Math.min(.1, bruto / 1000); antes = t;
    if (ENGASGAR) for (const fim = performance.now() + ENGASGAR; performance.now() < fim;);
    // montando o resto, ou nos primeiros segundos, não conta
    if (!FILME && !gravando) { if (document.hidden || trabalhando || montandoDentro || vindo || naRua.prova /* não aparece no meio da corrida */ || (desde ||= t) + 8000 > t) travando(NaN); else if (travando(bruto, esgotado())) oferecer(); }
    // a cada 45 quadros: lento (< 38 fps) baixa a resolução até o normal da tela (1); daí para baixo, só se não der nem 28 fps, e nunca enquanto monta o resto.
    // Folgado por uns 10 s, sobe de volta
    if (!FILME && !gravando && !document.hidden && bruto < 500) {
      somaDt += bruto; quadros++;
      if (quadros === 45) {
        const media = somaDt / quadros, ocupado = trabalhando || montandoDentro || vindo; somaDt = quadros = 0;
        if (ritmo(media, { nitidez: ESCALAS[nivel], minima: nivel === ESCALAS.length - 1, pode: n => n !== 'bonecos' || rede() !== 'minima', ocupado })) calmo = 0;
        else if (ocupado && (media < 38 || ESCALAS[nivel] <= 1)) calmo = 0; // montando em segundo plano: a lentidão é passageira
        else if (media > 26 && ampliado > 1 && ganho > 1) { ganho -= .25; renderer.setPixelRatio(escala()); }
        else if (media > (ESCALAS[nivel] > 1 ? 26 : LENTO) && nivel < ESCALAS.length - 1) { calmo = 0; if (ESCALAS[nivel] > 1 || ++lentas >= 2) { lentas = 0; nitidez(nivel + 1); } }
        else if (media >= (ESCALAS[nivel] < 1 ? 26 : 17.5)) calmo = lentas = 0;
        else { lentas = 0; if (nivel > 0 && ++calmo >= 10) nitidez(nivel - 1); }
      }
    }
    ceu.quadro(t, camera);
    dtTeclas = dt; if (teclas.size && !livreCam.solta && !voo.dentro) { cine.sair(); andarComTeclas(); }
    if (!fita) eu.andar(dt); if (!fita && naRua.foco !== foco) focarNaPista(naRua.foco); if (melhoria.bichos.value && !foco) animais.quadro(dt, !!fita); if (!fita) { serGigante.quadro(); OLHOS += ((eu.gigante ? 2.6 : eu.perfil.crianca ? 1.1 : 1.5) - OLHOS) * Math.min(1, dt * 4); } if (gigantes?.dentro) { horaDaFita += dt; if (!fita) gigantes.quadro(dt, eu.donos(gigantes.altos)); } else if (!fita) eu.donos(null); if (!fita) { if (!foco) { jogoPipoca.quadro(dt); jogoSaci.quadro(dt); } voo.quadro(dt, livreCam.solta); if (!foco) corrida.quadro(dt); naRua.quadro(dt); } if (!foco) igrejaQuadro(dt); sombraDeGente(eu.posicao);
    if (gravando && fita) { // o vídeo do que foi filmado ao vivo: a câmera e o boneco refazem o caminho anotado
      const longe = fita.por(segundo); eu.acompanhar(); cena.fog.far = longe; cena.fog.near = Math.max(longe * .4, longe - 310);
      antesDaLente(); copas(); morros.quadro(camera, voo.dentro); renderer.render(cena, camera); especiais.quadro(camera); fita.circulo.desenhar(segundo, camera); return;
    }
    if (FILME && filme.livre) { // câmera do roteiro do filme, sem a de seguir o boneco
      filme.livre(camera); eu.grupo.visible = filme.boneco !== false; copas(); morros.quadro(camera, voo.dentro); renderer.render(cena, camera); papo.quadro(camera, false); ui.quadro(camera); return;
    }
    if (!livreCam.solta && !gravando) livreCam.andar(dt, cine.vendo || editando || roda.aberta || !!abertura);
    if (cine.vendo) {
      controles.enablePan = false; desvio.set(0, 0, 0);
      cine.camera(camera, controles.target, dt);
      controles.update(); escolhida.copy(camera.position);
      // gira livre, 360 graus: olhando muito de cima ou de baixo, chega mais perto do telão em vez de atravessar o teto ou o piso do coreto
      const de = controles.target, dir = v.subVectors(camera.position, de), k = ((dir.y > 0 ? 3.3 : .35) + CORETO - de.y) / (dir.y || 1e-6);
      if (k > 0 && k < 1 && Math.hypot(de.x + dir.x * k - elpidio.x, de.z + dir.z * k - elpidio.y) < elpidio.raio) camera.position.copy(de).addScaledVector(dir, k);
      const piso_ = piso(camera.position.x, camera.position.z); // a câmera não entra no chão
      if (Number.isFinite(piso_) && camera.position.y < piso_ + .3) camera.position.y = piso_ + .3;
      eu.grupo.visible = true; antesDaLente(); copas(); morros.quadro(camera, voo.dentro); renderer.render(cena, camera); especiais.quadro(camera); fotografou(); // a lente de passeio ainda pode estar voltando à normal
      papo.quadro(camera, eu.perto(12), true); ui.quadro(camera); cine.quadro(camera, dt, eu.posicao); // 12 m: todo o coreto
      camera.position.copy(escolhida); return;
    }
    if (abertura) { // descendo do alto até atrás do boneco (que já pode estar andando)
      abertura.t += dt * abertura.pressa; const k = THREE.MathUtils.smootherstep(abertura.t, .8, 6.5), fim = v.copy(eu.posicao).setY(eu.posicao.y + OLHOS);
      camera.position.lerpVectors(abertura.olho, passo.copy(fim).addScaledVector(atras, FINAL), k); controles.target.lerpVectors(abertura.alvo, fim, k);
      if (k >= 1) abertura = null;
    }
    // andando, a câmera vai sozinha para trás do boneco, olhando para onde ele vai (menos andando de ré)
    else if (livreCam.solta) livreCam.quadro(dt, teclas);
    else if (voo.dentro) { if ((!voo.cameraSolta || voo.prova) /* na corrida ela sempre segue o carro */ && !arrastando && t - soltou > 1500) atrasDoBrinquedo(dt); }
    else if (eu.movendo && !teclas.has('t') && !arrastando && t - soltou > 1500) {
      const az = Math.atan2(camera.position.x - controles.target.x, camera.position.z - controles.target.z), quer = eu.rumo + Math.PI;
      girar(Math.atan2(Math.sin(quer - az), Math.cos(quer - az)) * Math.min(1, dt * 2.2));
    }
    // a câmera acompanha o boneco
    controles.enablePan = livreCam.solta || !(abertura || editando);
    if (livreCam.solta || abertura || editando) desvio.set(0, 0, 0);
    else {
      if (eu.movendo && !arrastando) desvio.multiplyScalar(Math.exp(-dt * 3)); // andou: a câmera volta para ele
      passo.copy(eu.posicao).add(desvio).sub(v.set(CENTRO.x, 0, CENTRO.z)).setY(0).clampLength(0, voo.dentro ? LONGE_VOO + 60 : LADEIRA.foi || BARAO.foi ? 205 : 92).add(v); // não sai da praça nem da ladeira
      desvio.subVectors(passo, eu.posicao).setY(0); const h = piso(passo.x, passo.z), solo = Number.isFinite(h) ? h : largo.altura(passo.x, passo.z);
      passo.setY(desvio.lengthSq() > .01 ? Math.max(eu.posicao.y + OLHOS, solo + .5) : eu.posicao.y + OLHOS).sub(controles.target);
      if (voo.dentro) { const k = 1 - Math.exp(-dt * (voo.mega ? 30 : 16)); passo.set(passo.x * k, passo.y * (1 - Math.exp(-dt * (voo.mega ? 30 : 7))), passo.z * k); } else passo.multiplyScalar(Math.min(1, dt * 6)); // no brinquedo ela não fica para trás, e o degrau da guia não dá tranco
      controles.target.add(passo); camera.position.add(passo);
    }
    // modo drone: afastar (pinça ou scroll) sobe até 140 m, e a câmera vai se inclinando para o chão conforme sobe
    const alto = livreCam.solta || abertura ? 0 : THREE.MathUtils.clamp((distancia * Math.min(1, 1 / livreCam.vezes) - 15) / 45, 0, 1); // com lente fechada, longe não é alto; solta, ela pode ficar baixa mesmo longe
    controles.maxPolarAngle = THREE.MathUtils.degToRad(livreCam.solta ? livreCam.inclina : 118 - 78 * alto);
    if (veu.longe < veu.quer) veu.longe = Math.min(veu.quer, veu.longe * (1 + dt * .55)); // a névoa da abertura recua aos poucos
    { const alto = Math.max(voo.dentro && !foco ? 1 : 0, rampa(22, 70, camera.position.y - PLANO)), falta = alto - veu.aberto; veu.aberto = Math.abs(falta) < .004 ? alto : veu.aberto + falta * (1 - Math.exp(-dt * 1.6)); } // voando ou no alto, vê-se até a serra
    cena.fog.near = veu.longe * 210 / 520 * (1 + veu.aberto * .7) + distancia; cena.fog.far = veu.longe + distancia + veu.aberto * veu.aberto * 2900; // a neblina acompanha a altura do drone
    roda.camera(camera, controles.target, dt, controles);
    controles.update(dt);
    distancia = camera.position.distanceTo(controles.target);
    escolhida.copy(camera.position); // onde a pessoa pôs a câmera (as colisões abaixo só valem para este quadro)
    // câmera de terceira pessoa: fica sempre na distância escolhida, mesmo passando por copa, casa ou igreja (o zoom não pula ao girar);
    // só dentro da igreja ela ainda chega perto, para não sair pelas paredes da nave
    const de = controles.target, dir = v.subVectors(camera.position, de).divideScalar(distancia);
    let livre = distancia;
    const naNave = dentro && dentro.naNave(de.x, de.y, de.z); // dentro da igreja: a câmera fica entre as paredes e debaixo da abóbada
    if (naNave) for (let k = .25; k < livre; k += .25) if (!dentro.naNave(de.x + dir.x * k, de.y + dir.y * k, de.z + dir.z * k)) { livre = k; break; }
    if (voo.dentro && !naNave) { let ate = distancia; for (let k = .5; k <= distancia + .3; k += .3) if (voo.voa || voo.mega ? voo.construcao(de.x + dir.x * k, de.z + dir.z * k) > de.y + dir.y * k - .2 : naParede(de.x + dir.x * k, de.z + dir.z * k)) { ate = Math.max(1.5, k - .3); break; } solta_ = Math.min(ate, solta_ + dt * 3); livre = Math.min(livre, solta_ + (solta_ < distancia ? .3 : 0)); } else solta_ = 99;
    if (voo.dentro) { perto_ += ((voo.noPalco ? 2.5 : distancia) - perto_) * (1 - Math.exp(-dt * 3)); if (perto_ < distancia - .1) livre = Math.min(livre, perto_); } else perto_ = distancia; // pousado no coreto, a câmera entra com ele
    if (livre < distancia) camera.position.copy(de).addScaledVector(dir, naNave ? Math.max(.4, livre - .2) : Math.max(1.2, livre - .3));
    // não entrar no chão: olhando para o alto, a câmera chega perto do boneco em vez de travar
    const chaoEm = (x, z) => { const h = piso(x, z); return (Number.isFinite(h) ? h : largo.altura(x, z)) + .35; };
    if (camera.position.y < chaoEm(camera.position.x, camera.position.z) && dir.y < 0) {
      const k = Math.max(.7, (de.y - chaoEm(de.x, de.z)) / -dir.y);
      if (k < camera.position.distanceTo(de)) camera.position.copy(de).addScaledVector(dir, k);
    }
    const chao = chaoEm(camera.position.x, camera.position.z);
    if (camera.position.y < chao) camera.position.y = chao;
    eu.grupo.visible = livreCam.solta || camera.position.distanceTo(de) > (eu.grupo.visible ? .9 : 1.2); // com folga, para não piscar no limite; muito perto, o boneco some para não tapar a vista
    if (!gravando) { for (const q of pontos) q.quadro(dt, eu.posicao, livreCam.solta || editando); roda.quadro(camera, dt); }
    naRua.abrirVista(camera.position);
    { const c = livreCam.solta ? null : voo.correndo; if (c && vento.forca > .01) { camera.position.addScaledVector(v.subVectors(controles.target, camera.position), (camera.aspect < 1 ? .04 : .13) * vento.forca); } vento.quadro(dt, !!c, c ? { ...c, pancada: voo.pancada } : undefined); } // a sensação de velocidade (veloz.js)
    { const passeia = voo.dentro && !voo.voa && !voo.noCoreto && !livreCam.solta ? 1 - THREE.MathUtils.smoothstep(distancia, 14, 26) : 0; ergue_ += (passeia - ergue_) * (1 - Math.exp(-dt * 3)); if (ergue_ > .003) { camera.position.y += .35 * ergue_; camera.rotateX((camera.aspect < 1 ? -.01 : .11) * ergue_); /* em pé, menos: o carro não pode descer para trás dos botões */ } } // dirigindo, na corrida também: a câmera um pouco mais alta e de cabeça erguida, com o horizonte e as casas inteiros no quadro; de longe, volta a olhar para o carro
    antesDaLente(); copas(); morros.quadro(camera, voo.dentro || livreCam.solta); renderer.render(cena, camera); especiais.quadro(camera); if (!gravando) roda.desenhar(camera);
    if (gravando) { camera.position.copy(escolhida); return; }
    fotografou(); papo.quadro(camera, eu.perto()); ui.quadro(camera);
    const naMatriz = naIgreja(eu.posicao);
    cine.quadro(camera, dt, eu.posicao, naMatriz);
    camera.position.copy(escolhida); // o scroll e o arrasto partem da distância escolhida
  };
  // filme: ninguém entra na sala nem grava o perfil; quem manda nos quadros é o roteiro (filme/roteiro.js), com o tempo de cada um
  const filme = {};
  if (FILME) {
    document.body.classList.add('filme');
    let relogio = 0;
    Object.assign(filme, { THREE, voo, vida, gigantes: () => gigantes, cena, renderer, livre: passa, AREA, CORETO: elpidio, PORTA_IGREJA: PORTA, livreCam, cine, eu, camera, controles, papo, largo, piso, PORTA, girar, passo: dt => { relogio += dt * 1000; quadro(relogio); }, perfil: p => eu.vestir(p) });
    await trabalhar(); await baixarCorpos(); window.__filme = filme;
  } else {
    await avancar(.85, 'Ligando a luz…');
    await renderer.compileAsync(cena, camera).catch(() => {}); // a placa prepara os desenhos sem travar a página
    const rodar = t => quadro(t);
    const gravador = GRAVAR ? await import('./video.js').catch(() => null) : null; // null, e não false: o ?. abaixo só pula o que é nulo
    if (gravador?.podeFilmar()) {
      const vista = { p: new THREE.Vector3(), a: new THREE.Vector3(), solta: false };
      video = gravador.filmadora(area, {
        camera, livreCam, cena, outros: () => [...eu.outros(), ...animais.outros, ...(gigantes?.outros || []), ...voo.filmados(), ...corrida.filmados(), ...naRua.filmados(), { grupo: vento.riscos, nunca: true }], tela: renderer.domElement, corpo: () => eu.grupo, circulo: roda.fita, pintar: ceu.pintar,
        telao: cine, pausar: sim => renderer.setAnimationLoop(sim ? null : rodar), // copiando o telão, a placa fica só para o vídeo
        preparar: async (material, fita) => { /* fita: a do telão, na filmagem */ cine.sair(); roda.fechar(); cine.dormir(true); cine.posar(material || await (fita || cine).cena()); },
        comecar(t, L, A) {
          vista.p.copy(camera.position); vista.a.copy(controles.target); vista.solta = livreCam.solta; vista.lente = livreCam.lente; vista.peixe = livreCam.peixe; vista.grande = livreCam.grande;
          renderer.setAnimationLoop(null); gravando = true; teclas.clear(); abertura = null; antes = t; controles.enabled = false; eu.marcas(false); eu.congelar(true);
          ampliado = 1; renderer.setPixelRatio(1); renderer.setSize(L, A, false); camera.aspect = L / A; camera.clearViewOffset(); camera.updateProjectionMatrix();
        },
        passo: quadro, largar: () => { cine.posar(null); cine.dormir(false); },
        terminar() {
          gravando = false; cine.posar(null); cine.dormir(false); livreCam.soltar(vista.solta); livreCam.trocarLente(vista.lente, vista.peixe, vista.grande); camera.position.copy(vista.p); controles.target.copy(vista.a); controles.enabled = true; eu.marcas(true); eu.congelar(false);
          ampliado = 1; renderer.setPixelRatio(ESCALAS[nivel]); medir(); antes = performance.now(); renderer.setAnimationLoop(rodar);
        },
      });
    }
    renderer.setAnimationLoop(rodar);
    (async () => { // agora sim, o resto: o cenário, os bonecos novos e, por último, o arquivo do interior da Matriz (que só é montado perto da porta)
      await respirar(); await respirar(); aberta_ = true; await trabalhar(); caminhos();
      if (melhoria.bonecos.value && rede() !== 'minima') await pedirCorpos();
      if (rede() !== 'minima') import('./igreja-dentro.js').catch(() => {});
      document.documentElement.dataset.praca = 'completa';
    })();
    guardar(eu.perfil); eu.entrar(); // abre direto na praça, andando; o botão 🧑 Personagem abre o editor
  }
}

