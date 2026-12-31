// As nuvens: uma cúpula em volta da câmera, com o desenho tirado de uma imagem pequena que se repete. Só é calculada onde aparece céu, porque a praça
// é desenhada antes e a tapa. Duas camadas andam em passos diferentes, e por isso as nuvens mudam de forma devagar.
import * as THREE from 'three';

const T = 256;
// manchas de vários tamanhos, sem emenda nas beiras: T x T valores de 0 a 1 (o piso da praça também usa: praca.js)
let pronto = null;
export function ruido() {
  if (pronto) return pronto;
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, soma = new Float32Array(T * T); let total = 0;
  for (let o = 0; o < 6; o++) {
    const n = 4 << o, f = .56 ** o, grade = Float32Array.from({ length: n * n }, r); total += f;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const u = x / T * n, v = y / T * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), g = (k, l) => grade[(l % n) * n + k % n];
      soma[y * T + x] += f * ((g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q);
    }
  }
  return (pronto = soma.map(v => Math.max(0, Math.min(1, (v / total - .5) * 1.7 + .5))));
}
function manchas() {
  const px = new Uint8Array(T * T * 4); ruido().forEach((v, i) => px.fill(255 * v, i * 4, i * 4 + 4));
  const t = new THREE.DataTexture(px, T, T); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function nuvens(cena) {
  const cor = (...l) => l.map(c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)); // as cores vão direto para a tela, como as do céu (jogo.css)
  const CLARO = cor('#ffffff', '#ffc9a0', '#3a4666'), ESCURO = cor('#93a5bb', '#7d5a78', '#141c34');
  const u = { mapa: { value: manchas() }, a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, sol: { value: new THREE.Vector3(0, 1, 0) }, disco: { value: new THREE.Vector3(0, 1, 0) }, claro: { value: CLARO[0].clone() }, escuro: { value: ESCURO[0].clone() }, forca: { value: 1 } };
  const malha = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 12, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 rumo; void main() { rumo = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99998; }', // atrás de tudo, também da serra
    fragmentShader: `uniform sampler2D mapa; uniform vec2 a, b; uniform vec3 sol, disco, claro, escuro; uniform float forca; varying vec3 rumo;
      float densa(vec2 p) { return texture2D(mapa, p + a).r * .68 + texture2D(mapa, p * 2.7 + b).r * .32; }
      void main() {
        vec3 d = normalize(rumo); float some = smoothstep(.02, .14, d.y); if (some <= 0.) discard;
        vec2 p = d.xz / (d.y + .34) * .42; float n = densa(p), cheia = smoothstep(.5, .59, n); if (cheia <= .003) discard;
        float luz = clamp(.8 + (n - densa(p + sol.xz * .035)) * 4. - (n - .56) * 2.6, 0., 1.); // clara do lado do sol, cinzenta no miolo e do outro lado
        float volta = pow(max(0., dot(d, disco)), 6.) * .35 * (1. - cheia * .6); // a beira acende perto do sol
        float alfa = cheia * some * forca * (1. - .5 * smoothstep(.985, 1., dot(d, disco)) * (1. - .6 * cheia * smoothstep(.62, .75, n))); // na frente do sol, a nuvem fina deixa passar o clarão
         gl_FragColor = vec4(min(vec3(1.), mix(escuro, claro, luz) + claro * volta) * alfa, alfa);
      }`,
  }));
  malha.name = 'nuvens'; malha.frustumCulled = false; malha.raycast = () => {}; cena.add(malha);
  const mistura = (alvo, [dia, por, noite], t, n) => alvo.copy(dia).lerp(por, t).lerp(noite, n);
  return {
    malha,
    // t: quanto é pôr do sol; n: quanto é noite; sol: de onde vem a luz; disco: onde ele aparece no céu (sol.js)
    acertar(t, n, sol, disco) { mistura(u.claro.value, CLARO, t, n); mistura(u.escuro.value, ESCURO, t, n); u.sol.value.copy(sol); u.disco.value.copy(n < 1 ? disco : sol); u.forca.value = .95 - .4 * n; }, // à noite, ralas: as estrelas aparecem
    quadro(ms, camera) { const s = ms / 1000; malha.position.copy(camera.position); u.a.value.set(-s * .0011 % 1, -s * .0004 % 1); u.b.value.set(-s * .0041 % 1, s * .0006 % 1); },
  };
}
