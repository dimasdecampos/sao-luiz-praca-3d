// Gestos e foto: o botão 👋 abre acenar, dançar, bater palmas (os outros veem) e tirar uma foto da praça como ela está na tela.
export const GESTOS = [['👋', 'Acenar'], ['💃', 'Dançar'], ['👏', 'Palmas']];
export const GESTO = 100; // pela rede o gesto vai como uma frase pronta de número alto: GESTO + qual (sala.js)
const INTERVALO = 1500; // ms entre dois gestos

// fazer(n): o meu boneco faz o gesto e os outros ficam sabendo; fotografar(): promessa de um canvas com a imagem
export function gestos(area, { fazer, fotografar }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const caixa = novo('div', 'vista-gestos', area), menu = novo('div', 'gestos-menu', caixa), abrir = novo('button', 'gestos-abrir', caixa, '👋');
  abrir.title = 'Gestos e foto'; abrir.setAttribute('aria-label', 'Gestos e foto');
  const mostrar = sim => { menu.hidden = !sim; abrir.setAttribute('aria-expanded', sim); }; mostrar(false);
  abrir.addEventListener('click', () => { mostrar(menu.hidden); abrir.blur(); });
  let ultimo = -1e9;
  GESTOS.forEach(([emoji, nome], n) => novo('button', 'chip', menu, `${emoji} ${nome}`).addEventListener('click', ev => {
    ev.currentTarget.blur(); mostrar(false); if (performance.now() - ultimo < INTERVALO) return; ultimo = performance.now(); fazer(n);
  }));
  let tirando = false;
  const foto = async () => {
    mostrar(false); if (tirando) return; tirando = true; const tela = await fotografar().finally(() => { tirando = false; }), blob = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', .92)); if (blob) revelar(blob);
  };
  novo('button', 'chip', menu, '📷 Foto').addEventListener('click', foto);

  // a foto pronta: salvar ou compartilhar
  let fechar = () => {};
  function revelar(blob) {
    fechar();
    const url = URL.createObjectURL(blob), arquivo = new File([blob], 'praca-sao-luiz.jpg', { type: 'image/jpeg' });
    const el = novo('div', 'vista-foto', area); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sua foto na praça');
    const img = novo('img', '', el); img.src = url; img.alt = 'Foto da praça';
    const linha = novo('div', 'foto-botoes', el);
    if (navigator.canShare?.({ files: [arquivo] })) novo('button', 'chip', linha, '📤 Compartilhar').addEventListener('click', () => navigator.share({ files: [arquivo] }).catch(() => {}));
    const salvar = novo('a', 'chip', linha, '💾 Salvar'); salvar.href = url; salvar.download = arquivo.name;
    const x = novo('button', 'chip', linha, '✕ Fechar'); x.addEventListener('click', () => fechar()); x.focus();
    const tecla = ev => { if (ev.key === 'Escape') fechar(); }; addEventListener('keydown', tecla);
    fechar = () => { el.remove(); removeEventListener('keydown', tecla); URL.revokeObjectURL(url); fechar = () => {}; };
  }
  return { foto };
}
