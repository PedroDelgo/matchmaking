# MM-006 | Fase 5.3A · Chaveamento e ranking mobile

Pedro aprovou a direção Arena Compacta e a implementação da 5.3A. A [revisão da MM-004](phase-5-visual-excellence-review.md) registra a proposta na data em que foi apresentada. A decisão atual é revisar as telas implementadas antes de autorizar outro incremento no [roadmap](matchmaking-roadmap.md).

## Entrega local

Branch `feat/mm-006-phase-5-3a-bracket-ranking` a partir de `fbddef9`.

- `1481c51` — abaixo de 720 px, a chave em andamento prioriza a rodada, mantendo a árvore completa, o acesso ao campeão e a cópia local depois dos jogos. Em duas rodadas os botões diretos substituem Anterior e Próxima. O espectador recebe instruções de acompanhamento. O aviso de sincronização compacto conserva a indicação de reconexão e usa a apresentação completa em caso de erro ou pendência.
- `de60ee7` — classificação compacta com posição, jogador, vitórias e saldo. Cada linha abre os demais números e mantém o foco ao fechar com Enter. A tabela completa continua disponível. O cálculo e a ordenação vêm do motor existente.
- `e19613a` — [cenários Playwright](../e2e/phase5-3a.spec.ts) e papel de espectador na [fixture](../e2e/helpers/product-fixtures.ts).

A hierarquia segue SAP Good Energy, os [placares](https://refero.design/screens/6e282d30-4499-480d-93ea-3ab8ee8e6d4c) e a [classificação](https://refero.design/screens/233a8ef5-e081-4822-b1c8-95ddbc77003e) do Apple Sports e a leitura por rodada do The Athletic. As referências completas estão na revisão.

## Evidências da Copa da Vila

A base local está em `.artifacts/phase5-visual-audit/` (B29, B41–43 e B65). A execução final em Chromium com movimento reduzido gerou 28 PNGs em `.artifacts/mm006a/matrix2/`. Em cada pasta de cenário e largura, procurar `chave.png`, `ranking.png`, `detalhe.png`, `espectador.png`, `ranking-espectador.png` e `nomes.png`. Os artefatos ficam fora do Git.

| Janela | Primeiro jogo antes → agora | Fim de Ana × Marina local / espectador | Fim da 4ª linha local | Início da navegação |
| --- | --- | --- | --- | --- |
| 320 × 740 | 1082 → 347 | 597 / 645 | 589 | 654 |
| 375 × 812 | 997 → 347 | 597 / 645 | 589 | 726 |
| 390 × 844 | 997 → 347 | 597 / 645 | 589 | 758 |

Medidas em pixels CSS. Em 390 px o estudo indicava y=350. Antes apareciam 356 dos 620 px da tabela. Agora as quatro linhas de 48 px mostram vitórias e saldo sem deslocamento horizontal no resumo. A tabela detalhada mantém rolagem horizontal. Em 768 e 1440 px a disposição ampla mantém o primeiro jogo em y=969 e y=885, respectivamente.

A primeira matriz detectou 10 px de sobreposição no segundo jogo do espectador em 320 px. O cabeçalho de nuvem passou a combinar origem e modalidade. A nova medição deixa 9 px livres. Os detalhes da última linha são centralizados ao abrir na web. A verificação de contraste por cores deu 4,75:1 para laranja escuro sobre off-white, 5,10:1 para cinza sobre off-white e 6,12:1 para laranja sobre grafite.

## Verificação

- `node node_modules/typescript/bin/tsc --noEmit`, Prettier nos seis arquivos de implementação e testes e `git diff --check` passaram.
- `node node_modules/jest/bin/jest.js --runInBand --runTestsByPath tests/tournament-engine/engine.test.ts tests/components/confirmed-match-motion.test.tsx tests/components/match-reveal.test.tsx` — 27 testes em três suítes.
- Prévia isolada em 127.0.0.1:8082 com exportação Expo web em `.artifacts/mm006a/web4`, sem carregar dotenv. Configuração de teste local em `.artifacts/mm006a/pw.ts`. O cliente usa endpoints de loopback e chave fictícia. A fixture intercepta serviços e bloqueia WebSockets.
- Na raiz, `node node_modules/@playwright/test/cli.js test -c .artifacts/mm006a/pw.ts e2e/phase5-3a.spec.ts --workers=2 --output=.artifacts/mm006a/matrix2` — 20/20 nos cinco tamanhos. Inclui entrada pela Home, placar, acesso de espectador, homônimos e detalhes por teclado no celular.
- Em `.artifacts/mm006a`, `node ../../node_modules/@playwright/test/cli.js test -c pw.ts tournament.spec.ts --project=small-mobile --project=mobile-390 --workers=2 --timeout=60000 --output=regression` — 4/4, incluindo recarga, correção e sorteio de 16. Para repetir, escolher novas pastas de saída e de trabalho para preservar as capturas.

A validação cobre web local com dados fictícios. Ficam fora do escopo serviços reais, Realtime, dispositivos físicos, leitores de tela e homologação da MM-007. A intro, a navegação flutuante, a Home e a sala permanecem sem alterações. Nenhuma execução da 5.3B foi iniciada.
