// A foto ultrarrealista: um quadro só, sem pressa. A praça é desenhada dezenas de vezes e tudo é somado, como num render:
// - em uma parte das passadas a luz é o sol, que treme um pouquinho dentro do disco dele: a sombra fica nítida no pé e macia longe;
// - nas outras a luz vem de um ponto sorteado do céu, com sombra e tudo: a soma escurece os cantos, os beirais, o miolo das copas e debaixo dos bancos;
// - em todas a imagem desliza uma fração de ponto: as bordas saem lisas.
// Só para a foto, as árvores são refeitas com tronco redondo, casca em relevo, raízes e folhas menores, com nervuras e brilho.
// Este arquivo só é baixado quando alguém pede a foto (cidade.js). Nada aqui roda durante o jogo.
import * as THREE from 'three';
import { halos, luzDoSol, rebatida } from './noite.js';
import { ruido } from './nuvens.js';

const GRUPO = 3; // de cada três passadas, uma é do sol e duas são do céu
const DISCO = .013; // quanto o sol treme, em radianos: um pouco mais que o de verdade, como num dia de ar úmido
const CEU_BAIXO = .1; // a luz do céu não vem de mais baixo que isto (o seno do ângulo): as casas de longe não têm sombra para tapá-la

const ESPALHADA = .3; // a parte da luz do céu que chega em todo canto, de tanto bater e voltar: sem ela, debaixo do coreto ficava preto

export const podeUltra = renderer => renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');

// ---------- as texturas, feitas uma vez ----------
const sorteio = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const textura = (px, L, A, cor, aniso) => {
  const t = new THREE.DataTexture(px, L, A); if (cor) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
};
// a casca: placas compridas separadas por sulcos, com manchas claras de líquen. Repete sem emenda dos quatro lados
function casca(aniso) {
  const T = 512, N = 256, m = ruido(), alto = new Float32Array(T * T), px = new Uint8Array(T * T * 4), rel = new Uint8Array(T * T * 4);
  const le = (u, v) => { u = ((u % N) + N) % N; v = ((v % N) + N) % N; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i1 = (i + 1) % N, j1 = (j + 1) % N; return (m[j * N + i] * (1 - a) + m[j * N + i1] * a) * (1 - b) + (m[j1 * N + i] * (1 - a) + m[j1 * N + i1] * a) * b; };
  const degrau = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const u = x / T * N, v = y / T * N, torto = (le(u, v * 2) - .5) * 26, sulco = degrau(0, .13, Math.abs(le(u * 3 + torto, v) - .5)), racha = degrau(0, .06, Math.abs(le(u * 2 + 90, v * 4 + torto) - .5));
    alto[y * T + x] = sulco * (.62 + .2 * racha) + .2 * le(u * 6, v * 3) + .1 * le(u * 11 + 30, v * 11);
  }
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const n = y * T + x, h = alto[n], dx = alto[y * T + (x + 1) % T] - alto[y * T + (x + T - 1) % T], dy = alto[((y + 1) % T) * T + x] - alto[((y + T - 1) % T) * T + x];
    const nx = -dx * 3.2, ny = -dy * 3.2, l = Math.hypot(nx, ny, 1); rel[n * 4] = 127.5 + 127.5 * nx / l; rel[n * 4 + 1] = 127.5 + 127.5 * ny / l; rel[n * 4 + 2] = 127.5 + 127.5 / l; rel[n * 4 + 3] = 255;
    const liquen = degrau(.6, .74, le(x / T * N + 40, y / T * N * 2 + 11)) * .5 * degrau(.3, .7, h), k = 88 + 150 * h, por = (c, claro) => Math.min(255, k * c * (1 - liquen) + claro * liquen);
    px[n * 4] = por(1.02, 214); px[n * 4 + 1] = por(.97, 218); px[n * 4 + 2] = por(.9, 196); px[n * 4 + 3] = 255;
  }
  return { cor: textura(px, T, T, true, aniso), relevo: textura(rel, T, T, false, aniso) };
}
// o ramo de folhas ou o cacho de flores, como o de arvores.js, mas de perto: cada folha com dobra no meio, nervuras, brilho e um tom só seu
function ramo(flor, aniso) {
  const T = 1024, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true }), r = sorteio(flor ? 57 : 19), M = T / 2;
  const tom = (v, q = 0) => `rgb(${Math.min(255, v * (1 + q * .16)) | 0},${Math.min(255, v) | 0},${Math.min(255, v * (1 - q * .3)) | 0})`; // q: mais amarelada
  const folha = (x, y, a, l) => {
    const v = 150 + r() * 80, q = r() < .12 ? 1.4 : r() * .5, w = l * (.2 + r() * .06), cai = (r() - .5) * l * .16;
    const meia = s => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, s * w * 1.35, l * .68, s * w * 1.2 + cai, l, cai); g.quadraticCurveTo(l * .5, cai * .3, 0, 0); };
    g.save(); g.translate(x, y); g.rotate(a);
    for (const s of [-1, 1]) { const d = g.createLinearGradient(0, 0, l * .25, s * w * 1.2), k = s < 0 ? 1.1 : .86; d.addColorStop(0, tom(v * k * .84, q)); d.addColorStop(1, tom(v * k * 1.08, q)); g.fillStyle = d; meia(s); g.fill(); }
    g.save(); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, -w * 1.35, l * .68, -w * 1.2 + cai, l, cai); g.bezierCurveTo(l * .68, w * 1.2 + cai, l * .22, w * 1.35, 0, 0); g.clip();
    g.strokeStyle = tom(v * 1.22, q + .3); g.globalAlpha = .5; g.lineWidth = Math.max(1, l * .011);
    for (let k = 1; k < 7; k++) for (const s of [-1, 1]) { const t = k / 7.6; g.beginPath(); g.moveTo(l * t, cai * t * t); g.quadraticCurveTo(l * (t + .09), s * w * .5, l * (t + .2), s * w * 1.15); g.stroke(); }
    if (r() < .16) { g.globalAlpha = .55; g.fillStyle = 'rgb(120,92,52)'; g.beginPath(); g.arc(l * (.5 + r() * .5), (r() - .5) * w * 1.6, l * .06, 0, 7); g.fill(); } // mordida ou mancha seca
    g.restore(); g.strokeStyle = tom(v * 1.3, q + .4); g.lineWidth = Math.max(1.5, l * .02); g.beginPath(); g.moveTo(-l * .06, 0); g.quadraticCurveTo(l * .5, cai * .3, l * .97, cai); g.stroke(); g.restore();
  };
  if (flor) for (let i = 0; i < 62; i++) { // de trás para a frente: as de cima, mais claras
    const a = r() * 6.28, d = Math.sqrt(r()) * 410, x = M + Math.cos(a) * d, y = M + Math.sin(a) * d, q = 40 + r() * 26, v = 168 + i / 62 * 60 + r() * 26, giro = r() * 6.28;
    for (let k = 0; k < 5; k++) {
      g.save(); g.translate(x, y); g.rotate(giro + k * 1.257); const s = g.createRadialGradient(0, 0, q * .15, q * .8, 0, q * .95); s.addColorStop(0, tom(v * .78)); s.addColorStop(.6, tom(v)); s.addColorStop(1, tom(v * 1.07)); g.fillStyle = s;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(q * .3, -q * .75, q * 1.25, -q * .7, q * 1.3, -q * .08); g.lineTo(q * 1.2, q * .02); g.bezierCurveTo(q * 1.25, q * .7, q * .3, q * .75, 0, 0); g.fill();
      g.strokeStyle = tom(v * .85); g.globalAlpha = .5; g.lineWidth = 1.6; g.beginPath(); g.moveTo(q * .2, 0); g.lineTo(q * 1.05, 0); g.stroke(); g.restore();
    }
    g.fillStyle = tom(128); g.beginPath(); g.arc(x, y, q * .2, 0, 7); g.fill();
  } else { // um ramo de verdade: a haste atravessa o quadro, os raminhos saem dos dois lados e as folhas se alternam neles
    const haste = t => [70 + t * 850, M + Math.sin(t * 2.6) * 60 - 30], ramos = []; g.strokeStyle = 'rgb(118,102,80)'; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.moveTo(...haste(0)); for (let t = .1; t <= 1; t += .1) g.lineTo(...haste(t)); g.stroke();
    for (let k = 0; k < 13; k++) { const t = .04 + k / 13 * .92, s = k % 2 ? 1 : -1; ramos.push([...haste(t), s * (1.05 - .35 * t + (r() - .5) * .35), (400 * Math.sin(Math.PI * Math.min(1, .2 + t * .85)) + 40) * (.8 + r() * .25)]); }
    ramos.push([...haste(.96), .05, 80]);
    for (const [x, y, a, l] of ramos) {
      const vira = (r() - .5) * .5, em = t => [x + Math.cos(a + vira * t) * l * t, y + Math.sin(a + vira * t) * l * t], n = Math.max(3, Math.round(l / 34));
      g.strokeStyle = 'rgb(122,108,80)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); for (let t = .25; t <= 1; t += .25) g.lineTo(...em(t)); g.stroke();
      for (let k = 1; k <= n; k++) folha(...em(k / n), a + vira * k / n + (k === n ? 0 : (k % 2 ? 1 : -1) * (.6 + r() * .5)), 66 + r() * 40);
    }
  }
  const d = g.getImageData(0, 0, T, T).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 185; // sem isso a beira das folhas ficava preta de longe
  const t = textura(new Uint8Array(d.buffer), T, T, true, aniso); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
let prontas = null;
const texturas = aniso => (prontas ||= { casca: casca(aniso), folha: ramo(false, aniso), flor: ramo(true, aniso) });

// ---------- as árvores da foto (arvores.js chama estas funções no lugar das do jogo) ----------
function capricho(camera, celular, aniso) {
  const t = texturas(aniso), V = THREE.Vector3, a = new V(), b = new V(), e = new V(), cor = new THREE.Color(), r = sorteio(4711), olho = camera.position;
  return {
    folha: t.folha, flor: t.flor,
    casca: () => new THREE.MeshLambertMaterial({ vertexColors: true, map: t.casca.cor, normalMap: t.casca.relevo, normalScale: new THREE.Vector2(1.3, 1.3) }),
    // quantas vezes mais folhas (e menores) esta árvore leva: as de perto, muitas; as de longe, quase as mesmas
    denso: (x, z, R) => THREE.MathUtils.clamp((celular ? 3 : 5.5) - Math.max(0, Math.hypot(x - olho.x, z - olho.z) - R) / 11, 1.4, 5.5),
    // o galho de arvores.js, redondo, com a casca enrolada em volta; pe: é o tronco, com as raízes abrindo no chão
    galho(em, de, meio, ate, r0, r1, partes, lados, pe) {
      const curva = new THREE.QuadraticBezierCurve3(de, meio, ate), perto = Math.hypot(de.x - olho.x, de.z - olho.z) < 30, fino = r0 < .03;
      const P = pe ? 26 : fino ? partes + 1 : partes * 2, L = pe ? (perto ? 28 : 16) : fino ? 4 : perto ? 14 : 9, ini = em.p.length / 3, comp = curva.getLength(), giro = r() * 6.28;
      const lado = new V().subVectors(meio, de).cross(new V().subVectors(ate, meio)); if (lado.length() < .002) lado.subVectors(ate, de).cross(new V(.31, .2, .93)); lado.normalize();
      const media = 6.283 * (r0 + r1) / 2, voltas = Math.max(1, Math.round(media / .55)), passo = media / voltas * 2;
      for (let k = 0; k <= P; k++) {
        const s = pe ? (k / P) ** 1.6 : k / P, m = curva.getPoint(s), d = curva.getTangent(s), alto = s * comp, abre = pe ? Math.exp(-alto / .28) : 0, raio = r0 + (r1 - r0) * s;
        a.copy(lado); b.crossVectors(d, a).normalize();
        for (let l = 0; l <= L; l++) {
          const g = l / L * 6.2832, onda = fino ? 0 : .035 * Math.sin(g * 3 + giro + alto * 1.7) + .025 * Math.sin(g * 5 - giro + alto * 3.1), raiz = abre * (.45 + .5 * Math.max(0, Math.cos(g * 5 + giro)) ** 2), q = raio * (1 + onda + raiz);
          e.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g));
          em.p.push(m.x + e.x * q, m.y + e.y * q, m.z + e.z * q); if (pe) { e.y += abre * .5; e.normalize(); } em.n.push(e.x, e.y, e.z);
          cor.set('#8f8476').multiplyScalar(1 - .35 * abre); em.c.push(cor.r, cor.g, cor.b); em.uv.push(l / L * voltas, alto / passo);
        }
        if (k) for (let l = 0; l < L; l++) { const q = ini + (k - 1) * (L + 1) + l, n = q + L + 1; em.i.push(q, q + 1, n, q + 1, n + 1, n); }
      }
    },
    // a folha de perto: cada uma pega a luz do seu jeito e tem o brilho da cera
    luz(sh, flor) {
      if (!flor) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, .86) * .86;'); // o verde de verdade é menos vivo
      sh.fragmentShader = sh.fragmentShader.replace('vec3 nonPerturbedNormal = normal;', 'vec3 nonPerturbedNormal = normal; chapa *= dot(chapa, normal) < 0. ? -1. : 1.; normal = normalize(normal + chapa * .6);')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
    #if NUM_DIR_LIGHTS > 0
      { vec3 rumoLuz = directionalLights[0].direction, metade = normalize(rumoLuz + normalize(vViewPosition));
        reflectedLight.directDiffuse += directionalLights[0].color * vSol * ${flor ? '.012' : '.045'} * pow(max(0., dot(normal, metade)), 20.) * max(0., dot(normal, rumoLuz)); }
    #endif`);
    },
  };
}

// ---------- a revelação ----------
const TRIANGULO = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
function conta(uniforms, fragmentShader, mais = {}) {
  const cena = new THREE.Scene(), m = new THREE.Mesh(TRIANGULO, new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, ...mais }));
  m.frustumCulled = false; cena.add(m); return { cena, fim: () => m.material.dispose() };
}
// a curva da cor de foto (cor.js) ao contrário: a neblina do jogo já é a cor que vai para a tela, e aqui a cor de foto ainda vai passar por ela
const curva = c => { const v = c * (1.1 * c + .01) / (c + .03); return v < .5 ? v : .5 + .5 * (1 - Math.exp(-2 * (v - .5))); };
const desfazer = v => { let a = 0, b = 4; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (curva(m) < v) a = m; else b = m; } return a; };
const espera = ms => new Promise(ok => setTimeout(ok, ms));
// espera a placa terminar, sem travar a página
async function terminou(gl) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let v = 0; v < 2000; v++) { await espera(4); const q = gl.clientWaitSync(s, 0, 0); if (q !== gl.TIMEOUT_EXPIRED) break; } gl.deleteSync(s); }

// camera: uma cópia da câmera do quadro; apontar(rumo): põe a luz (e a caixa da sombra) naquele rumo; gente(): a silhueta de quem anda, vista da luz;
// ceu: { astros, pintar }; mata: o bosque da praça; dentro: a câmera está dentro da Matriz; pessoas: os grupos que recebem a sombra das árvores;
// andamento(parte, texto); parou(): a pessoa desistiu. Devolve o canvas da foto, ou null. Quem chama devolve o tamanho do desenho e refaz a luz (cidade.js)
export async function revelar({ renderer, cena, camera, sol, hemisferio, apontar, rumoSol, gente, ceu, mata, dentro, pessoas, lente, celular, razao, noite, andamento, parou }) {
  const gl = renderer.getContext(), aniso = renderer.capabilities.getMaxAnisotropy(), lado = Math.min(celular ? 1920 : 2560, renderer.capabilities.maxTextureSize);
  const L = Math.round(razao > 1 ? lado : lado * razao), A = Math.round(razao > 1 ? lado / razao : lado), TOTAL = celular ? 48 : 96, PRAZO = celular ? 25000 : 30000, MINIMO = 24;
  const luz = { rumo: rumoSol.clone(), sol: sol.color.clone(), forca: sol.intensity, ceu: hemisferio.color.clone(), claro: hemisferio.intensity, rebate: rebatida.rebate.value.clone(), neblina: cena.fog.color.clone(), sombra: sol.shadow.mapSize.x };
  const desfazeres = [], alvo = (tipo, mais) => { const t = new THREE.WebGLRenderTarget(L, A, { type: tipo, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, ...mais }); desfazeres.push(() => t.dispose()); return t; };
  let grupo = null, perdida = false; const caiu = () => { perdida = true; }, tela = renderer.domElement; tela.addEventListener('webglcontextlost', caiu); desfazeres.push(() => tela.removeEventListener('webglcontextlost', caiu));
  const seguir = () => { if (perdida) throw new Error('a placa de vídeo desistiu'); return !parou(); };
  try {
    // as árvores
    andamento(.02, 'Caprichando nas árvores…'); await espera(30);
    grupo = new THREE.Group(); let passo = performance.now(), feitas = 0; const quantas = mata.quantas;
    for (const _ of mata.fina(grupo, capricho(camera, celular, aniso))) { feitas++; if (performance.now() - passo > 40) { andamento(.02 + .13 * feitas / quantas, 'Caprichando nas árvores…'); await espera(0); if (!seguir()) return null; passo = performance.now(); } }
    cena.add(grupo); mata.esconder(true); desfazeres.push(() => { mata.esconder(false); cena.remove(grupo); grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); });
    if (!dentro) for (const g of pessoas) g.traverse(o => { if (o.isMesh && !o.receiveShadow) { o.receiveShadow = true; desfazeres.push(() => { o.receiveShadow = false; }); } });

    // o piso da praça antes das grades de beirada suave: depois delas, sobrava um fio claro em volta de cada anel
    cena.traverse(o => { if (o.isMesh && o.material.transparent && o.material.polygonOffsetFactor === -4) { const r = o.renderOrder; o.renderOrder = -1; desfazeres.push(() => { o.renderOrder = r; }); } });

    // o que é do céu é desenhado uma vez só, direto na tela, com as cores do jogo; a praça é somada à parte e posta por cima
    const fundo = cena.getObjectByName('fundo'), doCeu = new Set([...ceu.astros, fundo]), vistos = new Map(cena.children.map(o => [o, o.visible]));
    const mostrar = qual => { for (const [o, v] of vistos) if (!o.isLight) o.visible = v && doCeu.has(o) === (qual === 'ceu'); }; desfazeres.push(() => { for (const [o, v] of vistos) o.visible = v; });
    const quadro = alvo(THREE.HalfFloatType, { depthBuffer: true }); let soma = alvo(THREE.FloatType), outra = alvo(THREE.FloatType);
    const u = { novo: { value: quadro.texture }, antes: { value: null } }, somar = conta(u, 'uniform sampler2D novo, antes; varying vec2 vUv; void main() { vec4 c = texture2D(novo, vUv); if (!(c.r + c.g + c.b < 1e4)) c = vec4(0., 0., 0., 1.); gl_FragColor = texture2D(antes, vUv) + vec4(min(c.rgb, vec3(24.)), c.a); }');
    const f = { soma: { value: null }, n: { value: 1 }, halos: { value: noite > .3 ? 1 : 0 } }, por = conta(f, `uniform sampler2D soma; uniform float n, halos; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(soma, vUv) / n; float a = clamp(c.a, 0., 1.), k = a < .02 && halos > .5 ? 1. : max(a, .002); // k = 1: a luz dos lampiões por cima do céu
        gl_FragColor = vec4(c.rgb / k, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * min(k, k == 1. ? 1. : a), a);
      }`, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    desfazeres.push(somar.fim, por.fim);

    renderer.setPixelRatio(1); renderer.setSize(L, A, false);
    if (!celular && renderer.capabilities.maxTextureSize >= 4096) sol.shadow.mapSize.setScalar(4096);
    const refazerMapa = () => { sol.shadow.map?.dispose(); sol.shadow.map = null; };
    refazerMapa(); sol.shadow.map = new THREE.WebGLRenderTarget(sol.shadow.mapSize.x, sol.shadow.mapSize.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); desfazeres.push(() => { sol.shadow.mapSize.setScalar(luz.sombra); refazerMapa(); });
    const e = camera.projectionMatrix.elements, reto = [e[8], e[9]], virar = (x, y) => { e[8] = reto[0] + x; e[9] = reto[1] + y; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); };

    andamento(.16, 'Preparando a luz…'); renderer.setRenderTarget(quadro); mostrar('praca');
    const compilando = renderer.compileAsync(cena, camera); renderer.setRenderTarget(null); await compilando.catch(() => {}); if (!seguir()) return null;

    halos.alto.value = A; desfazeres.push(() => { halos.naFoto.value = 0; });
    // a foto como está até agora, na tela: a pessoa vê a praça se revelar
    const compor = n => {
      virar(0, 0); mostrar('ceu'); halos.naFoto.value = 0; renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = false; renderer.render(cena, camera);
      f.soma.value = soma.texture; f.n.value = n; renderer.autoClear = false; renderer.render(por.cena, camera); renderer.autoClear = true; lente(camera);
    };
    const rumo = new THREE.Vector3(), l1 = new THREE.Vector3(), l2 = new THREE.Vector3(); l1.set(0, 1, 0).cross(luz.rumo).normalize(); l2.crossVectors(luz.rumo, l1);
    const parte = (k, a) => (k * a + .5) % 1, comeco = performance.now(), SOLTA = luz.ceu.clone().multiplyScalar(ESPALHADA); let feitos = 0, doSol = 0, doCeu_ = 0;
    // os valores valem até o fim de uma passada: o que o jogo mudar no meio (a hora, o cenário que ainda monta) é reposto na seguinte
    while (feitos < TOTAL && (feitos < MINIMO || feitos % GRUPO || performance.now() - comeco < PRAZO)) {
      const eSol = dentro || feitos % GRUPO === 0, peso = dentro ? 1 : eSol ? GRUPO : GRUPO / (GRUPO - 1);
      if (eSol) { const k = doSol++, a = k * 2.39996, d = DISCO * Math.sqrt(parte(k, .7548776662)); rumo.copy(luz.rumo).addScaledVector(l1, Math.cos(a) * d).addScaledVector(l2, Math.sin(a) * d).normalize(); }
      else { const k = doCeu_++, y = CEU_BAIXO + (1 - CEU_BAIXO) * parte(k, .7548776662), a = 6.28318 * parte(k, .5698402910), h = Math.sqrt(1 - y * y); rumo.set(Math.cos(a) * h, y, Math.sin(a) * h); }
      // a luz do céu do jogo é metade céu, metade chão: a do chão continua igual; a do céu passa a vir de todos os lados, com sombra
      sol.color.copy(eSol ? luz.sol : luz.ceu); sol.intensity = peso * (eSol ? luz.forca : (1.06 - ESPALHADA) * 2 * luz.claro / (1 + CEU_BAIXO));
      hemisferio.color.copy(dentro ? luz.ceu : SOLTA); hemisferio.intensity = luz.claro; rebatida.rebate.value.copy(luz.rebate).multiplyScalar(eSol ? peso : 0);
      cena.fog.color.setRGB(...['r', 'g', 'b'].map(c => desfazer(THREE.MathUtils.clamp(luz.neblina[c], 0, 1) <= .04045 ? luz.neblina[c] / 12.92 : ((luz.neblina[c] + .055) / 1.055) ** 2.4)));
      apontar(rumo); luzDoSol.mapaSol.value = sol.shadow.map.texture; luzDoSol.temSol.value = 1; mostrar('praca'); halos.naFoto.value = 1; gente();
      virar((parte(feitos, .7548776662) - .5) * 2.4 / L, (parte(feitos, .5698402910) - .5) * 2.4 / A);
      renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(quadro); renderer.render(cena, camera);
      u.antes.value = soma.texture; renderer.setRenderTarget(outra); renderer.render(somar.cena, camera); [soma, outra] = [outra, soma]; feitos++;
      if (feitos % GRUPO === 0 && (feitos <= 12 || feitos % 12 === 0)) compor(feitos); else renderer.setRenderTarget(null);
      await terminou(gl); if (!seguir()) return null;
      andamento(.2 + .8 * Math.max(feitos / TOTAL, feitos < MINIMO ? 0 : (performance.now() - comeco) / PRAZO), 'Revelando a foto…');
    }
    compor(feitos);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = L; c.height = A; ceu.pintar(g, L, A); g.drawImage(tela, 0, 0);
    revelar.ultima = { passadas: feitos, segundos: (performance.now() - comeco) / 1000, L, A, triangulos: renderer.info.render.triangles }; return c;
  } finally {
    renderer.setRenderTarget(null); renderer.autoClear = true; for (const f of desfazeres.reverse()) f();
    sol.color.copy(luz.sol); sol.intensity = luz.forca; hemisferio.color.copy(luz.ceu); hemisferio.intensity = luz.claro; rebatida.rebate.value.copy(luz.rebate); cena.fog.color.copy(luz.neblina); apontar(luz.rumo);
  }
}
