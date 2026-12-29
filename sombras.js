// A sombra de quem anda: pessoas, cachorros e bonecões. A sombra das casas e das árvores é guardada e só se refaz quando o sol anda (cidade.js); a de quem
// se mexe muda a cada quadro. Aqui a silhueta de quem está perto do boneco é desenhada numa imagem pequena, vista do sol, e o piso (praca.js) a consulta.
import * as THREE from 'three';
import { melhoria } from './melhorias.js';

const CAMADA = 7, RAIO = 12, LADO = 1024; // RAIO: metros em volta do boneco
const imagem = new THREE.WebGLRenderTarget(LADO, LADO, { depthBuffer: false, generateMipmaps: false });
const uniformes = { gente: { value: imagem.texture }, paraGente: { value: new THREE.Matrix4() }, temGente: { value: 0 } };
const quem = [];

// grupo: o personagem inteiro, já montado. A mancha dos pés e o que for transparente não entram na silhueta
export function fazSombra(grupo) {
  grupo.traverse(o => { if (o.isMesh && ![].concat(o.material).some(m => m.transparent)) o.layers.enable(CAMADA); }); quem.push(grupo);
}

// o piso recebe a sombra: só tira a luz do sol, e por isso não escurece duas vezes onde já há sombra de casa ou de árvore
export function recebeGente(sh) {
  Object.assign(sh.uniforms, uniformes);
  sh.vertexShader = 'uniform mat4 paraGente;\nvarying vec2 vGente;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vGente = (paraGente * vec4(vMundo, 1.)).xy;');
  sh.fragmentShader = 'uniform sampler2D gente;\nuniform float temGente;\nvarying vec2 vGente;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if (temGente > 0.) {
      vec2 beira = min(vGente, 1. - vGente);
      if (min(beira.x, beira.y) > 0.) {
        const vec2 u = vec2(.8 / ${LADO}.); // quatro consultas: a beira da sombra sai macia
        float s = texture2D(gente, vGente + u).r + texture2D(gente, vGente - u).r + texture2D(gente, vGente + vec2(u.x, -u.y)).r + texture2D(gente, vGente + vec2(-u.x, u.y)).r;
        reflectedLight.directDiffuse *= 1. - s * .25 * smoothstep(0., .08, min(beira.x, beira.y));
      }
    }`);
}

export function sombrasDeGente(renderer, cena, rumoSol) {
  // uma cena só com os personagens, sem tirá-los da praça: a lista de filhos é trocada a cada quadro
  const palco = new THREE.Scene(); palco.matrixWorldAutoUpdate = false; palco.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, fog: false, depthTest: false });
  const olho = new THREE.OrthographicCamera(-RAIO, RAIO, RAIO, -RAIO, 1, 120), meio = new THREE.Vector3(), cor = new THREE.Color(), METADE = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); olho.layers.set(CAMADA);
  return centro => {
    const perto = melhoria.pessoas.value ? quem.filter(g => g.parent === cena && g.visible && Math.hypot(g.position.x - centro.x, g.position.z - centro.z) < RAIO + 8) : [];
    uniformes.temGente.value = perto.length ? 1 : 0; if (!perto.length) return;
    meio.copy(centro); olho.position.copy(meio).addScaledVector(rumoSol, 60); olho.lookAt(meio); olho.updateMatrixWorld();
    uniformes.paraGente.value.copy(METADE).multiply(olho.projectionMatrix).multiply(olho.matrixWorldInverse);
    for (const g of perto) g.updateMatrixWorld();
    palco.children = perto;
    const alvo = renderer.getRenderTarget(), auto = renderer.autoClear, refazer = renderer.shadowMap.needsUpdate, alfa = renderer.getClearAlpha(); renderer.getClearColor(cor);
    renderer.shadowMap.needsUpdate = false; renderer.autoClear = true; renderer.setClearColor(0, 1); renderer.setRenderTarget(imagem);
    renderer.render(palco, olho);
    renderer.setRenderTarget(alvo); renderer.setClearColor(cor, alfa); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = refazer; palco.children = [];
  };
}
export const fazemSombra = grupo => quem.includes(grupo);
// quem sai da praça (uma pessoa que foi embora, um boneco trocado) deixa de ser lembrado
export const semSombra = grupo => { const i = quem.indexOf(grupo); if (i >= 0) quem.splice(i, 1); };
