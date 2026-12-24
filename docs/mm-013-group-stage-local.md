# MM-013 | Copa local com grupos e mata-mata

Base publicada da MM-012 em `05008942b1cb470efcfce6db768a6e5707979b87`. Branch local `feat/mm-013-group-stage-local`. Aguarda revisão visual e autorização de publicação.

## Como jogar e retomar

Em Novo campeonato, selecione Grupos + mata-mata. Complete a sala e sorteie uma única vez. Home e Torneios retomam a disputa no dispositivo. Cada grupo de quatro tem três rodadas. J, SG e PTS representam jogos, saldo e pontos de classificação. O detalhe inclui vitórias, empates, derrotas e placares somados. O histórico eliminatório mostra os placares e quem avançou.

| Vagas | Grupos | Jogos de grupo | Eliminatórios | Total |
| ----- | ------ | -------------- | ------------- | ----- |
| 8     | A e B  | 12             | 3             | 15    |
| 16    | A a D  | 24             | 7             | 31    |

Vitória vale 3, empate 1 e derrota 0. Em igualdade, contam saldo e pontos marcados. Se persistir empate relevante para o primeiro ou segundo lugar, o organizador escolhe a ordem entre os empatados após os seis resultados daquele grupo. A identidade acompanha o ID mesmo entre homônimos. A confirmação do mata-mata exige todas as vagas resolvidas.

Com oito participantes, as semifinais são A1 × B2 e B1 × A2. Com dezesseis, uma metade da chave tem A1 × B2 e C1 × D2. A outra tem B1 × A2 e D1 × C2. Assim, adversários do mesmo grupo só voltam a se enfrentar na final. Empate eliminatório exige indicar quem avançou. O campeão vem da final.

## Correções e dados

O [motor](../src/features/tournaments/engine/cup.ts) calcula uma prévia. Cancelar preserva o estado. Mudanças nas opções de classificação anulam a escolha manual afetada. Quando o cruzamento muda, a interface pede confirmação e guarda a chave anterior enquanto a classificação está aberta. Ao reconfirmar, reaproveita resultados na mesma posição com os mesmos participantes na mesma ordem. Mudanças sem impacto mantêm a chave. Nas eliminatórias, a troca de vencedor afeta os jogos dependentes.

A [validação local](../src/store/localCup.ts) verifica grupos, sorteio, classificados, chave e resultados. O envelope v3 mantém a chave de armazenamento existente. Abrir v1 ou v2 sem editar preserva os bytes originais. A gravação seguinte usa v3. Clientes anteriores podem não ler v3. Dados incompatíveis bloqueiam a escrita. Criação na conta e cópia da Copa ficam bloqueadas no cliente. Não há sincronização nem backup desse formato.

## Homologação no Windows

- Jest dirigido com `--runInBand` — 94 testes em 11 suítes, incluindo [motor](../tests/cup.test.ts), [persistência](../tests/cup-storage.test.ts), critérios 1º/2º e 2º/3º, correção independente, título, bloqueio remoto e regressões.
- Chromium e Playwright com exportação Expo web offline e fixtures em loopback. A [jornada](../e2e/mm-013.spec.ts) passou com 8 e 16 vagas em 320, 375, 390, 768 e 1440 px, incluindo recarga, retomada pela lista, desempates, confirmação, final, cancelamento e reabertura após correção. Um percurso por largura usou movimento reduzido. Outros cinco casos passaram na retomada pela Home com nomes longos repetidos e placar 12345 × 12345.
- Matriz principal com MM-007, MM-010, MM-011, MM-013 e mata-mata — 39 aprovações e 6 casos fora das larguras da MM-007. Com os cinco casos adicionais, 44 aprovações, 6 ignorados e nenhuma falha final. Durante a preparação, o teste aguardava a barra móvel no desktop e uma porta fora da lista das fixtures bloqueou requisições. A execução final usou o limite da janela no desktop e a porta 8081, sem ampliar permissões.
- TypeScript cliente e backend, ESLint sem avisos, Prettier e verificação do diff. Sem alteração de backend, Auth, contratos remotos, banco, dependências, navegação global, intro ou marca. Sem testes em banco, serviços externos ou aparelho físico.

| Largura | Base de Continuar | Base do segundo jogo inicial | Base de Ver sala após rolar | Topo da barra |
| ------- | ----------------- | ---------------------------- | --------------------------- | ------------- |
| 320     | 627               | 637                          | 427                         | 654           |
| 390     | 627               | 637                          | 531                         | 758           |

Medidas em px. Na primeira versão em 320, a barra cobria parte da ação e do segundo confronto. A redução dos espaços preservou alvos de pelo menos 44 px nas medições. Capturas em `.artifacts/mm013/verified/results`. Doze PNGs fictícios salvos na Library, seis estados em cada largura prioritária.

## Direção e histórico

A [tela da Copa](../src/screens/CupScreen.tsx) usa os componentes Arena Compacta. Referências de densidade e hierarquia — [SAP Good Energy](https://refero.design/styles/311c13ac-bb43-44fe-858b-39f350505866), [Strava](https://refero.design/styles/dd3513c1-ac8a-48dd-a74c-1036c3ff333b) e [KODE](https://refero.design/styles/f4ab8f10-c19f-4b2f-bf64-8b21cbcf7e43). Referências de leitura — [tabela](https://refero.design/screens/233a8ef5-e081-4822-b1c8-95ddbc77003e), [grupos](https://refero.design/screens/8c1067d6-985a-44b5-9520-b4729b4f183c) e [placar](https://refero.design/screens/3533e011-a5bb-4424-abc3-6980a437e484) Apple Sports, [Turf](https://refero.design/screens/27ba9367-f560-4002-be0d-0730643219e8) e [Apple Games](https://refero.design/flows/9786).

- `2a123cb` motor e prévia das correções
- `2bbb1d1` persistência e restrição local
- `2d4c19d` preservação de legados e validação adicional
- `71734bb` jornada web integrada
- `8886951` homologação Playwright

## Acabamento da Copa

Os títulos de competição e de etapa usam Barlow Condensed. O painel destaca o campeão, o placar da final, o total de partidas concluídas e as vitórias na fase eliminatória. Os grafismos de ChampionGraphics só recebem movimento na conquista do título com preferência de movimento normal. A recarga mostra o painel estático.

A nova verificação do arquivo e2e/mm-013.spec.ts passou nos 15 cenários nas cinco larguras, incluindo confirmação dos cruzamentos e nome do campeão após recarga. Em 320 px, o segundo jogo terminou em 637 px e os botões Histórico e Ver sala terminaram em 612 ou 633 px, conforme a capacidade, acima da barra em 654 px. Em 390 px, os botões terminaram em 612 px e a barra começou em 758 px. Em 1440 px o limite considerado foi a altura da janela. A confirmação foi medida após rolar até a revisão.

Seis testes Jest dirigidos passaram. TypeScript, ESLint, Prettier e diff verificados. Capturas atualizadas dos cinco estados afetados em 320, 390 e 1440 px em `.artifacts/mm013/polish/results`. As imagens anteriores registram a primeira revisão.
