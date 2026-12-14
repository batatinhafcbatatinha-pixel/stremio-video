[English](README.md) | **Português (Brasil)**

# stremio-video (fork)

Fork do [stremio-video](https://github.com/Stremio/stremio-video), a camada de player usada pelo [fork do stremio-web](https://github.com/batatinhafcbatatinha-pixel/stremio-web/blob/main/README.pt-BR.md).

## O que muda

- Canais HLS ao vivo tocam direto, sem passar pelo conversor do servidor.
- No shell de PC com mpv, os streams vão direto para o mpv, sem o conversor HLS.
- No shell com mpv, o comando `frameStep` avança ou volta um quadro.
- Erros do player AVPlay da Samsung (Tizen) chegam ao app em vez de falhar calados.
- Nas TVs, a lista de faixas de áudio e legenda vem do servidor de streaming em uso.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code.

## Licença

MIT, a mesma do original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio/stremio-video)
