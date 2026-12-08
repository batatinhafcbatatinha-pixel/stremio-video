# stremio-video — fork

Fork pessoal do [stremio-video](https://github.com/Stremio/stremio-video), a camada de player usada pelo [fork do stremio-web](https://github.com/batatinhafcbatatinha-pixel/stremio-web).

## O que muda em relação ao original

- **TV ao vivo direto:** canais HLS ao vivo tocam sem passar pelo conversor do servidor.
- **mpv sem conversor (app de PC):** os streams vão direto para o mpv, sem o conversor HLS.
- **Quadro a quadro exato (app de PC):** comando `frameStep` para avançar ou voltar um quadro.
- **Erros do player da Samsung:** falhas do AVPlay (Tizen) chegam ao app em vez de travar calado.
- **Faixas na TV:** a lista de áudio e legendas vem do servidor de streaming em uso.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code.

## Licença

MIT, a mesma do projeto original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio/stremio-video)
