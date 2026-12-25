# São Luiz do Paraitinga em 3D

Jogo de navegador: a Praça Dr. Oswaldo Cruz em 3D para passear com o próprio boneco (abre já na praça). Projeto separado do site do Carnaval (`../carnavalslp`), de onde veio o começo; o que mudar aqui não muda lá.

HTML, CSS e JavaScript puros (Three.js), sem build.

Testar: `python servidor.py` e abrir http://localhost:8123 (no celular, o IP do computador na mesma rede, porta 8123).

- `cidade.js`: terreno, construções, câmera que segue o boneco e o teclado.
- `praca.js`: piso, calçadas e meio-fio, ruas de bloquete, faixas, canteiros, árvores, bancos, postes e o busto (referência: Street View 2025/2026, satélite e OpenStreetMap). `entorno.js`: as outras casas em volta da praça e ao lado da Matriz, levantadas das plantas reais: cada quadra vira uma fileira de lotes de frente para a rua, sem casa por cima de casa, e só entra a primeira fileira (a que se vê andando pela praça, pelo largo e pela pracinha).
- `camera-livre.js`: a câmera livre (botão 🎥): desliza, sobe, desce e gira em volta do ponto tocado; tem lentes de 10 a 85 mm, guardadas em cada ângulo e misturadas na passagem; tem foto e esconde os botões para gravar cenas.
- `modelos.js`: igrejas, coretos e cruzeiro. `casario.js`: casarões da praça (fachadas desenhadas uma a uma).
- `passeio.js`: o boneco e a área onde se pode andar. `sala.js`: as outras pessoas (Supabase Realtime, nada gravado, salas próprias `jogo3d-`). `conversa.js`: balões com frases prontas.
- `projetor.js`: o cinema do coreto, projetor e telão com os vídeos do painel, pelo tocador do YouTube; o filme é o mesmo para todos na sala.
- `programa.js`: a lista de vídeos e a programação com horário do cinema, cadastradas em slparaitinga.com/admin (aba Cinema da praça; tabelas `praca_videos` e `praca_sessoes`). No horário, a programação tem prioridade sobre o que os visitantes escolhem.
- `cartaz.js`: com o telão desligado, o cartaz da próxima programação (capa do YouTube, dia e hora).
- `presenca.js`: a conexão com o Supabase usada pela sala.
- `data/`: ruas, rio, matas e contorno das casas (`vista.json`), monumentos (`marcos.json`) e relevo (`relevo.json`), recortados em volta da praça por `recortar.py` (os da cidade inteira estão no histórico do git). Construções: Microsoft Building Footprints (ODbL).
- `filme/`: o vídeo da praça. Com `python servidor.py` rodando, `python filme/gravar.py [largura altura] [saida.mp4]` abre o jogo com `?filme`, anda o roteiro (`roteiro.js`: caminhada, olhar em volta, conversa, sentar, sobrevoo) quadro a quadro e monta o mp4 (precisa de Chrome, `playwright` e `imageio-ffmpeg`). O mp4 sai em `filme/video/` (fora do git).
