// A cena exata do vídeo na foto. A página não pode ler a imagem do tocador do YouTube, mas no computador o Chrome e o Edge deixam copiar a
// própria aba, se a pessoa autorizar. A cópia dura um instante, fica só no aparelho e para assim que a foto sai.
export const podeCapturar = () => 'CropTarget' in self && !!navigator.mediaDevices?.getDisplayMedia && matchMedia('(pointer: fine)').matches;

// promessa de um canvas com o que está em area, sem os botões; null se a pessoa não autorizou ou não deu certo
export async function capturar(area) {
  let fluxo;
  try { fluxo = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', cursor: 'never' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' }); } catch { return null; }
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  area.classList.add('fotografando');
  try {
    if (fluxo.getVideoTracks()[0].getSettings().displaySurface !== 'browser') return null;
    await fluxo.getVideoTracks()[0].applyConstraints({ cursor: 'never' }).catch(() => {}); // sem o ponteiro do mouse na foto
    const v = document.createElement('video'); v.muted = true; v.srcObject = fluxo; await v.play();
    await espera(700); // o navegador abre a faixa de aviso e a página muda de tamanho
    await Promise.race([new Promise(ok => v.requestVideoFrameCallback(ok)), espera(1000)]);
    const r = area.getBoundingClientRect(), e = v.videoWidth / innerWidth; if (!e) return null;
    const c = document.createElement('canvas'); c.width = Math.round(r.width * e); c.height = Math.round(r.height * e);
    c.getContext('2d').drawImage(v, r.left * e, r.top * e, r.width * e, r.height * e, 0, 0, c.width, c.height); return c;
  } catch { return null; } finally { for (const t of fluxo.getTracks()) t.stop(); area.classList.remove('fotografando'); }
}
