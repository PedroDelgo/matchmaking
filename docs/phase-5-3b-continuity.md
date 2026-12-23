# MM-006 · 5.3B · Sala e Home

Base 24b8c99 (5.3A aprovada). Branch local feat/mm-006-phase-5-3b-lobby-home. Próxima decisão de Pedro — revisar o visual antes de autorizar publicação ou homologação.

## Arena Compacta

- Sala (47af3b4 e 07da487). Cabeçalho compacto, vagas e entrada juntos. Ao editar, o foco volta ao nome e o próprio registro fica fora da comparação de duplicidade. Referências de 23/12 — [Turf](https://refero.design/screens/205014c7-c018-4ad4-af87-b3fbba3b6efe) para contagem, [Komoot](https://refero.design/screens/2a78b10d-54b6-4e40-884a-bb7d79be9441) para entrada e [Cron](https://refero.design/screens/af851646-fd31-4938-b871-84fc8a33b603) para status.
- Home (54a64bc). [Turf Home](https://refero.design/screens/d27827d3-4b0e-4936-8545-74c71d144359) orientou o destaque da disputa sobre o histórico. A origem selecionada limita os candidatos. A Home destaca um torneio ativo, depois um rascunho se não houver ativo. Exibe o confronto quando disponível e mantém criar e ingressar sem torneio. Resumos da nuvem não inventam duplas.

## Evidência web

Coordenadas verticais em pixels CSS desde o topo. Comparação indicativa entre cenários simulados com perfis e torneios diferentes. Antes em `.artifacts/phase5-visual-audit/baseline/` (08-sala.png e 45-home-ativa.png em 390). Depois em `.artifacts/mm006b/matrix2/results/` (sala.png, sala-longa.png, home-ativa.png, home-longa.png e home-rascunho.png).

| Largura | Adicionar antes | Depois | Depois com nomes longos | Início da navegação | Cartão ativo antes → depois |
| --- | --- | --- | --- | --- | --- |
| 320 | 723–772 | 400–449 | 464–513 | 654 | 463 → 153–399 |
| 375 | 687–736 | 400–449 | 432–481 | 726 | início anterior não registrado → 153–399 |
| 390 | 687–736 | 375–424 | 407–456 | 758 | 427–702 → 153–399 |

Em 390, a referência de nome longo tinha Adicionar em 802–851. Nos celulares, Continuar disputa ficou em 334–382 no caso padrão.

## Verificação local

Chromium com dados fictícios, serviços simulados e exportação web local. Larguras 320, 375, 390, 768 e 1440. Configuração local em `.artifacts/mm006b/pw3.ts`. Artefatos fora do Git.

- Playwright com phase5-3b-home.spec.ts, phase5-3b-lobby.spec.ts e phase5-3a.spec.ts — 60/60 na matriz final. Inclui edição, erro de duplicidade, remoção, espectador, retomada, chave e ranking.
- Seleção de interface.spec.ts, tournament.spec.ts e product-experience-phase5-2.spec.ts — 35/35 em regression. Inclui criação, sorteio, conclusão, correção e retomada. Foco com nomes longos em 320 após ajuste — 3/3 em repeatfocus. Importação verificada na rodada inicial da sala.
- Jest com --runInBand --runTestsByPath para home-and-profile, tournament-list-states, draw-focus e import-continuation em tests/components — 20/20. TypeScript --noEmit, Prettier --check nos arquivos alterados da retomada e git diff --check passaram.

O teclado no navegador cobre foco e Enter. A sobreposição pelo teclado virtual em aparelho físico, Android nativo e serviços reais permanecem sem validação. Sem mudanças de intro, navegação global, regras ou serviços.
