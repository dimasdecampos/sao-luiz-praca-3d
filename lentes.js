// As duas lentes especiais da câmera livre, feitas por cima do desenho pronto:
// - o olho de peixe (camera.userData.peixe, de 0 a 1): a imagem curva de um vidro bem redondo, com qualquer lente de camera-livre.js;
// - a grande angular dos fotógrafos (camera.userData.grande, de 0 a 1), 12 mm numa DSLR de quadro cheio: abre bem o campo com as linhas retas, e do vidro
//   de verdade vêm a curvinha de nada nas beiradas e os cantos um pouco mais escuros.
// As contas são em coordenadas da tela, de -1 a 1; o canto da tela nunca sai do lugar.
import * as THREE from 'three';

const PEIXE = 1.22, ABRE = .8; // olho de peixe: quanto as linhas se curvam (radianos até o canto); quanto a lente abre a mais, para o meio não ficar perto demais
const MM = 12, GRANDE = .34, CANTO = .42; // grande angular: a lente; a curva (cerca de 2%); quanto o canto escurece
const curva = camera => PEIXE * (camera.userData.peixe || 0) + GRANDE * (camera.userData.grande || 0);
// tangente da metade do campo na vertical. A tela em pé é a câmera virada: o lado de 36 mm do quadro fica em pé
const campo = camera => 12 / MM * THREE.MathUtils.clamp(1 / camera.aspect, 1, 1.5);
// o campo de visão, em graus, da lente de tantos mm com um tanto de cada uma das duas
export const grausDe = (mm, peixe, grande, camera) => THREE.MathUtils.radToDeg(2 * Math.atan((grande ? (12 / mm) ** (1 - grande) * campo(camera) ** grande : 12 / mm) * (1 + ABRE * peixe)));
// quanto maior o desenho é feito, para o meio ampliado não perder nitidez
export const reforco = camera => (camera.userData.peixe > .001 ? 1.5 : camera.userData.grande > .001 ? 1.25 : 1);

// de onde o desenho aparece (na tela, curvo) para onde ele foi feito (reto): para o toque
export function endireitar(p, camera) {
  const f = curva(camera); if (f < .001) return p;
  const a = camera.aspect, r = Math.hypot(p.x * a, p.y) / Math.hypot(a, 1), s = r < 1e-5 ? f / Math.tan(f) : Math.tan(r * f) / (r * Math.tan(f)); p.x *= s; p.y *= s; return p;
}
// e o contrário: onde aparece na tela um ponto do desenho (os nomes, o vídeo do telão)
export function curvar(p, camera) {
  const f = curva(camera); if (f < .001) return p;
  const a = camera.aspect, r = Math.hypot(p.x * a, p.y) / Math.hypot(a, 1), s = r < 1e-5 ? Math.tan(f) / f : Math.atan(r * Math.tan(f)) / (f * r); p.x *= s; p.y *= s; return p;
}

export function lentesEspeciais(renderer) {
  const tam = new THREE.Vector2(), zero = new THREE.Vector2(), cena = new THREE.Scene(), olho = new THREE.Camera(); let copia = null;
  const mat = new THREE.ShaderMaterial({
    uniforms: { foto: { value: null }, a: { value: 1 }, f: { value: 1 }, canto: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D foto; uniform float a, f, canto; varying vec2 p; void main() { float r = max(1e-5, length(p * vec2(a, 1.)) / length(vec2(a, 1.))); vec4 c = texture2D(foto, p * tan(r * f) / (r * tan(f)) * .5 + .5); float luz = 1. - canto * r * r * r; gl_FragColor = vec4(c.rgb * luz, 1. - (1. - c.a) * luz); }' // o escuro cobre também o céu, que fica atrás do desenho
    });
  const folha = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat); folha.frustumCulled = false; cena.add(folha);
  return {
    // depois de desenhar a praça: copia o desenho e o põe de volta, passado pela lente
    quadro(camera) {
      const f = curva(camera); if (f < .001) { if (copia) { copia.dispose(); copia = null; } return; }
      renderer.getDrawingBufferSize(tam);
      if (!copia || copia.image.width !== tam.x || copia.image.height !== tam.y) { copia?.dispose(); copia = new THREE.FramebufferTexture(tam.x, tam.y); copia.minFilter = copia.magFilter = THREE.LinearFilter; }
      renderer.copyFramebufferToTexture(zero, copia); mat.uniforms.foto.value = copia; mat.uniforms.a.value = camera.aspect; mat.uniforms.f.value = f; mat.uniforms.canto.value = CANTO * (camera.userData.grande || 0); renderer.render(cena, olho);
    },
  };
}

// o vídeo do telão é uma página atrás do desenho, e página não se curva: ele é posto no lugar certo e aumentado o bastante para encher o buraco curvo.
// tela: matriz do plano do telão (metros, z = 0) para pixels; L, A: o tamanho dele. Devolve o ajuste, em pixels, e quanto aumentar
const h = new THREE.Matrix3(), v = new THREE.Vector3(), j = new THREE.Matrix4();
export function noTelao(camera, tela, L, A, W, H) {
  if (curva(camera) < .001) return null;
  const e = tela.elements, c = { x: 0, y: 0 }, vai = (x, y) => { c.x = x / W * 2 - 1; c.y = 1 - y / H * 2; curvar(c, camera); return [(c.x + 1) * W / 2, (1 - c.y) * H / 2]; };
  h.set(e[0], e[4], e[12], e[1], e[5], e[13], e[3], e[7], e[15]);
  const x0 = e[12] / e[15], y0 = e[13] / e[15], [cx, cy] = vai(x0, y0), [ax, ay] = vai(x0 + 1, y0), [bx, by] = vai(x0, y0 + 1), a = ax - cx, b = bx - cx, d = ay - cy, g = by - cy, det = a * g - b * d; // perto do meio do telão, a curva é quase uma mudança de tamanho
  j.set(a, b, 0, cx - a * x0 - b * y0, d, g, 0, cy - d * x0 - g * y0, 0, 0, 1, 0, 0, 0, 0, 1);
  const volta = h.clone().invert(); let cresce = 1;
  for (let i = -2; i <= 2; i++) for (const q of [[i / 2, 1], [i / 2, -1], [1, i / 2], [-1, i / 2]]) {
    v.set(q[0] * L / 2, q[1] * A / 2, 1).applyMatrix3(h); if (v.z <= 0) continue;
    const [px, py] = vai(v.x / v.z, v.y / v.z), dx = px - cx, dy = py - cy; v.set(x0 + (g * dx - b * dy) / det, y0 + (a * dy - d * dx) / det, 1).applyMatrix3(volta);
    if (v.z * volta.determinant() !== 0) cresce = Math.max(cresce, Math.abs(v.x / v.z) / (L / 2), Math.abs(v.y / v.z) / (A / 2));
  }
  return { ajuste: j, cresce: Math.min(1.6, cresce) };
}
