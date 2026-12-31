// A lua de verdade no céu de São Luiz do Paraitinga: onde está agora, a fase, a inclinação da parte acesa e as manchas viradas como se vê do
// Hemisfério Sul. As contas são as fórmulas curtas do Astronomical Almanac (erro menor que 1 grau), sem internet.
import * as THREE from 'three';

const GRAU = Math.PI / 180, seno = g => Math.sin(g * GRAU), cosseno = g => Math.cos(g * GRAU);
const LONGE = 370, RAIO = LONGE * Math.tan(.78 * GRAU), HALO = 5; // 3 vezes o tamanho de verdade, para aparecer no celular; HALO: o clarão em volta, em raios

// rumos no jogo (x para leste, y para cima, z para sul) da lua, do sol e do norte da lua; altura em graus, acesa de 0 (nova) a 1 (cheia)
export function astros(ms, lat, lon) {
  const d = ms / 864e5 - 10957.5, T = d / 36525, eixo = 23.439 - .013 * T, sideral = 280.4606 + 360.98564737 * d + lon;
  const rumo = (l, b) => { // da eclíptica para o céu do lugar
    const x = cosseno(b) * cosseno(l), y0 = cosseno(b) * seno(l), z0 = seno(b), y = y0 * cosseno(eixo) - z0 * seno(eixo), polo = y0 * seno(eixo) + z0 * cosseno(eixo);
    const meio = x * cosseno(sideral) + y * seno(sideral), leste = y * cosseno(sideral) - x * seno(sideral);
    return new THREE.Vector3(leste, seno(lat) * polo + cosseno(lat) * meio, -(cosseno(lat) * polo - seno(lat) * meio));
  };
  const g = 357.528 + 35999.05 * T, sol = rumo(280.46 + 36000.77 * T + 1.915 * seno(g) + .02 * seno(2 * g), 0);
  const a = 135 + 477198.87 * T, b = 259.3 - 413335.36 * T, c = 235.7 + 890534.22 * T, e = 269.9 + 954397.74 * T;
  const lua = rumo(218.32 + 481267.881 * T + 6.29 * seno(a) - 1.27 * seno(b) + .66 * seno(c) + .21 * seno(e) - .19 * seno(357.5 + 35999.05 * T) - .11 * seno(186.5 + 966404.03 * T),
    5.13 * seno(93.3 + 483202.02 * T) + .28 * seno(228.2 + 960400.89 * T) - .28 * seno(318.3 + 6003.15 * T) - .17 * seno(217.6 - 407332.21 * T));
  const acesa = (1 - lua.dot(sol)) / 2;
  lua.y -= seno(.9508 + .0518 * cosseno(a) + .0095 * cosseno(b) + .0078 * cosseno(c) + .0028 * cosseno(e)); lua.normalize(); // vista do chão, e não do centro da Terra
  return { lua, sol, norte: rumo(0, 90), altura: Math.asin(lua.y) / GRAU, acesa };
}

// a face da lua com o norte para cima: mares [longitude, latitude, largura, altura, força] e crateras claras [longitude, latitude, raio]
const MARES = [[-16, 33, .3, .27, .8], [18, 28, .18, .17, .85], [31, 8, .23, .19, .9], [59, 17, .08, .11, .95], [51, -8, .13, .2, .75], [35, -15, .1, .1, .7], [-17, -21, .22, .16, .7], [-39, -24, .11, .11, .8],
  [-55, 18, .2, .4, .8], [-45, -2, .2, .2, .65], [-23, -10, .14, .11, .7], [-31, 7, .18, .13, .55], [4, 13, .08, .07, .6], [0, 57, .4, .045, .55]];
const CRATERAS = [[-11, -43, .07], [-20, 10, .05], [-38, 8, .035], [-47, 24, .03], [61, -9, .03], [16, -70, .04]];
function face() {
  const N = 256, tela = document.createElement('canvas'); tela.width = tela.height = N; const g = tela.getContext('2d');
  let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mancha = (x, y, rx, ry, cor, f) => { g.save(); g.translate(N / 2 * (1 + x), N / 2 * (1 - y)); g.scale(rx * N / 2, ry * N / 2); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(${cor},${f})`); d.addColorStop(.62, `rgba(${cor},${f * .85})`); d.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const onde = (lo, la) => [cosseno(la) * seno(lo), seno(la)];
  g.fillStyle = '#efe9da'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) mancha(r() * 2 - 1, r() * 2 - 1, .02 + r() * .07, .02 + r() * .07, r() < .5 ? '255,253,246' : '190,183,170', .22);
  for (const [lo, la, rx, ry, f] of MARES) { const [x, y] = onde(lo, la); mancha(x, y, rx * 1.4, ry * 1.4, '140,139,143', f * .62); for (let i = 0; i < 7; i++) mancha(x + (r() - .5) * rx * 1.9, y + (r() - .5) * ry * 1.9, rx * (.4 + r() * .5), ry * (.4 + r() * .5), '132,132,139', f * .22); }
  { const [x, y] = onde(-11, -43); g.strokeStyle = 'rgba(255,253,246,.2)'; for (let i = 0; i < 11; i++) { const a = i * .571 + r() * .3, l = .3 + r() * .6; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(N / 2 * (1 + x), N / 2 * (1 - y)); g.lineTo(N / 2 * (1 + x + Math.cos(a) * l), N / 2 * (1 - y - Math.sin(a) * l)); g.stroke(); } } // os raios da cratera Tycho
  for (const [lo, la, t] of CRATERAS) { const [x, y] = onde(lo, la); mancha(x, y, t * 1.5, t * 1.5, '255,254,248', .8); }
  const t = new THREE.CanvasTexture(tela); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export function lua(cena) {
  const u = { face: { value: face() }, sol: { value: new THREE.Vector3() }, noite: { value: 0 }, forca: { value: 0 }, acesa: { value: 0 }, baixa: { value: 0 } };
  // sem mistura: o disco apaga as estrelas de trás e deixa ver o céu, que fica atrás do desenho
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(2 * RAIO * HALO, 2 * RAIO * HALO), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: `varying vec2 p; void main() { p = (uv * 2. - 1.) * ${HALO.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `uniform sampler2D face; uniform vec3 sol; uniform float noite, forca, acesa, baixa; varying vec2 p;
      void main() {
        float d = length(p), borda = fwidth(d), disco = 1. - smoothstep(1. - borda, 1. + borda * .5, d);
        vec3 n = vec3(p, sqrt(max(0., 1. - d * d))), cara = texture2D(face, p * .5 + .5).rgb;
        float luz = smoothstep(-.02, .22, dot(n, sol));
        vec3 cor = cara * mix(vec3(1.), vec3(1., .74, .46), baixa);
        float claro = dot(cara, vec3(.333));
        float a = mix(.85 * smoothstep(.25, 1., claro), 1., noite) * luz; // de dia, as manchas ficam da cor do céu
        vec3 c = mix(vec3(1.), cor, noite) * a;
        float cinza = (1. - luz) * noite * .13 * (1. - acesa) * claro; // a parte escura, clareada pela Terra
        c += vec3(.62, .72, .9) * cinza; a += cinza;
        float h = max(0., 1. - (d - 1.) / ${(HALO - 1).toFixed(1)}); h = h * h * h * .2 * noite * acesa * acesa * (1. - disco); // o clarão em volta
        gl_FragColor = vec4(c * disco + mix(vec3(.72, .8, 1.), vec3(1., .78, .55), baixa) * h, a * disco + h) * forca;
      }`,
  }));
  malha.name = 'lua'; malha.frustumCulled = false; malha.raycast = () => {}; cena.add(malha);
  const rumo = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(), suave = THREE.MathUtils.smoothstep;
  return {
    malha,
    // noite de 0 a 1. Devolve quanto a lua clareia a praça, de 0 a 1
    acertar(ms, lat, lon, noite) {
      const a = astros(ms, lat, lon); rumo.copy(a.lua).multiplyScalar(LONGE);
      z.copy(a.lua).negate(); x.crossVectors(a.norte, z).normalize(); y.crossVectors(z, x); malha.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
      u.sol.value.set(a.sol.dot(x), a.sol.dot(y), a.sol.dot(z)); u.noite.value = noite; u.acesa.value = a.acesa; u.baixa.value = 1 - suave(a.altura, 2, 16);
      u.forca.value = suave(a.altura, -1.5, 1) * (noite + (1 - noite) * suave(a.acesa, .02, .12)); // de dia, a lua fininha some no clarão do sol
      malha.visible = u.forca.value > .01;
      return a.acesa ** 2 * suave(a.altura, 0, 20);
    },
    quadro(camera) { malha.position.copy(camera.position).add(rumo); },
  };
}
