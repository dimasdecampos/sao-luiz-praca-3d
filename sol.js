// O sol no céu, no lugar de verdade para São Luiz do Paraitinga: nasce, sobe e se põe onde se vê da praça. O rumo vem das mesmas contas da lua
// (lua.js). O mapa do jogo tem o norte certo, conferido com o OpenStreetMap; morros, casas e árvores o tapam como tapam o de verdade.
import * as THREE from 'three';

const GRAU = Math.PI / 180, LONGE = 370, RAIO = .8 * GRAU, ALCANCE = 24 * GRAU; // o disco é 3 vezes o de verdade, como a lua; ALCANCE: até onde vai o clarão
const suave = THREE.MathUtils.smoothstep;

export function solNoCeu(cena) {
  const u = { disco: { value: new THREE.Color() }, clarao: { value: new THREE.Color() }, forca: { value: 0 }, halo: { value: 0 } }, lado = 2 * LONGE * Math.tan(ALCANCE);
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }', // atrás de tudo o que é da cidade
    fragmentShader: `uniform vec3 disco, clarao; uniform float forca, halo; varying vec2 p;
      void main() {
        float d = length(p); if (d >= 1.) discard;
        const float R = ${(Math.tan(RAIO) / Math.tan(ALCANCE)).toFixed(5)}; float borda = max(fwidth(d), R * .12), cheio = 1. - smoothstep(R - borda, R + borda, d);
        float fora = 1. - d, h = (.8 * exp(-max(0., d - R) * 12.) + .42 * fora * fora) * fora * halo; // forte junto do disco, some aos poucos
        float a = max(cheio, h); gl_FragColor = vec4(mix(clarao, disco, max(cheio, h * h)) * a, a) * forca;
      }`,
  }));
  malha.name = 'sol'; malha.frustumCulled = false; malha.raycast = () => {}; cena.add(malha);
  const rumo = new THREE.Vector3(), cor = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // as cores vão direto para a tela, como as das nuvens
  const DISCO = [cor('#ffb45e'), cor('#fffdf3')], CLARAO = [cor('#ff9348'), cor('#fff6dc')];
  return {
    malha,
    // para: o rumo do sol, sem retoque nenhum. Devolve o rumo em que ele é visto
    acertar(para) {
      const h = Math.asin(THREE.MathUtils.clamp(para.y, -1, 1)) / GRAU, visto = h > -2 ? h + 1.02 / 60 / Math.tan((h + 10.3 / (h + 5.11)) * GRAU) : h; // o ar entorta a luz: no horizonte ele aparece meio grau mais alto
      const deitado = Math.hypot(para.x, para.z) || 1, c = Math.cos(visto * GRAU); rumo.set(para.x / deitado * c, Math.sin(visto * GRAU), para.z / deitado * c);
      const alto = suave(visto, 1, 16); u.disco.value.copy(DISCO[0]).lerp(DISCO[1], alto); u.clarao.value.copy(CLARAO[0]).lerp(CLARAO[1], alto);
      u.forca.value = suave(visto, -1.6, -.4); u.halo.value = .75 + .25 * alto; malha.visible = u.forca.value > .01;
      return rumo;
    },
    quadro(camera) { if (!malha.visible) return; malha.position.copy(camera.position).addScaledVector(rumo, LONGE); malha.lookAt(camera.position); },
  };
}
