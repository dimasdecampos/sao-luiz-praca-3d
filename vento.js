// A brisa da praça: as pontas das folhas, as palmas dos jerivás e o capim balançam. É uma conta na placa, por ponta: nada é refeito a cada quadro.
// As rajadas passam de um lado para o outro da praça, e tudo se repete sem emenda a cada VOLTA segundos.
const VOLTA = 600, W = (2 * Math.PI / VOLTA).toFixed(8);
export const vento = { value: 0 };
export const ventar = ms => { vento.value = ms / 1000 % VOLTA; };
// brisa(p, solto): quanto a ponta em p (metros) sai do lugar; solto: o balanço mais forte, em metros
export const BRISA = `uniform float vento;
vec3 brisa(vec3 p, float solto) {
  float rajada = .5 + .5 * sin(vento * ${W} * 23. - p.x * .06 - p.z * .03), forca = solto * (.3 + .7 * rajada * rajada);
  float a = sin(vento * ${W} * 118. + p.x * .4 + p.z * .3), b = sin(vento * ${W} * 367. + p.x * 2.3 + p.y * 1.7 + p.z * 2.9);
  return vec3(.35 * rajada + a * .5 + b * .3, b * .25 - a * .1, a * .3 - b * .3) * forca;
}
`;
