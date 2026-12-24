# MM-011 | Pontos corridos no dispositivo

Primeira entrega local do Tournament Engine 2.0, baseada em `c863557` na branch `feat/mm-011-round-robin-local`. Implementação para revisão conjunta. Sem publicação.

## Do rascunho ao título

- Escolha Pontos corridos na etapa Formato. A revisão informa modalidade, vagas, número de partidas, critérios e destino local. O formato admite 4 ou 8 participantes. A liga não oferece criação na conta, cópia ou convites online.
- O sorteio define uma ordem inicial. Um participante permanece fixo e os demais giram. Todos jogam uma vez por rodada em turno único. São 3 rodadas e 6 partidas ou 7 rodadas e 28 partidas. É possível registrar em qualquer rodada e consultar detalhes da tabela.
- O placar da partida alimenta pontos marcados e sofridos. A classificação soma 3 por vitória, 1 por empate e 0 por derrota. Em seguida compara saldo e pontos marcados. Posições iguais são compartilhadas. Empate em partida não tem vencedor.
- Somente após o último placar, se houver empate na liderança pelos três critérios, o organizador local seleciona e confirma um dos líderes. A decisão guarda participante e data no dispositivo. Ela não gera pontos. O cartão de campeão aparece na classificação final.
- Uma correção mantém os outros jogos. A decisão anterior só permanece se o mesmo conjunto continuar empatado na liderança. Uma liderança isolada encerra automaticamente. A ação de retomar na Home abre a disputa ativa. Torneios concluídos continuam na lista com campeão e resultados acessíveis.

## Compatibilidade e limites

A chave `matchmaking-local-v1` é mantida. O envelope 2 inclui `schema: local-formats`. A hidratação aceita o envelope 1 validado sem liga e preserva perfil, rascunho e torneios. O mata-mata continua sem discriminador. A liga exige `format: league`. O validador reconstrói os pares e verifica placares, vínculos, situação das rodadas, classificação e título. Dados inválidos bloqueiam a gravação na sessão. Versões anteriores do aplicativo podem recusar o envelope 2. Evite alternar versões em abas abertas.

O motor de liga fica separado em `src/features/tournaments/engine/league.ts`. O jogo local usa a sala e as rotas existentes com `LeagueScreen`. A confirmação é uma decisão no dispositivo, sem autenticação adicional. O contrato de importação já rejeita o formato. A Home pode consultar a lista da conta em paralelo. A liga não transmite dados de torneio. Nenhuma mudança em API, banco, autenticação, intro ou navegação global. Sem returno, equipes ou grupos.

## Verificação reproduzível

- Jest com `--runInBand` em dez suítes selecionadas. Geração 4/8, pares únicos, classificação, correções, campeão, dados mistos, importação rejeitada, motor anterior, persistência, componentes e conta simulada.
- Playwright local com Chromium, conta e dados fictícios. `e2e/mm-011.spec.ts` cobre criação com quatro vagas, recarga do rascunho, sala, seis empates, retomada após o primeiro placar, teclado, decisão explícita, recarga, correção e conservação de cinco jogos e do torneio antigo. O segundo cenário retoma uma fixture com 27 resultados, conclui o jogo 28 e confere o último colocado após rolagem. A geração completa de oito participantes também passa no motor. O teste de retomada considera apenas o indicador visível, pois a Home pode permanecer montada atrás da rota.
- Larguras 320, 375, 390, 768 e 1440 px. Regressões dirigidas em `mm-010`, `mm-007`, `tournament` e `product-experience-phase5-2`. Contam os percursos de criação, correção, login para cópia, retomada da conta, organizador e espectador. MM-007 só se aplica em 320 e 390.
- 95 testes Jest aprovados em dez suítes. Playwright com 10 casos de liga e 29 regressões aprovadas, seis exclusões previstas. Após ajustar a ordem de declaração do estado de erro apontada pelo React Compiler, passaram novamente dez casos de criação dos dois formatos nas cinco larguras. TypeScript, ESLint, Prettier e verificação do diff concluídos. Capturas locais em `.artifacts/mm011/releaseChecks/results`. Sem validação de infraestrutura real, dispositivo físico ou Android. A liga depende do armazenamento deste navegador e não tem backup na conta.

## Histórico local

- `261a03f` calendário e classificação, `e0be87b` persistência e testes, `fe014ea` aproveitamento compatível com o perfil.
- `b9df944` rodadas e título, `2fa218e` retomada e bloqueio de cópia, `355c807` seleção na criação.
- `1b194ee` percursos integrados.

## Referências anteriores à aprovação

[SAP Good Energy](https://refero.design/styles/311c13ac-bb43-44fe-858b-39f350505866), [Strava](https://refero.design/styles/dd3513c1-ac8a-48dd-a74c-1036c3ff333b) e [Peloton](https://refero.design/styles/1137b9b3-e670-4e4a-9292-84589dbb3ec4) orientaram hierarquia, cor e controles. Apple Sports para [classificação](https://refero.design/screens/233a8ef5-e081-4822-b1c8-95ddbc77003e) e [placar](https://refero.design/screens/6e282d30-4499-480d-93ea-3ab8ee8e6d4c), [Turf](https://refero.design/screens/e8784c23-d6f1-4ddf-b0b8-23c0f0cb9494) para rodadas e [The Athletic](https://refero.design/pages/1538814c-5900-46a0-88ed-8476c7a4fb36) para a tabela ampla. Apple Games para [configuração](https://refero.design/flows/9782) e [retomada](https://refero.design/screens/8a85ded3-1702-48e1-a96a-03d8d4fbff4e).
