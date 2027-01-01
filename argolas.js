// Corrida das argolas: no aviãozinho, passar por 16 argolas no céu da praça, na ordem, no menor tempo. O relógio começa na primeira.
// Só neste aparelho; o recorde fica guardado no navegador.
import * as THREE from 'three';
import { rotular } from './icones.js';

const VOLTA = 8, RAIO = 1.9, MARGEM = 10, CHAVE = 'praca-argolas-recorde';
const ler = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } };
export const completou = () => ler() > 0; // já passou por todas alguma vez neste aparelho: é o que libera virar bonecão (gigante.js)
const gravar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem guardar, o jogo segue */ } };
const tempo = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

// voo: os brinquedos (brinquedos.js); limites: o contorno da praça; chao: altura do piso no centro
export function argolas(cena, casca, { voo, centro, limites, chao }) {
  const borda = a => { // do centro até a beirada da praça, nessa direção
    const dx = Math.cos(a), dz = Math.sin(a); let perto = 60;
    limites.forEach(([ax, az], i) => { const [bx, bz] = limites[(i + 1) % limites.length], ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) return; const t = ((ax - centro.x) * ez - (az - centro.z) * ex) / den, u = ((ax - centro.x) * dz - (az - centro.z) * dx) / den; if (t > 0 && u >= 0 && u <= 1) perto = Math.min(perto, t); });
    return perto;
  };
  // a primeira volta por fora; a segunda por dentro e mais alta
  const pontos = Array.from({ length: VOLTA * 2 }, (_, i) => { const a = i / VOLTA * Math.PI * 2, dentro = i >= VOLTA, r = THREE.MathUtils.clamp(borda(a) - MARGEM, 11, 24) * (dentro ? .8 : 1); return new THREE.Vector3(centro.x + Math.cos(a) * r, chao + (dentro ? 16 : 12) + Math.sin(i * 1.7) * 2, centro.z + Math.sin(a) * r); });
  const rumos = pontos.map((p, i) => { const de = pontos[Math.max(0, i - 1)], ate = pontos[Math.min(pontos.length - 1, i + 1)]; return new THREE.Vector3().subVectors(ate, de).setY(0).normalize(); });

  const placar = document.createElement('p'), recado = document.createElement('p'), botao = document.createElement('button'); placar.className = recado.className = 'jogo-placar argolas-placar'; recado.setAttribute('role', 'status'); placar.hidden = recado.hidden = true; casca.aqui.before(placar, recado);
  botao.type = 'button'; botao.className = 'chip'; botao.hidden = true; voo.caixa?.append(botao);
  let vez = -1, relogio = 0, some = 0, malhas = null, seta = null, estouro = 0, t = 0; const antes = new THREE.Vector3(), v = new THREE.Vector3(); // vez: a argola que falta, ou -1 fora da corrida
  const dizer = (texto, s = 6) => { recado.textContent = texto; recado.hidden = false; some = s; };
  function montar() {
    const geo = new THREE.TorusGeometry(RAIO, .13, 8, 32), cor = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
    malhas = [['#ffc21a', 1], ['#ffffff', .6], ['#ffffff', .3], ['#7be04a', .7]].map(([c, o]) => { const m = new THREE.Mesh(geo, cor(c, o)); m.visible = false; cena.add(m); return m; }); // a da vez, as duas seguintes e a que acabou de passar
    seta = new THREE.Mesh(new THREE.ConeGeometry(.13, .42, 8).rotateX(Math.PI / 2), cor('#ffc21a', 1)); seta.visible = false; cena.add(seta);
  }
  const pondo = (m, i) => { m.visible = i < pontos.length; if (m.visible) { m.position.copy(pontos[i]); m.rotation.y = Math.atan2(rumos[i].x, rumos[i].z); m.scale.setScalar(1); } };
  const arrumar = () => { for (let k = 0; k < 3; k++) pondo(malhas[k], vez + k); };
  function parar() { vez = -1; if (malhas) { for (const m of malhas) m.visible = false; seta.visible = false; } }
  botao.addEventListener('click', () => {
    botao.blur(); if (vez >= 0) { parar(); recado.hidden = true; return; }
    if (!malhas) montar(); vez = 0; relogio = estouro = 0; antes.copy(voo.em.pos); arrumar(); dizer('Siga a seta e passe pela argola amarela. O tempo começa na primeira.');
  });
  return {
    filmados: () => (malhas ? [...malhas, seta].map(grupo => ({ grupo, tudo: true })) : []), // para o vídeo (video.js)
    get vez() { return vez; }, get alvo() { return pontos[vez]; }, pontos,
    quadro(dt) {
      t += dt; if (!recado.hidden && (some -= dt) < 0) recado.hidden = true;
      const no = voo.voa && voo.em.tipo === 'aviao'; if (vez >= 0 && !no) { parar(); recado.hidden = true; }
      if (vez >= 0) {
        const p = voo.em.pos, alvo = pontos[vez], n = rumos[vez]; if (vez) relogio += dt;
        // atravessou o plano da argola neste quadro, por dentro dela? Vale dos dois lados
        const a = v.subVectors(antes, alvo).dot(n), b = v.subVectors(p, alvo).dot(n);
        if (a * b <= 0 && a !== b && v.lerpVectors(antes, p, a / (a - b)).distanceTo(alvo) < RAIO + .35) {
          pondo(malhas[3], vez); estouro = .5; vez++;
          if (vez === pontos.length) { const velho = ler(), s = Math.round(relogio * 10) / 10, melhor = !velho || s < velho; if (melhor) gravar(s); parar(); malhas[3].visible = true; dizer(`Todas as argolas em ${tempo(s)}! ${melhor ? 'É o seu recorde.' : `Seu recorde é ${tempo(velho)}.`}${velho ? '' : ' Você liberou os bonecões: desça e abra Mais, Ser um bonecão!'}`, velho ? 10 : 16); }
          else arrumar();
        }
        antes.copy(p);
        if (vez >= 0) { seta.visible = true; seta.position.copy(p); seta.position.y += .95; seta.lookAt(pontos[vez]); malhas[0].scale.setScalar(1 + Math.sin(t * 5) * .04); }
      }
      if (estouro > 0) { estouro -= dt; malhas[3].scale.setScalar(1 + (.5 - estouro) * 1.2); malhas[3].material.opacity = Math.max(0, estouro * 1.4); if (estouro <= 0) malhas[3].visible = false; }
      placar.hidden = vez < 0; if (vez >= 0) { const s = `Argola ${vez + 1} de ${pontos.length} · ${tempo(relogio)}`; if (placar.textContent !== s) placar.textContent = s; }
      botao.hidden = !no; rotular(botao, vez >= 0 ? 'fechar' : 'tempo', vez >= 0 ? 'Parar corrida' : 'Argolas');
    },
  };
}
