# MM-007 · Homologação web integrada

**Resultado parcial.** Base publicada 62c309b. Teste 52ccbfd. Os dois percursos passaram em 390 × 844. Em 320 × 740 ambos falharam por sobreposição da navegação com nomes longos. A rolagem vertical liberou os alvos. Sem alteração de produto.

## Percursos e evidências

O organizador retoma um rascunho na Home, adiciona quatro nomes, sorteia, registra 3 a 1 e reabre a Home. O espectador abre pela Home uma disputa equivalente com conta simulada e consulta a segunda semifinal sem campo de placar. Ambos chegam às quatro linhas do ranking com uma vitória e saldo +2 para o líder.

Coordenadas verticais em pixels CSS antes de rolar. Capturas em `.artifacts/mm007/c/results/mm-007-*/`. Os nomes da primeira coluna correspondem aos PNG. O sorteio local pode mudar as quebras de linha.

| Estado            | Organizador 320 | Organizador 390 | Espectador 320 | Espectador 390 |
| ----------------- | --------------- | --------------- | -------------- | -------------- |
| rascunho          | 153–406         | 153–374         | —              | —              |
| sala (Adicionar)  | 432–481         | 407–456         | —              | —              |
| chave (jogo 1)    | 379–500         | 379–500         | —              | —              |
| ativa             | 153–489         | 153–457         | 153–425        | 153–374        |
| retomada (jogo 2) | 508–629         | 508–629         | **544–665**    | 544–665        |
| ranking (4º)      | **587–672**     | 573–621         | **623–708**    | 609–657        |

Em 320 px a barra começa em y=654. Cobre 11 px da parte inferior do jogo 2 do espectador, com a ação central acessível. Intercepta a parte inferior da quarta linha do organizador e o centro da quarta linha do espectador. A largura do documento coube na tela. O teste usa elementFromPoint em três posições horizontais no centro e a 5 px do rodapé de cada alvo. Quando há bloqueio, registra também a recuperação em PNG com sufixo -scroll. As falhas antes da rolagem permanecem explícitas. Não há evidência suficiente para datar a origem do problema.

## Reprodução

Chromium local 1254 já instalado, indicado por PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH porque o padrão 1255 estava ausente. Preview web da 5.3B em 127.0.0.1:8082, com controlledAccount e seedProduct. A pasta de execução deve ser nova sob `.artifacts/mm007/` para preservar as provas. Configuração e exportação locais fora do Git.

```powershell
node ../../../node_modules/@playwright/test/cli.js test -c ../../mm006b/pw3.ts --project=small-mobile --project=mobile-390 --workers=2 --output=results --timeout=40000 mm-007.spec.ts
```

- Rodada c — 12/14. Além do teste acima, seleção de phase5-3a.spec.ts, phase5-3b-lobby.spec.ts e tournament.spec.ts com filtro `organizador retoma|espectador|cria, sorteia|nomes longos`. As dez regressões passaram, incluindo criação, correção e restrições da sala.
- Rodada confirm — 2/4. Reproduziu as três sobreposições em 320 px. O quarto colocado local ficou em 624–672 com outra ordem do sorteio.
- TypeScript --noEmit, Prettier --check do teste e git diff --check passaram.

Sem serviços reais, teclado virtual em aparelho físico ou validação nativa. Próxima decisão proposta — autorizar separadamente a pesquisa e a correção restrita a chave e ranking em 320 px. Aceite após correção requer quatro percursos aprovados antes da rolagem, mantendo nomes, placar e permissões.
