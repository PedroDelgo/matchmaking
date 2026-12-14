# Fase 5.2 — orientação e tarefa principal

Data: 14/12/2026. Branch `feat/product-experience-phase5-2`, criada diretamente de **`feat/cinematic-video-intro` / `7b3ac04`**, com worktree limpo. `main` continua em `5118c1c`; não é a base desta entrega. Não havia branch 5.2 divergente ou alterações em andamento.

## Base e aceite

Relidos o README, a continuidade cinematográfica e o plano da Fase 5.1; inspecionados sala, Home, Torneios, Perfil, Auth, importação e cliente remoto. Os quatro commits `05f4f72`, `900d9de`, `22d24ef` e `7b3ac04` estão na base. **O proprietário aprovou visualmente a nova intro nesta conversa.** A aprovação substitui a pendência de revisão humana registrada no fechamento histórico da intro.

A intro não será redesenhada. Arquivo MP4, componentes web/nativo, BrandExperience, hook, sessão, PresentationContext, tokens de motion, HTML preto, entrega HTTP, layout raiz, Metro e dependências estão registrados por SHA-256 em `.artifacts/phase5-2/20261214/protected-intro-baseline.json`. A guarda `protected-intro.cjs` deve confirmar sua igualdade ao final de cada incremento. MP4: `d8a2b3c590a98e609720af140689100d89d4ba65281182bf080f6be06271614f`.

Recorte autorizado pelo roadmap 5.1: **UX01–04**, copy relacionada e retorno da importação após login (**UX10**). Sem novo formato, regra competitiva, identidade social ou funcionalidade da Fase 5.3. Preservar rascunhos, IDs, vínculos, revisão, parâmetros de origem, retorno, reduced motion, navegação flutuante e todas as apresentações existentes. Banco, migrations, permissões e contratos de sincronização permanecem fora do recorte. Sem push, merge na main, deploy ou build Android.

| Entrega incremental | Critério de aceite |
| --- | --- |
| Sala e intenção de importação — UX01/10 | Nome e Adicionar alcançáveis na primeira viewport de 390 px; importação secundária; login retorna ao campeonato certo e exige nova confirmação, sem cópia automática |
| Estados de listas — UX03 | Loading, falha, filtro sem resultados e vazio confirmado separados; dados já carregados continuam visíveis quando o cliente os preserva; filtro local não exibe erro da nuvem |
| Retomar campeonatos — UX02 | Home com atividade aproxima a lista e ações; primeiro acesso preserva a apresentação existente; cards e filtros mais compactos sem perder origem, status e destino |
| Conta e dispositivo — UX04 | Identidade exibida corresponde ao contexto; editores e textos distinguem conta/dispositivo; nenhum vínculo ou envio de torneio inferido pelo apelido |

## Referência e decisões antes da implementação

Aplicada a habilidade Refero Design. Consulta ao catálogo nesta sessão retornou **`NO_SUBSCRIPTION`**; não foram inspecionadas novas referências de terceiros. Fontes efetivas: capturas auditadas em `.artifacts/phase5-product/20261214/`, componentes/tokens atuais e guias locais `craft-details.md`/`visual-workflow.md`. Foram inspecionadas a sala criada, Home com atividade e conta conectada da auditoria. Esses três estados demonstram a distância da ação e a ambiguidade que esta fase deve corrigir.

**Referência principal: o próprio Matchmaking.** Preservar Barlow/Inter, laranja de ação/seleção, superfícies grafite/preto, canvas claro, logo e navegação. A alteração é de hierarquia/densidade e linguagem, sem nova direção visual ou assets gerados.

| Decisão | Fonte | Papel / motivo |
| --- | --- | --- |
| Colocar participantes antes da importação | UX01 e captura da sala criada | A ação primária é reunir jogadores; cópia é uma intenção secundária explícita |
| Não declarar vazio durante consulta/falha | UX03 e estados reais do cliente | Contagem zero ainda não demonstra ausência de campeonatos |
| Reduzir promoção quando há atividade | UX02 e Home populada | A lista operacional ganha precedência sem substituir a Home de primeiro acesso |
| Nomear conta e dispositivo | UX04 e conta conectada | Apelidos não representam identidade/vínculo comum |
| Retorno de Auth por destinos permitidos | UX10 e fluxo existente | Preservar intenção sem redirecionamento arbitrário nem importação automática |

## Incremento 0 — recuperação concluída

Branch criada sem merge, reset ou stash. Intro íntegra por hash dos arquivos protegidos; testes da entrega anterior permanecem evidência histórica, não uma execução nova da Fase 5.2. Próximo incremento: sala e retorno da importação, seguido de validação específica e atualização deste registro.

## Incremento 1 — participantes e retorno à cópia

Implementados UX01 e UX10. A sala normal começa pelo título/origem e pelos participantes; importação ocupa a área secundária de compartilhamento, substituindo o painel informativo redundante. Em 390 × 844, input e Adicionar aparecem na primeira viewport; o teste exige o fim do botão antes de y=750, acima da navegação flutuante. Inclusão por Enter e persistência local continuam funcionando.

O login preserva `returnTo=import` e o ID local. `authContinuation` admite somente intenções conhecidas; importação requer um torneio ainda existente neste dispositivo e constrói uma rota interna codificada. Não aceita URL arbitrária. Cadastro e recuperação mantêm o contexto na navegação entre formulários. Ao voltar, `showImport=1` dá precedência à intenção de cópia; não abre envio automático. O usuário precisa acionar Salvar, revisar e confirmar novamente. O original, perfil e vínculos locais não são modificados pelo login/importação.

Arquivos: `LobbyScreen.tsx`, `ImportTournament.tsx`, `AuthScreen.tsx`, helper de apresentação `components/authContinuation.ts`, testes Jest e roteiro/fixtures Playwright específicos. Não foram alterados AuthProvider, cliente de autenticação, comandos de importação ou seus contratos. Continuação por e-mail externo/PKCE permanece o comportamento existente; não foi criada persistência nova de intenção entre dispositivos.

Validação nova: TypeScript aprovado; **26/26 Jest em quatro suítes**, incluindo Auth, importação e ambos checkpoints; **2/2 cenários mobile 390** aprovados com serviços simulados e bloqueio de requisições externas. O cenário confirma ausência de POST de importação antes de confirmação e igualdade do original depois da cópia. Capturas em `screenshots/390/01-lobby-primary-action.png` e `02-import-intent-restored.png`, inspecionadas quanto à hierarquia. Exportação aprovada; 14 arquivos da intro protegida iguais à base.

As duas tentativas iniciais do navegador encontraram problemas na fixture: seletor de texto também capturava uma rota anterior mantida oculta pelo router, e o retorno simulado da importação omitia o snapshot exigido pelo cliente. Foram corrigidos o escopo visível e o retorno completo, sem alterar o contrato de produção ou remover asserções. Relatórios `playwright-increment1*.json` preservam as tentativas e a execução corrigida; não somar seus números como uma única matriz.

Próximo incremento: separar estados de carregamento, falha e vazio nas listas, preservando dados já carregados e a paginação existente.

## Incremento 2 — estados honestos nas listas

Implementado UX03 em Home e Torneios. `TournamentListFeedback` só declara vazio após consulta concluída; espera de conta, consulta, erro/offline/acesso encerrado e busca sem resultados recebem tratamentos distintos. `CloudListNotice` mantém retry e paginação e informa quando os cards anteriores continuam disponíveis. O filtro local não mostra avisos nem controles da nuvem. Nenhum estado do cliente remoto foi reimplementado e nenhum dado foi descartado pela UI.

Busca e contagem continuam restritas aos itens carregados; o aviso de paginação explicita esse limite. Não houve busca nova no servidor. Um resultado confirmado vazio é diferente de uma busca sem correspondência, que oferece Limpar filtros. A primeira Home sem conta conserva sua ação de primeiro campeonato.

Validação nova: TypeScript, **14/14 Jest** (estados e fluxos de Home/Perfil) e **3/3 cenários Chromium 390** aprovados. O navegador percorre consulta retida → falha → retry → vazio confirmado nas duas listas; outra prova conserva um card remoto após erro e isola o filtro local. Capturas `03`–`08` em `screenshots/390/`; erro e card preservado foram inspecionados. Serviços simulados, sem escrita externa. A primeira checagem TypeScript encontrou `updatedAt` inexistente na fixture local; a fixture passou a usar `createdAt`, sem mudar o domínio.

Próximo incremento: aproximar cards/ações na Home com atividade e compactar a lista operacional, mantendo foco, nomes, origem e destinos.

## Incremento 3 — retomada e densidade mobile

Implementado UX02. A primeira Home confirmada sem campeonatos mantém o hero original. Quando há atividade ou consulta remota pendente, a abertura operacional é compacta; criação/código continuam acessíveis e os contadores passam para depois dos cards. Na Home, a lista combinada prioriza em andamento, preparação e concluídos, usando recência apenas dentro de cada estado. Ordenação ocorre numa cópia para apresentação e não modifica store ou respostas remotas. Mostra até três itens carregados, com Ver todos preservado.

Os filtros de origem agora usam uma linha: Todos / Dispositivo / Conta, com nomes acessíveis completos preservados e alvos de pelo menos 44 px. Status usa rótulos visuais menores, mantendo os nomes acessíveis e a seleção. Cards compactos reutilizam a mesma identidade, progresso, nomes, status, origem, ação e destino; a variante padrão permanece disponível. Na listagem foram removidos slogan/eyebrow redundantes, sem mudar busca ou paginação.

A inspeção inicial mostrou espaço excessivo em Ver todos e no aviso remoto da Home; ambos foram compactados antes de fechar o incremento. Atualização manual da nuvem continua disponível. Capturas finais deste recorte: `09-home-with-activity.png`, `10-history-compact.png`, `11-filter-no-matches.png`, `12-home-account-resume.png`, em 390 px, revisadas visualmente. Os testes exigem primeiro card da Home antes de y=500 e da lista antes de y=600 nessa largura, com card abaixo de 320 px de altura. As medições estão no anexo `operational-card-position` do relatório.

Validação nova: TypeScript e ESLint aprovados; **15/15 Jest** incluindo prioridade de conta sobre rascunho local sem mutação; **2/2 Chromium 390** aprovados depois do refinamento visual. Enter abre a disputa correta, filtros são limpos e a rota remota mantém `source=cloud`. Exportação aprovada; guarda da intro preservada. As outras quatro larguras serão validadas no gate final, não estão homologadas por este incremento isolado.

Próximo incremento: deixar claros o perfil da conta, o perfil do dispositivo e os limites de envio/participação.

## Incremento 4 — identidade, conta e dispositivo

Implementado UX04. `useDisplayIdentity` fornece somente apresentação para Home e cabeçalho: conta usa seu apelido, perfil ainda pendente usa Sua conta e sessão anônima usa Convidado; sem sessão, usa o apelido deste dispositivo. Não faz leitura de rede, gravação ou vínculo. Conta conectada não herda o nome local silenciosamente.

Perfil distingue `Apelido da conta` de `Apelido deste dispositivo`, com ações e ajuda específicas. O aviso genérico que parecia negar torneios já existentes na conta foi substituído por texto que se refere explicitamente aos campeonatos locais e à cópia voluntária. Participação continua sendo vínculo explícito por convite; nomes iguais não vinculam jogadores. Não foi criado histórico individual remoto. Auth e a orientação inicial também nomeiam o escopo do armazenamento.

Validação nova: TypeScript e lint aprovados; **31/31 Jest em quatro suítes**, incluindo troca conta/dispositivo, convidado, atualização de perfil e limites de dados; **1/1 Chromium 390** aprovado para Home → Perfil → editar apelido local → Home → sair da conta. O teste comprova nome da conta preservado após editar o local, ausência de escrita remota na edição local, identidade local após logout e igualdade de todos os torneios persistidos. Serviços simulados. A tentativa inicial do roteiro capturava também texto de Home de uma rota oculta; o seletor foi restringido à tela visível, sem mudar produção.

Capturas `13-account-profile.png` e `14-device-profile.png` foram inspecionadas. Os seletores de regressões anteriores de Perfil foram atualizados para os novos labels; suas asserções sobre ID, persistência, sessão e isolamento permanecem. A descrição final usa “dados independentes” para não sugerir uma tela de histórico remoto inexistente; as capturas serão renovadas no gate final.

Próximo incremento: gate web nas cinco larguras, regressão local de criação/competição e verificação da integração da intro aprovada. Banco e serviços reais permanecerão fora dos roteiros desta entrega.
