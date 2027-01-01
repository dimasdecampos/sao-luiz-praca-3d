// A sensação de velocidade de quem dirige: a lente abre e a câmera chega perto conforme o carro corre, a imagem se inclina nas curvas, treme nas pancadas, e riscos de vento passam dos lados.
// Nada aqui muda a direção do carro. Quem pediu menos movimento no aparelho fica só com os riscos mais fracos.
import * as THREE from 'three';

const N = 46, lim = THREE.MathUtils.clamp, suave = THREE.MathUtils.smoothstep;
export function veloz(cena, camera) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), pos = new Float32Array(N * 6), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const riscos = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); riscos.frustumCulled = false; riscos.visible = false; riscos.renderOrder = 4; cena.add(riscos);
  const p = Array.from({ length: N }, () => ({ f: Math.random() * 16 - 3, a: Math.random() * 6.283, r: 1.5 + Math.random() * 2.6 })); let k = 0, torto = 0, susto = 0, t = 0;
  return {
    riscos,
    get forca() { return k; },
    // antes de desenhar. v: m/s; vira: -1 a 1; turbo: ligado; pancada: a força da batida deste quadro
    quadro(dt, dirige, { v = 0, vira = 0, turbo = false, pancada = 0, rumo = 0, x = 0, y = 0, z = 0 } = {}) {
      t += dt; const quer = dirige ? suave(v, 3, 11) * (turbo ? 1 : .72) : 0; k += (quer - k) * (1 - Math.exp(-dt * (quer > k ? 3.2 : 2.2))); if (k < .002 && !dirige) k = 0; const c = calmo.matches ? 0 : 1, zoom = 1 - .2 * k * c;
      if (Math.abs(camera.zoom - zoom) > .0004 || (zoom === 1 && camera.zoom !== 1)) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
      torto += ((dirige ? vira * Math.min(1, v / 8) * .045 : 0) - torto) * (1 - Math.exp(-dt * 5)); susto = Math.max(susto * Math.exp(-dt * 7), Math.min(1, pancada / 7)); const treme = c * (susto * .022 + (turbo ? .0022 * k : 0));
      if (c && (Math.abs(torto) > .0005 || treme > .0003)) { camera.rotateZ(torto + Math.sin(t * 61) * treme); camera.rotateX(Math.sin(t * 47 + 1) * treme * .7); camera.updateMatrixWorld(); }
      const forte = lim((k - .45) / .55, 0, 1) * (c ? 1 : .4); riscos.visible = forte > .02; if (!riscos.visible) return; riscos.material.opacity = forte * .34; const s = Math.sin(rumo), o = Math.cos(rumo), comp = .25 + v * .075;
      p.forEach((q, i) => { q.f -= v * 1.5 * dt; if (q.f < -4) { q.f += 16; q.a = Math.random() * 6.283; q.r = 1.5 + Math.random() * 2.6; } const l = Math.cos(q.a) * q.r, h = Math.abs(Math.sin(q.a)) * q.r * .8 + .15, X = x + o * l, Z = z - s * l; pos.set([X + s * q.f, y + h, Z + o * q.f, X + s * (q.f + comp), y + h, Z + o * (q.f + comp)], i * 6); }); geo.attributes.position.needsUpdate = true;
    },
  };
}
