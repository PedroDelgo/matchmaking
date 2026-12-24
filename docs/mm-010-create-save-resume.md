# MM-010 | Criar, salvar e retomar campeonatos

Base publicada `2a0a168`. Revisão visual do bloco pendente. Branch local `feat/mm-010-create-save-resume`.

## Percurso e decisões

- UX05 · `8ae81f2` — Mata-mata, 4/8/16 vagas e Continuar vêm antes dos formatos futuros, ainda indisponíveis. Ao mudar de etapa na web, a tela volta ao início.
- UX11 · `7a57263` — A revisão apresenta modalidade e pontos. Avança quem pontuar mais. Em empate, o organizador aplica o critério da modalidade e seleciona o vencedor manualmente. Regras inalteradas.
- B71–72 · `c803c33` — Sem sessão, a criação na conta oferece entrada. Convidado vê a restrição de conta recuperável. Com sessão válida e sem serviço configurado, lista e cópia deixaram de pedir login. A alternativa local exige escolha e confirmação, com rascunho preservado após recarga. Sem cliente configurado não há requisição a repetir. Falhas de consulta com cliente mantêm a ação existente de tentar novamente.
- UX04 · `5d1516b` — O rodapé acompanha o destino ou o contexto da lista. A cópia para a conta exige confirmação, inclusive após voltar do login. O teste 5.2 compara o original local antes e depois. Não há sincronização automática.
- UX12 · `9b5090c` — Home conta por origem e restringe os números ao carregado. A lista aplica busca e situação aos itens disponíveis. Com uma página de cada vez, a simulação mostra 2 itens mistos, 1 da conta, 2 da conta após carregar mais e 3 ao reunir as origens. O cursor não informa o total do servidor.

## Evidência web

Posição de Continuar em pixels CSS na etapa Formato, com oito vagas. Antes, a medição a partir do topo reproduziu a auditoria. Na transição antiga, a rolagem herdada podia mudar a posição inicial. Depois, medição na entrada natural antes de interagir com as vagas.

| Janela    | Antes, topo–base | Depois, topo–base | Topo da barra | Folga |
| --------- | ---------------- | ----------------- | ------------- | ----- |
| 320 × 740 | 1324–1373        | 555–604           | 654           | 50    |
| 390 × 844 | 1212–1261        | 536–585           | 758           | 173   |

Evidências locais em `.artifacts/mm010/`. Pastas `base`, `check` e `checkoff` guardam as capturas comparativas com dados fictícios. Em 375 px o botão ficou entre 536 e 585, acima da barra em 726. Os controles de vagas e Continuar têm pelo menos 44 px de altura. O teste seleciona quatro vagas com foco e Enter.

- Playwright com Chromium local e fixtures, 320, 375, 390, 768 e 1440 px. Em `e2e/mm-010.spec.ts`, três cenários por largura mais dois com `MM010_OFFLINE=1` em preview sem URL de torneios a 320/390. Os dois primeiros casos de desktop encontraram um atalho de navegação homônimo. O seletor de teste passou a usar a confirmação final. Resultado consolidado de 17 casos aprovados em `ca8ca3a`, sem contar repetições.
- Regressão dirigida em oito arquivos Playwright, 94 aprovações. Seis combinações excluídas pela própria MM-007, limitada a 320/390. Inclui login UX09, criação até correção de resultado, cópia, falha de atualização, retomada da conta, Home, sala, ranking e percursos de organizador e espectador.
- Jest `--runInBand`, 41 testes em seis suítes de componentes. TypeScript `--noEmit`, Prettier nos arquivos alterados e `git diff --check`.
- A simulação cobre a cópia confirmada e a retomada da conta. Não comprova gravação direta em servidor real, disponibilidade da infraestrutura, sincronização, teclado físico ou Android. Sem alteração de autenticação, motor, API, banco, dependências, navegação global ou intro.

## Referências aprovadas antes da implementação

[SAP Good Energy](https://refero.design/styles/311c13ac-bb43-44fe-858b-39f350505866) e [Strava](https://refero.design/styles/dd3513c1-ac8a-48dd-a74c-1036c3ff333b) para hierarquia e ação. Luma para [campos](https://refero.design/screens/a0613648-ec2c-405c-bf36-433e5638a704), [resumo](https://refero.design/screens/c6d6e1d5-953d-4812-a5c0-48f7473e8064) e [lista](https://refero.design/screens/1fdc3b53-0ba2-453e-b814-b70ecc0e1bbd). [WhatsApp](https://refero.design/flows/12659) para confirmação. [Kann](https://refero.design/screens/7e197bf9-e28c-45ad-b7a0-51ad33699eb7) e [Dropbox](https://refero.design/screens/54c26772-a3c0-46f5-91d4-960cf2b4ce3b) para origem e contagens. [Monday](https://refero.design/screens/39b99dac-4c2e-4b82-ab18-b62001bb0a3a) para recuperação de falha.
