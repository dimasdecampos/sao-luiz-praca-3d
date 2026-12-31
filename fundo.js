// O fundo da praça (o morro das casinhas, a mata, o pasto e as torres) sai embaçado e em baixa resolução (pedido do usuário, 24/12/2026).
// Primeiro os morros são desenhados numa imagem pequena, do ponto onde está a câmera; ela vai atrás de tudo, desfocada, e a praça é desenhada nítida por cima.
// Assim não há troca de imagem ao subir com o drone, e com a câmera parada a imagem nem é refeita.
import * as THREE from 'three';

export const RAIO_FUNDO = 105; // a partir daqui (metros do coreto) as coisas são do fundo
const LINHAS = 420, CAMADA = 1;
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// só os triângulos de perto de uma malha parada, com os mesmos vértices e material
export function soPerto(malha, centro, folga = 8) {
  const g = malha.geometry, p = g.attributes.position, t = g.index ? g.index.array : null, n = t ? t.length : p.count, l = [], nova = new THREE.BufferGeometry();
  for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(k => t ? t[i + k] : i + k); if (Math.min(...v.map(k => Math.hypot(p.getX(k) - centro.x, p.getZ(k) - centro.z))) < RAIO_FUNDO + folga) l.push(...v); }
  for (const nome in g.attributes) nova.setAttribute(nome, g.attributes[nome]); nova.setIndex(l);
  const m = new THREE.Mesh(nova, malha.material); m.receiveShadow = malha.receiveShadow; return m;
}

// longe: o que só entra na imagem do fundo; ceu: estrelas e lua, que ficam atrás dela; luzes: as da cena
export function fundo({ renderer, cena, centro, longe, ceu, luzes }) {
  const foto = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.SRGBColorSpace }), passo = new THREE.Vector2();
  for (const o of luzes) o.layers.enable(CAMADA);
  const meus = new Map(); let juntos = 0, antes = '', primeira = true;
  // o que entrou em `longe` depois (cidade.js monta o fundo aos poucos)
  const juntar = () => { for (const o of longe.slice(juntos)) { o.layers.enable(CAMADA); if (!meus.has(o.material)) meus.set(o.material, o.material.clone()); o.material = meus.get(o.material); } juntos = longe.length; antes = ''; primeira = true; };
  juntar(); // material só do fundo: dividido com o de perto, a placa trocaria de programa a cada quadro
  ceu.forEach((o, i) => { o.renderOrder = -3 + i * .1; }); // primeiro as estrelas, depois a lua, que as cobre
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { foto: { value: foto.texture }, passo: { value: passo } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, .999999, 1.); }', // no fundo de tudo
    fragmentShader: `uniform sampler2D foto; uniform vec2 passo; varying vec2 vUv;
      void main() { // o desfoque: nove leituras em volta
        vec4 c = texture2D(foto, vUv) * .25; vec2 x = vec2(passo.x, 0.), y = vec2(0., passo.y);
        c += (texture2D(foto, vUv + x) + texture2D(foto, vUv - x) + texture2D(foto, vUv + y) + texture2D(foto, vUv - y)) * .125;
        c += (texture2D(foto, vUv + x + y) + texture2D(foto, vUv + x - y) + texture2D(foto, vUv - x + y) + texture2D(foto, vUv - x - y)) * .0625;
        if (c.a < .004) discard;
        gl_FragColor = vec4(c.rgb / c.a, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor *= c.a;
      }` }));
  tela.name = 'fundo'; tela.renderOrder = -2; tela.frustumCulled = false; tela.raycast = () => {}; cena.add(tela);
  return {
    juntar,
    // a cada quadro, antes de desenhar
    quadro(camera, voando = false) { // voando: dentro do avião ou do helicóptero
      const p = camera.position, c = renderer.domElement, d = Math.hypot(p.x - centro.x, p.z - centro.z), fora = d > RAIO_FUNDO - 10 && (voando || p.y - centro.y < 45); // baixo e fora da praça, os morros podem ficar na frente dela: desenha tudo junto
      for (const o of longe) o.visible = fora; tela.visible = !fora; if (fora) { antes = ''; return; }
      const larg = Math.max(1, Math.round(LINHAS * c.width / c.height)); if (foto.width !== larg || foto.height !== LINHAS) { foto.setSize(larg, LINHAS); antes = ''; }
      const nitido = (1.5 - .7 * suave(30, 110, p.y - centro.y)) * (p.y - centro.y < 45 ? 1 - suave(75, RAIO_FUNDO - 10, d) : 1); passo.set(nitido / larg, nitido / LINHAS); // do alto, um pouco menos embaçado
      camera.updateMatrixWorld(); const n = v => v.toFixed(4), f = cena.fog, agora = [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, f.color.r, f.color.g, f.color.b, f.near, ...luzes.map(l => l.intensity)].map(n).join();
      if (agora === antes) return; antes = agora;
      const sombra = renderer.shadowMap.needsUpdate, camadas = camera.layers.mask; renderer.shadowMap.needsUpdate = false;
      for (const o of longe) o.visible = true; tela.visible = false; camera.layers.set(CAMADA);
      if (primeira) { cena.updateMatrixWorld(); primeira = false; } cena.matrixWorldAutoUpdate = false; // nada do fundo se mexe
      renderer.setRenderTarget(foto); renderer.render(cena, camera); renderer.setRenderTarget(null); cena.matrixWorldAutoUpdate = true;
      camera.layers.mask = camadas; for (const o of longe) o.visible = false; tela.visible = true; renderer.shadowMap.needsUpdate = sombra;
    },
  };
}
