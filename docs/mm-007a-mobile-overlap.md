# MM-007A · Chaveamento e ranking em 320 px

Base local 3e6d5bb da [MM-007](mm-007-web-homologation.md). Teste bfa511d e ajuste ad55bf5. Até 320 px, título e cartões de confronto ocupam menos altura. O resumo e as células do ranking usam menos espaço, com mais largura para nomes e altura mínima de 48 px por linha. A barra e a reserva inferior global permanecem intactas.

## Evidência

Pixels CSS em 320 × 740. A cápsula começa em y=654. Antes de interagir com o alvo, o teste mede sua borda inferior e a posição da cápsula, verifica o centro e a base em três pontos e captura a área visível. Valores da execução local com nomes longos e placar de 3 a 1.

| Alvo                        | Antes | Depois | Folga | Borda após rolar |
| --------------------------- | ----: | -----: | ----: | ---------------: |
| Jogo 2 do espectador        |   665 |    637 |    17 |              445 |
| Quarta linha do organizador |   672 |    593 |    61 |              438 |
| Quarta linha do espectador  |   708 |    629 |    25 |              438 |

O sorteio do organizador pode alterar a ordem dos nomes. A rolagem intencional manteve os alvos livres e Tab levou o foco da terceira à quarta linha nos dois perfis. Em 390 × 844, barra em 758 e bordas em 665, 621 e 657 na mesma ordem. SHA-256 dos PNG de chave e ranking do espectador idênticos antes e depois em 390 px.

## Reprodução local

- Chromium 1254 e preview da exportação Expo offline em 127.0.0.1:8082. Apenas fixtures locais. Primeira exportação sem conta simulada por configuração de teste. Nova exportação web2 com chave fictícia no formato esperado e API simulada na porta 54322.
- Na pasta de execução sob `.artifacts/mm007a/`, usar `node ../../../node_modules/@playwright/test/cli.js test -c ../pw.ts --workers=2 --output=results --timeout=40000 mm-007.spec.ts --project=small-mobile --project=mobile-390`. Usar pasta nova para preservar as evidências. A base anterior usou ../../mm006b/pw3.ts.
- Antes 2/4, depois 4/4. Capturas em before/results e final/results por perfil e largura, arquivos retomada.png e ranking.png e variantes -scroll. Configurações e capturas locais fora do Git.
- Regressão 40/40 em 320, 375, 390, 768 e 1440 px com phase5-3a.spec.ts, phase5-3b-home.spec.ts e phase5-3b-lobby.spec.ts, filtro `rodada e classificação|vitórias, saldo|espectador|nomes longos|Home 5.3B (ativa|longa)`. TypeScript --noEmit, Prettier --check dos fontes e git diff --check passaram.
- Sem aparelho físico, serviços reais ou homologação nativa. O conteúdo explicativo após o ranking ainda pode exigir rolagem. Próxima decisão de Pedro — revisar as capturas antes de autorizar publicação.

## Referências aprovadas

[Apple TV](https://refero.design/screens/24c57b38-128a-404d-9622-ca3caf132f69) para a última linha livre, [The Athletic](https://refero.design/screens/d4ae9bfc-1bff-46c5-af26-2f5df4092610) para alinhamento numérico, [placares](https://refero.design/screens/a0d347ef-0a27-49f8-a55e-a59d903cbdeb) para densidade e [Turf](https://refero.design/screens/b451bb45-9a11-4a14-bb30-2e98deca4614) para preservar o formato da navegação.
