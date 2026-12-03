# O Plantão da Madrugada

Série animada vertical (9:16) de suspense em primeira pessoa, desenhada em código e renderizada no navegador.
**Biblioteca online:** https://gabrieljunio-hash.github.io/serie_planta-madrugada/

## Premissa

Davi aceita trabalhar como segurança num hospital desativado. As regras do lugar são estranhas:

1. Nunca abrir o elevador depois das 3h.
2. Nunca responder quando chamarem seu nome.
3. Nunca olhar os pacientes nos olhos.

Mistério central: **quem escreveu as regras?** Final do ep. 1 planejado: Davi velho, "Plantão 3.650. Falta um." e "Quem contratou você?".

## Estrutura do repositório

```
docs/                  página do GitHub Pages (biblioteca)
  index.html           biblioteca: episódios, cenários, efeitos
  episodios/ep01.html  episódio 1 (player + render)
  episodios/ep02.html  episódio 2 (player + render)
tools/
  instalar_render.py   instala o botão de render em qualquer episódio
  render.js            código do render, para consulta (não funciona solto)
```

Cada episódio é **um único HTML autônomo**: motor 3D (Three.js via CDN), cenas, legendas, efeitos sonoros sintetizados e a narração embutida em base64.

## Episódios

| Ep. | Arquivo | Duração | Situação |
|----:|---------|--------:|----------|
| 1 | `docs/episodios/ep01.html` | 1:03 | no repositório |
| 2 | `docs/episodios/ep02.html` | 1:35 | no repositório |
| — | A Voz no Corredor, A Voz da Mãe, O Elevador, Quantos Davis existem?, Quem está ligando? | ~2:00 | entregues em outros chats; **HTML ainda não adicionados** |

Para adicionar um episódio: coloque o HTML em `docs/episodios/epNN.html` e inclua um cartão em `docs/index.html`.

## Gerar o vídeo (MP4 com áudio)

Abra o episódio no **Chrome** e toque em **🎞 Render quadro a quadro + áudio**.

- Simula a 60 Hz (como na tela) e grava 30 fps em 1080×1920.
- O áudio (voz + efeitos) é montado offline no mesmo tempo do vídeo, então o resultado não depende da velocidade do aparelho.
- H.264 + AAC via WebCodecs; usa a biblioteca `mp4-muxer@5.2.2` (jsdelivr, com unpkg de reserva). Precisa de internet.
- **Não saia da aba** durante o render.
- Também há **Exportar (tempo real)** (gravação ao vivo) e **Baixar só o áudio (WAV)**.
- Em páginas dentro de prévias com sandbox o download pode ser bloqueado; abra pela URL do GitHub Pages.

Instalar o render em um episódio novo (gerado sem o botão):

```bash
python3 tools/instalar_render.py entrada.html saida.html
```

## Motor

- **Cenários:** `noite` (exterior, portão, chuva), `recep`, `recep2` (recepção às escuras, pichações, mural), `corr`, `corr2` (portas de quarto abertas), `vest` (vestiário dos funcionários), `papel` (close-up das regras sendo escritas).
- **Efeitos sonoros (Web Audio):** `ding`, `radio`, `creak`, `door`, `metal`, `hit`, `slam`, `drop`, `clique`, `bat`.
- Cada episódio define cenas em `EP=[{set, d, cam, ev}]`: `d` é a duração, `cam` os quadros-chave da câmera e `ev` os eventos `[tempo, tipo, ...]` (`cap` legenda, `sfx`, `peca`, `preto`, `lant`, `txt`, `voz`).
- Legendas palavra a palavra em `LN`, com tempos extraídos do áudio.

## Regras de produção (definidas pelo autor)

- Episódios para TikTok e Shorts, 90 a 120 s; finais que despertem curiosidade real.
- Narração com ElevenLabs, voz "Bill L. Oxley" (eleven v4), **um mp3 único por episódio**; roteiro aprovado antes de produzir.
- Som: 1–2 sons de objeto baixinhos por plano; silêncio total de 0,5 a 2 s antes de cada revelação; grave pesado só no impacto; música ~14 dB abaixo da voz; nenhuma fala escondida nos efeitos.
- Vozes distintas (Davi, voz do corredor, paciente); Davi não mexe a boca nas falas dos outros.
- Tudo em primeira pessoa: Davi nunca aparece por fora. Manter continuidade visual entre episódios (cores, personagens, objetos).
- Uma capa por episódio e frames-chave ao fim de cada parte.
