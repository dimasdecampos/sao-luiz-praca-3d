// A noite na praça: o céu, a luz e os lampiões seguem o sol de verdade em São Luiz do Paraitinga (nascer e pôr do sol do dia), e em dezembro,
// até o Dia de Reis, acendem as luzes de Natal. ?hora=20.5 mostra a praça às 20h30; ?data=2026-12-31 mostra outro dia (a lua daquele dia); ?natal=1 acende as luzes fora de época.
// Os lampiões não são luzes do three.js (pesariam no celular): quanto cada pedaço da praça recebe de luz fica numa imagem pequena, vista de
// cima, que todos os materiais consultam ao serem desenhados.
import * as THREE from 'three';
import { lua as luaNoCeu, astros } from './lua.js';
import { solNoCeu } from './sol.js';
import { nuvens } from './nuvens.js';
import { ventar } from './vento.js';
import { melhoria, aoMudar } from './melhorias.js';

const LAT = -23.222, LON = -45.311, GRAU = Math.PI / 180;
const MAPA = { x0: -150, z0: -140, x1: 196, z1: 205, nx: 562, nz: 560, base: -10, faixa: 50 }; // faixa: alturas de base a base + faixa, em metros
const vazia = () => ({ value: new THREE.DataTexture(new Uint8Array(4), 1, 1) });
// os pontos de luz: a altura da imagem, em pontos, e se é a foto ultrarrealista (ultra.js), que soma a luz antes de passar pela cor de foto
export const halos = { alto: { value: 1 }, naFoto: { value: 0 } };
const comum = { noite: { value: 0 }, luzes: vazia() };
// o mapa de sombras, para consultar numa ponta e não em cada ponto da tela (aqui e em arvores.js, que o mantém em dia)
export const luzDoSol = { mapaSol: { value: null }, paraSol: { value: new THREE.Matrix4() }, rumoSol: { value: new THREE.Vector3(0, 1, 0) }, temSol: { value: 0 } };

// A luz que bate no chão e volta para a parede, com a cor do chão. piso: a praça vista de cima, bem pequena: a cor do chão e, na opacidade, a altura dele.
// Cada ponta de parede olha o chão à sua frente, em dois lugares, e leva um pouco daquela cor, se ali bate sol; no pé da parede é mais forte
export const rebatida = { piso: vazia(), cantoPiso: { value: new THREE.Vector4(0, 0, 1, 1) }, alturaPiso: { value: new THREE.Vector2(0, 1) }, rebate: { value: new THREE.Vector3() } };
const FORCA = 2.2; // 1 seria a conta da luz de verdade: quase não se via
const REBATIDA = `uniform sampler2D mapaSol, piso; uniform mat4 paraSol; uniform vec3 rumoSol, rebate; uniform float temSol; uniform vec4 cantoPiso; uniform vec2 alturaPiso; varying vec4 vRebate;
vec4 chaoEm(vec2 p) {
  vec2 u = (p - cantoPiso.xy) / cantoPiso.zw; if (u != clamp(u, 0., 1.)) return vec4(0.);
  vec4 c = texture2D(piso, u); c.a = c.a * alturaPiso.y + alturaPiso.x;
  vec4 q = paraSol * vec4(vec3(p.x, c.a, p.y) + rumoSol * .45, 1.);
  if (temSol > .5 && q.xy == clamp(q.xy, 0., 1.)) c.rgb *= mix(.2, 1., step(q.z, dot(texture2D(mapaSol, q.xy), vec4(255. / 256.) / vec4(16777216., 65536., 256., 1.))));
  return c;
}
`;
export function* rebater(tela, x0, z0, x1, z1, altura) {
  const nx = 128, nz = Math.round(nx * (z1 - z0) / (x1 - x0)), c = document.createElement('canvas'), alt = new Float32Array(nx * nz); c.width = nx; c.height = nz;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#8b7f70'; g.fillRect(0, 0, nx, nz); g.imageSmoothingQuality = 'high'; g.drawImage(tela, 0, 0, nx, nz);
  let min = Infinity, max = -Infinity;
  for (let k = 0, n = 0; k < nz; k++, yield) for (let i = 0; i < nx; i++, n++) { const y = alt[n] = altura(x0 + (i + .5) / nx * (x1 - x0), z0 + (k + .5) / nz * (z1 - z0)); min = Math.min(min, y); max = Math.max(max, y); }
  const px = new Uint8Array(g.getImageData(0, 0, nx, nz).data.buffer); for (let n = 0; n < alt.length; n++) px[n * 4 + 3] = Math.round((alt[n] - min) / (max - min) * 255);
  const t = new THREE.DataTexture(px, nx, nz); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  rebatida.piso.value = t; rebatida.cantoPiso.value.set(x0, z0, x1 - x0, z1 - z0); rebatida.alturaPiso.value.set(min, max - min);
}

// todo material fosco recebe a luz dos lampiões. JANELAS: na textura, onde a opacidade é um pouco menor que 1 há vidro de janela acesa
// (JANELAS 2: a textura se repete, e só algumas repetições ficam acesas). volta: false deixa sem a luz rebatida (folhas, o próprio chão, dentro da Matriz)
export function iluminar(sh, volta) {
  volta = volta !== false; // o three.js chama com outra coisa no lugar
  sh.uniforms.noite = comum.noite; sh.uniforms.luzes = comum.luzes;
  sh.vertexShader = 'varying vec3 vMundo;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 noMundo = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      noMundo = instanceMatrix * noMundo;
    #endif
    vMundo = (modelMatrix * noMundo).xyz;${volta ? `
    vRebate = vec4(0.);
    if (rebate.x > 0.) {
      vec3 face = inverseTransformDirection(transformedNormal, viewMatrix);
      vec4 perto = chaoEm(vMundo.xz + face.xz * 1.3), longe = chaoEm(vMundo.xz + face.xz * 4.);
      vRebate = vec4((perto.rgb * .6 + longe.rgb * .4) * rebate * (.5 - .5 * face.y), perto.a);
    }` : ''}`);
  if (volta) { Object.assign(sh.uniforms, luzDoSol, rebatida); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + REBATIDA); }
  const n = v => v.toFixed(2);
  sh.fragmentShader = `uniform float noite;\nuniform sampler2D luzes;\nvarying vec3 vMundo;\n${volta ? 'varying vec4 vRebate;\n' : ''}` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    ${volta ? 'totalEmissiveRadiance += diffuseColor.rgb * vRebate.rgb * exp(-.45 * max(0., vMundo.y - vRebate.a));' : ''}
    if (noite > 0.) {
      vec4 lampiao = texture2D(luzes, (vMundo.xz - vec2(${n(MAPA.x0)}, ${n(MAPA.z0)})) / vec2(${n(MAPA.x1 - MAPA.x0)}, ${n(MAPA.z1 - MAPA.z0)}));
      float perto = 1. - smoothstep(0., 8., vMundo.y - (lampiao.a * ${n(MAPA.faixa)} + ${n(MAPA.base)}));
      totalEmissiveRadiance += diffuseColor.rgb * lampiao.rgb * perto * noite * 1.45;
      #ifdef JANELAS
        float acesa = smoothstep(.04, .14, 1. - diffuseColor.a);
        #if JANELAS == 2
          acesa *= step(.5, fract(sin(floor(vMapUv.x) * 12.9898 + 1.) * 437.585));
        #endif
        vec3 vidraca = vec3(1., .66, .3) * (1. - .85 * dot(diffuseColor.rgb, vec3(.3, .59, .11))), dentro = diffuseColor.rgb * vec3(3.4, 2.7, 1.8); dentro = dentro / (1. + dentro * .9) + vec3(.07, .04, .015); // o que é branco não estoura
        totalEmissiveRadiance += mix(vidraca, dentro, smoothstep(.3, .42, 1. - diffuseColor.a)) * acesa * noite;
      #endif
    }`);
}
THREE.MeshLambertMaterial.prototype.onBeforeCompile = iluminar;

// materiais com luz própria: quanto brilham de dia e de noite
const brilhos = [];
export function brilho(material, dia, noite) { brilhos.push([material, dia, noite]); material.emissiveIntensity = dia; return material; }

// marca na fachada (canvas) um vidro que acende à noite; loja: a porta aberta, em que a luz deixa ver o que há dentro
export function acender(g, x, y, w, h, loja = false) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = loja ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.2)'; g.fillRect(x, y, w, h); g.restore(); }

// altura do sol em graus, pela hora do mundo (não depende do relógio local do aparelho)
function sol_(ms) {
  const d = new Date(ms), dia = (ms - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, b = 2 * Math.PI * (dia - 81) / 365;
  const incl = -23.44 * GRAU * Math.cos(2 * Math.PI * (dia + 10) / 365), eq = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60;
  const h = ((ms / 36e5) % 24 + LON / 15 + eq - 12) * 15 * GRAU;
  return Math.asin(Math.sin(LAT * GRAU) * Math.sin(incl) + Math.cos(LAT * GRAU) * Math.cos(incl) * Math.cos(h)) / GRAU;
}
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const QUENTE = [1, .74, .42], NA_IGREJA = .62; // a cor dos lampiões e a força da luz na Matriz
const CORES_NATAL = ['#ff3b30', '#38d15a', '#ffc53d', '#3d8bff', '#ff5fb0'], BRANCO = '#ffd9a0';

// minimo(x, z): a luz que chega ali mesmo longe de tudo, de 0 a 1; lampioes: { x, z, r (alcance em metros), f (força) }; pontos: halos fixos { x, y, z, tam }; igreja: { dentro(x, z), alto(x, z) }: a Matriz iluminada (dentro pode devolver a força da luz), e até que altura
// natal(por): chama por(x, y, z, cor, tam, fase) para cada lâmpada e devolve { fios: [x, y, z, x, y, z, ...], mastros: a malha dos mastros, mudou(sim): as luzes acenderam ou apagaram }
export function noite({ cena, area, renderer, ceu: { hemisferio, sol }, moverSol, chao, minimo, lampioes, pontos, igreja, natal, filme }) {
  const q = new URLSearchParams(location.search), pedida = q.has('hora') ? Number(q.get('hora')) : filme ? 12 : NaN;
  const h = 36e5, DIA = 24 * h, data = Date.parse(`${q.get('data')}T00:00Z`), fixa = Number.isFinite(pedida);
  const agora = () => { if (!fixa && !Number.isFinite(data)) return Date.now(); const aqui = Date.now() - 3 * h, hoje = Math.floor(aqui / DIA) * DIA; return (Number.isFinite(data) ? data : hoje) + (fixa ? (pedida + 3) * h : aqui - hoje + 3 * h); }; // São Luiz: 3 horas a menos
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- a imagem das luzes ----------
  const { x0, z0, x1, z1, nx, nz, base, faixa } = MAPA, px = new Uint8Array(nx * nz * 4), soma = new Float32Array(nx * nz), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (const { x, z, r, f } of lampioes) {
    const i0 = Math.max(1, Math.floor((x - r - x0) / dx)), i1 = Math.min(nx - 2, Math.ceil((x + r - x0) / dx)), k0 = Math.max(1, Math.floor((z - r - z0) / dz)), k1 = Math.min(nz - 2, Math.ceil((z + r - z0) / dz));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(x0 + (i + .5) * dx - x, z0 + (k + .5) * dz - z) / r; if (d < 1) soma[k * nx + i] += f * 1.25 * (1 - d) ** 3 * (1 + 1.2 * d); } // uma mancha de luz no pé do poste, que apaga depressa para os lados
  }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + .5) * dx, z = z0 + (k + .5) * dz, n = k * nx + i, naIgreja = igreja.dentro(x, z), m = minimo(x, z), l = Math.max(m + (1 - m) * (1 - Math.exp(-1.5 * soma[n])), naIgreja === true ? NA_IGREJA : naIgreja || 0); // as luzes se somam sem estourar
    px[n * 4] = 255 * l * QUENTE[0]; px[n * 4 + 1] = 255 * l * QUENTE[1]; px[n * 4 + 2] = 255 * l * QUENTE[2];
    px[n * 4 + 3] = Math.min(255, Math.max(0, ((naIgreja ? igreja.alto(x, z) : chao(x, z) + 3) - base) / faixa * 255));
  }
  const mapa = new THREE.DataTexture(px, nx, nz); mapa.magFilter = mapa.minFilter = THREE.LinearFilter; mapa.needsUpdate = true; comum.luzes.value = mapa;

  // ---------- pontos de luz: halos dos lampiões, luzes de Natal e estrelas ----------
  const u = { noite: comum.noite, tempo: { value: 0 }, ...halos };
  const material = estrelas => new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // soma luz, sem mexer na transparência
    vertexShader: `attribute vec3 cor; attribute float tam; attribute float fase; uniform float noite, tempo, alto; varying vec3 vCor; varying float vMiolo;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
        ${estrelas ? 'gl_PointSize = max(1.5, tam * alto / 700.); vMiolo = .9; vCor = cor * noite;' : `
        float px = tam * alto * projectionMatrix[1][1] * .5 / max(.1, -p.z); gl_PointSize = clamp(px, 2.5, 220.);
        vMiolo = fase < 0. ? .12 : .3; vCor = cor * noite * (fase < 0. ? .75 : .72 + .28 * sin(tempo * 1.5 + fase)) * clamp(px / 2.5, .35, 1.);`}
      }`,
    fragmentShader: `uniform float naFoto; varying vec3 vCor; varying float vMiolo;
      void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float h = 1. - d; gl_FragColor = vec4(vCor * (${estrelas ? 'h' : 'smoothstep(vMiolo, vMiolo * .4, d) + h * h * .5'}), 1.); if (naFoto > 0.) gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(2.2)) * 1.8; }`,
  });
  const nuvem = (l, estrelas) => {
    const g = new THREE.BufferGeometry(), por = (nome, v, n) => g.setAttribute(nome, new THREE.Float32BufferAttribute(v, n)), c = new THREE.Color();
    por('position', l.flatMap(p => p.slice(0, 3)), 3); por('cor', l.flatMap(p => { c.set(p[3]).convertLinearToSRGB(); return [c.r, c.g, c.b]; }), 3); por('tam', l.map(p => p[4]), 1); por('fase', l.map(p => p[5]), 1);
    const o = new THREE.Points(g, material(estrelas)); o.renderOrder = 3; cena.add(o); return o;
  };
  const acesos = pontos.map(p => [p.x, p.y, p.z, '#ffcf8a', p.tam, -1]);
  const hoje = new Date(agora() - 3 * 36e5), epoca = q.get('natal') === '1' || (q.get('natal') !== '0' && !filme && (hoje.getUTCMonth() === 11 || (hoje.getUTCMonth() === 0 && hoje.getUTCDate() <= 6)));
  let cordoes = null, luzes = null; // os fios pretos e os mastros das luzes de Natal: só aparecem à noite, junto com as lâmpadas
  if (epoca) {
    const { fios, mastros, mudou } = natal((x, y, z, cor, tam, fase) => acesos.push([x, y, z, cor, tam, fase]), CORES_NATAL, BRANCO), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(fios, 3)); cordoes = [new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#22302a' })), mastros]; cena.add(...cordoes); luzes = mudou; mastros.visible = null; // ainda não se sabe se é noite
  }
  const brilhantes = nuvem(acesos, false);
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ceuEstrelado = nuvem(Array.from({ length: 420 }, () => { const a = r() * 6.283, h = .06 + r() * .94, c = Math.sqrt(1 - h * h), v = .35 + r() ** 3 * .65; return [Math.cos(a) * c * 380, h * 380, Math.sin(a) * c * 380, new THREE.Color(v, v, v * (.9 + r() * .2)), 2 + r() * r() * 2.6, 0]; }), true);
  const ceuNublado = nuvens(cena), lua = luaNoCeu(cena), astro = solNoCeu(cena); ceuEstrelado.frustumCulled = false; // posição e fase de verdade (lua.js)

  // ---------- o céu (atrás do desenho) ----------
  const camada = classe => { const el = document.createElement('div'); el.className = `vista-ceu ${classe}`; area.prepend(el); return el; };
  const tarde = camada('tarde'), escuro = camada('noite'); area.prepend(tarde); // a noite por cima da tarde
  const cor = (...l) => l.map(c => new THREE.Color(c)), NEVOA = cor('#dfeaef', '#c98f78', '#17233d'), SOL = cor('#ffedcb', '#ff9a55', '#9fb9ff'), CEU = cor('#dcebff', '#d9b6b0', '#6f86c4'), CHAO = cor('#9a8468', '#7a6450', '#2c3350');
  const mistura = (alvo, [dia, por, noc], t, n) => alvo.copy(dia).lerp(por, t).lerp(noc, n);
  let vez = -1e9, fracao = [0, 0];
  // o sol anda de verdade; o disco no céu (sol.js) não tem retoque nenhum, e a luz tem só dois: com ele alto (de 30 graus em diante, aos poucos) a luz é puxada para o norte, porque em dezembro passa a pino e as fachadas ficariam sem
  // sol nenhum; e perto do horizonte não desce de 9 graus, para a sombra não atravessar a praça inteira. À noite, o luar vem sempre do mesmo lado
  const rumo = new THREE.Vector3(), LUAR = new THREE.Vector3(-.58, .73, -.35).normalize();
  function acertarSol(n) {
    if (n >= 1) rumo.copy(LUAR);
    else { rumo.copy(astros(agora(), LAT, LON).sol); rumo.z -= .5 * rumo.y * suave(.5, .9, rumo.y); rumo.y = Math.max(rumo.y, .16 * Math.hypot(rumo.x, rumo.z)); rumo.normalize(); }
    moverSol(rumo);
    return rumo;
  }
  function acertar() {
    const alto = sol_(agora()), n = 1 - suave(-6, 4, alto), t = Math.exp(-(((alto - .5) / 5) ** 2));
    const luar = lua.acertar(agora(), LAT, LON, n);
    fracao = [t, n]; comum.noite.value = n; tarde.style.opacity = t.toFixed(3); escuro.style.opacity = n.toFixed(3);
    mistura(cena.fog.color, NEVOA, t, n); mistura(sol.color, SOL, t, n); mistura(hemisferio.color, CEU, t, n); mistura(hemisferio.groundColor, CHAO, t, n);
    ceuNublado.acertar(t, n, acertarSol(n), astro.acertar(astros(agora(), LAT, LON).sol)); renderer.toneMappingExposure = 1 + .3 * n; // a curva de contraste (cor.js) escureceria a noite
    sol.intensity = (3.3 - 1.5 * t) * (1 - n) + (.24 + .3 * luar) * n; hemisferio.intensity = (1.45 - .2 * t) * (1 - n) + (.47 + .12 * luar) * n; // noite de lua cheia mais clara, mas fraca: os lampiões aparecem
    rebatida.rebate.value.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(n > .98 || !melhoria.rebatida.value ? 0 : FORCA * sol.intensity * (1 - n) * Math.max(0, rumo.y) / Math.PI); // o quanto de sol chega no chão
    for (const [m, dia, noc] of brilhos) m.emissiveIntensity = dia + (noc - dia) * n;
    area.classList.toggle('escura', n > .5); // os botões de vidro escurecem junto (jogo.css)
    brilhantes.visible = n > .02; if (cordoes && cordoes[1].visible !== brilhantes.visible) { for (const o of cordoes) o.visible = brilhantes.visible; luzes(brilhantes.visible); } ceuEstrelado.visible = n > .3;
  }
  aoMudar(() => { acertar(); ceuNublado.malha.material.visible = !!melhoria.nuvens.value; astro.malha.material.visible = !!melhoria.sol.value; });
  return {
    refazer: acertar, get noite() { return comum.noite.value; }, astros: [ceuEstrelado, lua.malha, astro.malha, ceuNublado.malha],
    // o mesmo céu num canvas, para a foto
    pintar(g, w, h) {
      const faixa = (forca, ...l) => { const d = g.createLinearGradient(0, 0, 0, h); l.forEach(([k, c]) => d.addColorStop(k, c)); g.globalAlpha = forca; g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
      faixa(1, [0, '#5b9bdb'], [.42, '#b3d3ec'], [1, '#e6eff2']); faixa(fracao[0], [0, '#41568f'], [.38, '#b97a86'], [.62, '#f0a465'], [1, '#f6cf97']); faixa(fracao[1], [0, '#060b1c'], [.45, '#101b38'], [.75, '#1c2a4c'], [1, '#263657']);
    },
    // a cada quadro, antes de desenhar (t em ms)
    quadro(t, camera) {
      if (t - vez > 15000) { vez = t; acertar(); }
      lua.quadro(camera); astro.quadro(camera); ceuNublado.quadro(parado ? 0 : t, camera); ventar(parado || !melhoria.vento.value ? 0 : t); // também de dia
      if (!comum.noite.value) return;
      u.tempo.value = parado ? 0 : t / 1000; u.alto.value = renderer.domElement.height;
      ceuEstrelado.position.copy(camera.position);
    },
  };
}
