# São Luiz do Paraitinga em 3D

Jogo de navegador: a Praça Dr. Oswaldo Cruz em 3D para passear com o próprio boneco (abre já na praça). Projeto separado do site do Carnaval (`../carnavalslp`), de onde veio o começo; o que mudar aqui não muda lá.

HTML, CSS e JavaScript puros (Three.js), sem build.

Testar: `python servidor.py` e abrir http://localhost:8123 (no celular, o IP do computador na mesma rede, porta 8123).

- `cidade.js`: terreno, construções, câmera que segue o boneco e o teclado.
- `praca.js`: piso, calçadas e meio-fio, ruas de bloquete, faixas, canteiros, árvores, bancos, postes e o busto (referência: Street View 2025/2026, satélite e OpenStreetMap). `entorno.js`: as outras casas em volta da praça e ao lado da Matriz, levantadas das plantas reais: cada quadra vira uma fileira de lotes de frente para a rua, sem casa por cima de casa, e só entra a primeira fileira (a que se vê andando pela praça, pelo largo e pela pracinha).
- `camera-livre.js`: a câmera livre (botão 🎥): desliza, sobe, desce e gira em volta do ponto tocado; tem lentes de 10 a 85 mm, guardadas em cada ângulo e misturadas na passagem, o 👀 Olhar daqui (a câmera fica no lugar e o arrasto vira só o olhar; perto do chão já abre assim) e dois botões de lente especial (`lentes.js`): o olho de peixe, que vale com qualquer lente, e a grande angular de fotógrafo, 12 mm, linhas retas; tem foto e esconde os botões para gravar cenas.
- `ladeira.js`: a R. Monsenhor Ignácio Gioia, atrás da Matriz, até o Largo do Rosário, casa por casa. `carvalho.js`: a R. do Carvalho, a paralela de baixo. `rosario.js`: a igreja do Rosário. `ladeira-relevo.js`: as alturas e as medidas das ruas (Street View jul. 2025; telhados pelos voos de drone).
- `modelos.js`: igrejas, coretos e cruzeiro. `casario.js`: casarões da praça (fachadas desenhadas uma a uma).
- `passeio.js`: o boneco e a área onde se pode andar. `sala.js`: as outras pessoas (Supabase Realtime, nada gravado, salas próprias `jogo3d-`). `conversa.js`: balões com frases prontas.
- `projetor.js`: o cinema do coreto, projetor e telão com os vídeos do painel, pelo tocador do YouTube; o filme é o mesmo para todos na sala. Sem filme, fica guardado embaixo do piso; sobe quando alguém pede ou 5 minutos antes da programação.
- `programa.js`: a lista de vídeos e a programação com horário do cinema, cadastradas em slparaitinga.com/admin (aba Cinema da praça; tabelas `praca_videos` e `praca_sessoes`). No horário, a programação tem prioridade sobre o que os visitantes escolhem.
- `exposicao.js`: a exposição de fotos na pracinha ao lado da Matriz (uma câmera de tripé que abre o círculo de fotos, 360 graus, em volta do boneco), com as fotos de foto.slparaitinga.com da categoria "Exposição da praça"; sem ela, todas. As categorias do site giram junto, em plaquinhas embaixo das fotos, e filtram o que aparece. Em quadrado, enchendo um globo; as panorâmicas ficam de fora.
- `circulo.js`: o círculo de fotos ou painéis que flutua em volta do boneco, 360 graus, com a praça esmaecida atrás. Tem a sua fita para o vídeo (`video.js`): anota as peças na filmagem e as desenha de novo na montagem.
- `rio.js`: a régua do Rio Paraitinga, com o nível ao vivo da SP Águas (mesmas cotas do portal, `rio-nivel.js`), e os painéis: agora, a bacia (as réguas de cima, cotas de `monitora_rio_slp`), cotas, 24 horas, 30 dias, maiores cheias e meses (do Monitor dos Rios).
- `lua.js`: a lua de verdade sobre São Luiz (posição, fase, inclinação e manchas, de dia e de noite), 3 vezes maior que a real; `noite.js` clareia a praça conforme ela. `?data=2026-12-31&hora=21` mostra outro dia e hora.
- `sol.js`: o sol no céu, na posição de verdade sobre São Luiz (a mesma conta da lua), 3 vezes maior que o real. A luz da praça (`noite.js`) segue o mesmo sol, com dois retoques explicados lá.
- `doca.js`: a casca dos botões: a barra de baixo (Lugares, Falar, Foto, Gestos, Personagem), as ações do lugar onde o boneco está, o menu Mais, as janelas (uma por vez) e os cartões de Lugares (`img/lugares/`).
- `icones.js`: os ícones dos botões (Lucide, licença ISC).
- `lib/`: three.js, supabase-js e mp4-muxer guardados aqui, sem depender de servidor de fora.
- `agenda.js`: a agenda da cidade no coreto (hoje, próximos 7 dias e cada atração com o cartaz), com os dados e as regras de slparaitinga.com/agenda.html. Sem nada no dia, mostra a próxima atração e o pedido para ajudar a manter o calendário atualizado.
- `telao-local.js`: um vídeo do próprio aparelho no telão, por enquanto só com a chave do `?gravar` (o arquivo não é enviado e só quem escolheu vê); sai com imagem e som na foto e no vídeo da praça.
- `cartaz.js`: com o telão desligado, o cartaz da próxima programação (capa do YouTube, dia e hora).
- `presenca.js`: a conexão com o Supabase usada pela sala.
- `data/`: ruas, rio, matas e contorno das casas (`vista.json`), monumentos (`marcos.json`) e relevo (`relevo.json`), recortados em volta da praça por `recortar.py` (os da cidade inteira estão no histórico do git). Construções: Microsoft Building Footprints (ODbL).
- `filme/`: o vídeo da praça. Com `python servidor.py` rodando, `python filme/gravar.py [largura altura] [saida.mp4]` abre o jogo com `?filme`, anda o roteiro (`roteiro.js`: caminhada, olhar em volta, conversa, sentar, sobrevoo) quadro a quadro e monta o mp4 (precisa de Chrome, `playwright` e `imageio-ffmpeg`). O mp4 sai em `filme/video/` (fora do git).
