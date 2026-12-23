# MM-004 | Arena Compacta

**Direção candidata para revisão de Pedro.** A proposta dá prioridade à rodada em andamento. Os estudos são imagens de interfaces isoladas. A aprovação visual e a implementação continuam pendentes no [roadmap](matchmaking-roadmap.md).

## Origem das evidências

A auditoria local de 23/12/2026, `docs/phase-5-visual-excellence-audit.md`, permanece sem rastreamento e intacta. A MM-003 conferiu as 138 entradas de `medidas.json` e examinou uma amostra visual. São 90 capturas de base em 390 × 844 e 48 responsivas, 12 por largura de 320, 375, 768 e 1440 px. Nenhum teste do aplicativo foi executado nesta revisão.

As imagens ficam no checkout original, em `.artifacts/phase5-visual-audit/`. O arquivo `proposals/index.html` reúne os estudos. A tabela usa nomes relativos a `proposals/`. Esses artefatos locais ficam fora do commit.

| Comparação | Evidência em cea4ec9 | Hipótese a revisar |
| --- | --- | --- |
| `comparacao-chave.png` | B29 em 390 × 844 mostra Salvar na minha conta em y=270. O primeiro jogo começa em y=997, abaixo da tela. | Levar o primeiro jogo a y=350, como no estudo, e manter Salvar cópia junto ao título. |
| `comparacao-ranking.png` | B41–43 mostram 356 dos 620 px da tabela. Vitórias ficam fora do recorte inicial. O detalhe abre sob a navegação. | Resumir quatro linhas com vitórias e saldo, mantendo a tabela completa e o detalhe junto ao jogador. |
| `comparacao-sala.png` | Em B08 o botão Adicionar cabe. Em B28 a navegação obstrui a ação em 320 e 375 px. Em B73 o nome longo desloca o botão para y=802–851. | Colocar campo e ação antes das opções secundárias. |
| `comparacao-home.png` | B45 já permite retomar a copa. Criar aparece antes de Ana × Marina. | Destacar Continuar disputa quando houver confronto aberto. |

Em B65 o espectador vê “Acompanhar confronto” e uma instrução para registrar ou revisar o resultado. A mensagem deve respeitar o papel. A captura não comprova permissões no servidor.

## Pendências da 5.2

- **Resolvidos em simulação com cliente configurado** — UX03 (busca, erro e vazio) e UX10 (retorno à cópia após login).
- **Parciais** — UX01 (participantes), UX02 (densidade), UX04 (identidade e origem) e UX12 (paginação e contagem).
- **Presentes** — UX05 (formato), UX06 (aviso de duplicidade), UX07 (ranking), UX08 (detalhe), UX09 (foco de erro), UX11 (desempate) e UX13 (textos inconsistentes).

## Referências e identidade

Preservar marca e logo, #FF6A00, #191919, preto, branco e off-white, Barlow Condensed e Inter, navegação inferior e intro. O MP4 `assets/video/matchmaking-mobile-v2.mp4` foi preservado bit a bit desde `7b3ac04` até `cea4ec9` (SHA-256 `d8a2b3c590a98e609720af140689100d89d4ba65281182bf080f6be06271614f`). Manter a [abertura](cinematic-intro-continuity.md) preta, uma reprodução por sessão web e transição de 500 ms com suporte a movimento reduzido.

- [SAP Good Energy](https://refero.design/styles/311c13ac-bb43-44fe-858b-39f350505866) orienta a hierarquia entre títulos e dados. [Strava](https://refero.design/styles/dd3513c1-ac8a-48dd-a74c-1036c3ff333b) inspira a ação principal e o progresso. Reservar a intensidade de [Kode](https://refero.design/styles/f4ab8f10-c19f-4b2f-bf64-8b21cbcf7e43) para momentos pontuais.
- [Apple Sports](https://refero.design/screens/6e282d30-4499-480d-93ea-3ab8ee8e6d4c) orienta placares alinhados e classificação. [The Athletic](https://refero.design/screens/4db34d68-b156-401a-89e9-c9b9a740f0d8) inspira a leitura da chave por rodada.
- Turf orienta [Home](https://refero.design/screens/9eec7573-fb84-427a-8162-3a541de1b20f) e [sala](https://refero.design/screens/205014c7-c018-4ad4-af87-b3fbba3b6efe). [Miles](https://refero.design/screens/1a1d8a6e-4bf1-4a23-a70e-c04bc4f4d141) inspira métricas rotuladas com distinção entre zero e dado ausente.

## Aceite futuro da 5.3A

Quando autorizado, usar Playwright em 390 × 844 e 320 × 740 no percurso Home → Copa da Vila → chave → ranking → detalhe.

1. Localizar Ana × Marina e o placar anterior na primeira tela, sem obstrução pela navegação. Conferir jogos abertos e encerrados, inclusive no papel de espectador.
2. Comparar os quatro jogadores e suas vitórias sem rolagem horizontal. Abrir e fechar detalhes, preservar a posição e acessar a tabela completa.
3. Conferir navegação por teclado, foco visível e restaurado, contraste e identificação de estado sem depender da cor. Preservar carregamento, erro, vazio e retomada.

Registrar resultados por largura e papel. A validação de conta real, sincronização e aparelhos físicos continua separada.
