// A cor de fotografia: em vez de cortar o que passa do branco, a luz forte se achata aos poucos, como no filme; as sombras ganham um pouco de
// contraste e as cores muito vivas perdem a cara de plástico. É uma conta curta no fim de cada material: não desenha a tela de novo.
import * as THREE from 'three';

THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color = max(color * toneMappingExposure, 0.);
  color = mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, .9);
  color *= (1.1 * color + .01) / (color + .03); // contraste: escurece as sombras e quase não mexe no resto
  vec3 passa = max(color - .5, 0.) * 2.;
  return min(color, .5) + .5 * (1. - exp(-passa));
}`);

export const corDeFoto = renderer => { renderer.toneMapping = THREE.CustomToneMapping; };
