# Fase 5.1 — Product Experience Audit

Data: **14/12/2026**. Base: `main`, HEAD **`c616e1c`**, worktree inicialmente limpo. Entrega: diagnóstico e planejamento; nenhuma implementação de produto.

> Atualização posterior: a intro cinematográfica foi aprovada pelo proprietário e a Fase 5.2 foi implementada sobre `7b3ac04`, preservando integralmente essa base. Resultados, commits e continuidade em [phase-5-2-product-experience-continuity.md](phase-5-2-product-experience-continuity.md). O diagnóstico abaixo preserva o estado auditado antes da implementação; UX01–04 e UX10 agora têm a entrega web local descrita na continuidade. Os demais incrementos continuam sujeitos à priorização própria.

## 1. Diagnóstico e escopo

O Matchmaking já permite organizar e concluir uma disputa entre amigos. A identidade tem personalidade, o mata-mata funciona e existe uma base consistente de confirmação, recuperação e acesso por convite. A principal oportunidade agora é **tornar a próxima ação evidente e explicar melhor dispositivo, conta e participação**. Acrescentar formatos ou funções sociais antes disso aumentaria a complexidade de uma experiência que já exige bastante rolagem no celular.

Foram relidos README, continuidades das Fases 2–4, decisões visuais e registros de evolução/arquitetura. As Fases 1–3 permanecem presentes. A Fase 4 está implementada e tecnicamente encerrada no escopo web local, com intro, abertura, feedback oficial e campeão. O registro histórico ainda situa `main` antes da entrega; atualmente `main`, `feat/motion-system-phase4` e o rastreamento local `origin/main` apontam para `c616e1c`. Não houve fetch, troca de branch ou commit.

**A intro foi preservada e não foi objeto de redesign.** Sua substituição pelo vídeo profissional será uma entrega independente. Logo, fontes, navegação, componentes e animações existentes são o ponto de partida deste plano.

### Método e limites da evidência

- Chromium, prioridade em **390 × 844 px**. Revisão complementar de Home, Torneios e Estatísticas em 320, 768 e 1440 px; não é uma nova matriz completa de homologação.
- Campeonato local criado pela interface: quatro jogadores, edição/cancelamento de apelido, sorteio, três resultados com revisão, campeão, estatísticas, histórico e trajetória local. Também foram inspecionados estados vazios, Auth, recuperação e criação em três etapas.
- Navegação em contextos novos e isolados do Playwright, sem abrir o perfil de navegador do usuário. Escritas locais atingiram somente esses contextos descartáveis.
- O preview existente respondeu em `127.0.0.1:8081`; Auth e API estavam indisponíveis em `54321` e `8090`. Não foram iniciados serviços ou criadas contas reais.
- **Nuvem: inspeção visual com respostas HTTP simuladas**, incluindo login, organizador, convites/QR, participante em rascunho, sorteio, resultados, campeão, espectador, loading e erro. Todas as requisições fora do preview foram respondidas pela fixture ou bloqueadas; WebSockets foram fechados. Não comprova Auth, autorização de servidor, entrega Realtime ou multiplayer reais nesta sessão.
- Os resultados históricos da Fase 4 — 145 casos locais, 80 integrados, 267 Jest e recorte final de 15 casos — permanecem referências técnicas da execução anterior, não resultados novos desta auditoria. Não foram repetidas suítes extensas.
- Não houve acesso de escrita ao banco, migrations, alteração de contratos, dependências, build nativo, push, merge ou deploy. Não se afirma uma nova comparação de hashes do banco: ele não foi acessado por estes roteiros.

As observações abaixo são inspeção especializada, não pesquisa com usuários. Posição, conteúdo e comportamento são fatos reproduzidos; impacto em abandono, retenção ou velocidade é uma hipótese a medir.

## 2. Referências e direção preservada

Brief: melhorar a operação de campeonatos casuais por organizadores, jogadores e espectadores, primeiro no celular, sem redesenhar a marca ou começar novos recursos.

Refero foi consultado por interfaces esportivas/gerenciamento de torneios e retornou **`NO_SUBSCRIPTION`**. Não foram inspecionadas novas referências do catálogo nem atribuídos padrões a interfaces de terceiros. O apoio efetivo foi a habilidade Refero Design, seus guias locais de craft/revisão visual, as telas capturadas e o sistema existente.

| Decisão de planejamento | Fonte | Aplicação proposta |
| --- | --- | --- |
| Preservar preto/grafite, laranja, off-white, Barlow e Inter | Tokens, Home e ChampionReveal existentes; pedido | Evoluir hierarquia e densidade sem substituir identidade |
| Priorizar ação sobre explicação repetida | Capturas da sala/Home/Torneios | Colocar continuar/adicionar/confirmar antes de promoção e texto de apoio |
| Distinguir estado vazio de indisponibilidade | Loading/erro reproduzidos e guia de estados | Só declarar ausência de torneios depois de uma consulta concluída |
| Manter nomes e feedbacks acessíveis | Field, navegação atual e guia de formulários | Preservar labels/ARIA; melhorar foco de erro e descoberta dos detalhes |
| Separar dados locais, conta e vínculo competitivo | Arquitetura atual e pedido de preservar dados | Explicar origens sem unir identidades automaticamente |

Não propor outro sistema visual, ícones genéricos adicionais, um feed social vazio ou novas animações para compensar problemas de organização da informação.

## 3. Inventário real de telas e funções

Legenda de evidência: **B** navegador local; **S** navegador com serviços simulados; **C** código; **H** execução histórica documentada.

| Tela/rota | O que existe | Limite ou ausência | Evidência |
| --- | --- | --- | --- |
| `/` | Hero, criar/entrar por código, contadores, lista local/conta, filtros de origem e vazio | Lista operacional fica abaixo do hero; contadores usam os itens carregados | B/S/C |
| `/auth/sign-in`, `sign-up`, `forgot-password`, `reset-password` | Formulários, validações, recuperação, bloqueio sem link válido e uso sem conta | Login desta sessão foi simulado; envio de e-mail não exercitado | B/S; real em H |
| `/auth/callback` | Rota de processamento de retorno Auth/PKCE | Não é outra tela de produto; link real não exercitado agora | C/H |
| `/tournaments` | Busca, origem, status, cards, paginação remota e concluídos | Histórico é um filtro da lista; busca/status operam sobre os itens carregados | B/S/C |
| `/tournament/create` | Identidade, formato e revisão; sete opções de modalidade, “Outro”, rascunho; local/conta | Só mata-mata 4/8/16 é executável | B/S/C |
| `/tournament/[id]` | Entrada que encaminha à sala ou chaveamento conforme estado | Não representa outra tela de gestão | C |
| `/tournament/[id]/lobby` | Adicionar/editar/remover; participação local explícita; exemplo; checkpoint remoto; sorteio; excluir | Confirmar lote na nuvem difere de salvar localmente; importar cria cópia independente | B/S/C |
| `/invite`, `/invite/[token]` | Código/link, preview, conta/convidado e aceite explícito | Entrada remota real depende dos serviços; QR é gerido na sala, não em uma tela separada | B/S/C/H |
| Gestão de convites na sala | Jogar/assistir, validade, usos, QR ampliável, copiar/compartilhar, revogar e remover acesso | Não é lista de amigos; revogar convite não expulsa admitidos | S/C/H |
| Sorteio / MatchReveal | Apresentação automática com pares oficiais da primeira rodada | É uma apresentação sobre a sala, não um sorteio novo por etapa visual | B/S/C |
| `/tournament/[id]/bracket` | Rodadas, árvore completa, confrontos, placares e caminho confirmado | Um único mata-mata; não há calendário, grupos ou chave de perdedores | B/S/C |
| `/match/[id]` | Placar, desempate, revisão, provisório/confirmado, correção e leitura do espectador | Não é placar esportivo em tempo corrido ou editor de sets/séries | B/S/C/H |
| `/tournament/[id]/stats` | Métricas, ranking da disputa e detalhes inline por jogador | Ranking por torneio; detalhes não são um perfil público | B/S/C |
| `/tournament/[id]/champion` | Campeão, final, caminho, estatísticas e compartilhamento de texto | Não gera um card gráfico exportável ou troféu em perfil da conta | B/S/C |
| `/profile` | Conta, apelido local, trajetória local e informação de armazenamento | Não há trajetória competitiva remota/publicação de perfil | B/S/C |
| Navegação flutuante | Início/Torneios/Perfil por rota, seleção, retorno, reserva de espaço e ocultação com input focado | Header no desktop; teclado nativo não homologado aqui | B/C/H |
| Rota inexistente | Fallback em `app/+not-found.tsx` | Não percorrido nesta auditoria | C |

**Placeholders efetivos:** cards desabilitados “Pontos corridos” e “Fase de grupos”, com “Em breve”. São explicitamente indisponíveis, não formatos parcialmente utilizáveis. Dupla eliminação, elencos, séries, amigos, conquistas e rivalidades não possuem telas próprias. Modalidades selecionáveis são rótulo/ícone: todas usam o mesmo motor de placar escalar e eliminação. “Futebol” não implica escalação de equipes; “Vôlei” não implica sets.

## 4. Pontos fortes a manter

- Identidade reconhecível, contraste visual entre competição e formulários, nomes reais e ações coerentes com o estado do torneio.
- Uma disputa local completa funciona sem cadastro; criação tem revisão e rascunho. A nuvem não substitui silenciosamente o original local.
- Edição de apelido exige salvar; revisão de resultado protege uma ação competitiva importante. Correções têm tratamento de dependências, em vez de trocar apenas o nome do campeão.
- Snapshot oficial separado da projeção; loading, erro, reenvio e reconexão já têm infraestrutura. Isso merece evolução de linguagem, não reimplementação dos contratos.
- Campeão combina emoção com final, estatísticas e caminho reais. Navegação flutuante, seleção por rota, labels e redução de movimento são bases úteis existentes.

## 5. Problemas comprovados e prioridades

P0: tarefa essencial bloqueada, perda de dados ou barreira grave. P1: grande fricção em tarefa central. P2: problema moderado de feedback, densidade ou descoberta. P3: acabamento. **Nenhum P0 foi demonstrado no recorte executado**; isso não certifica os fluxos reais da nuvem, não executados nesta sessão. Esforço relativo: B baixo, M médio, A alto; não representa prazo em dias.

As mudanças desta tabela são recomendações, não alterações já realizadas.

| ID | Prioridade | Fato e evidência | Melhoria recomendada | Impacto esperado / esforço |
| --- | --- | --- | --- | --- |
| UX01 | P1 | A sala local criada começa com importação. Em 390 px, input de nome em **y=901** e Adicionar em **y=961**, fora da primeira viewport. `scout-final/18-lobby-created.png` e métricas | Rebaixar importação para ação secundária; apresentar título, origem e adicionar participantes primeiro | Começar a organizar sem procurar o formulário / M |
| UX02 | P1 | Hero permanece dominante na Home com dados; primeiro card em **y=958**. Em Torneios, primeiro card em **y=711**, junto da cápsula; três cards têm 363 px cada. `populated-final/01-home-populated.png`, `03-history-all.png` | Home orientada a retomar a disputa quando houver atividade; filtros e cards mais compactos, preservando a Home de primeiro acesso | Retorno mais direto ao campeonato / M |
| UX03 | P1 | Lista mostra “Seu primeiro campeonato começa aqui” junto de “Buscando…” e também após erro. `cloud-final-v2/17-cloud-api-error.txt`, `18-cloud-loading.txt`; TournamentsScreen usa contagem zero sem separar estado remoto | Separar carregando, indisponível, filtro sem resultados e vazio confirmado; manter dados anteriores quando disponíveis | Evitar sugerir ausência de dados durante falha/consulta / M |
| UX04 | P1 | Conta conectada e torneios remotos coexistem com aviso genérico “Seus campeonatos… ainda não são enviados para sua conta”. Header/Home continuam com apelido local; Perfil tem dois editores. `cloud-final-v2/01-authenticated-profile.png`, `02-profile-local-account.txt` | Nomear “perfil deste dispositivo” e “conta”; explicar que **torneios locais** não são enviados automaticamente. Não juntar dados por apelido | Entender o que está salvo e quem está jogando / M |
| UX05 | P2 | Formato mostra dois grandes cards futuros antes de capacidade/Continuar; área rolável de 1.501 px em viewport útil de 771 px. `scout-final/14-create-format-top.png`, `15-create-format-bottom.png` | Compactar formatos indisponíveis e priorizar as escolhas executáveis. Manter revisão em três etapas antes de propor redução de passos | Menos rolagem sem perder conferência / B–M |
| UX06 | P2 | Editar Ana sem mudar o nome exibe aviso de apelido repetido: a comparação inclui o próprio participante. `hands-on-final/01-participants-edit.png`; LobbyScreen `duplicate` | Excluir a identidade em edição da checagem e ajustar mensagem ao contexto de editar/adicionar | Remover falso alerta / B |
| UX07 | P2 | Ranking tem largura mínima de 620 px; em 390 px as métricas ficam fora do recorte horizontal. Não há indicação textual de arraste. `populated-final/10-statistics-table.png`; StatsScreen | Resumo mobile com posição/nome/vitórias e detalhe expansível; manter tabela completa e indicar rolagem | Ler e comparar sem descobrir a rolagem por tentativa / M |
| UX08 | P2 | Selecionar jogador monta detalhes abaixo da tabela sem mover foco/rolagem. Fechar detalhes estava em **y=847** após clique em viewport de 844 px. `quality/audit.json`, `390-player-details-visible.png` | Trazer detalhes à vista com foco acessível ou expansão associada à linha; respeitar reduced motion | Tornar perceptível o resultado do clique / B–M |
| UX09 | P2 | Erros de login possuem `aria-invalid`/`aria-describedby`, mas o foco permanece em Entrar após envio inválido. `quality/audit.json` | Focar primeiro campo inválido e manter mensagens vinculadas; testar teclado/leitor de tela | Recuperação de erro mais direta / B |
| UX10 | P2 | Importação sem conta encaminha para `/auth/sign-in` sem continuação do torneio; login padrão termina no Perfil. ImportTournament e AuthScreen | Conservar destino da importação depois do login e pedir nova confirmação da cópia | Retomar a intenção de compartilhar, sem importação automática / M |
| UX11 | P2 | “Futebol”, “Vôlei”, “Truco” e “Xadrez” compartilham pontos/placares e desempate externo. Seleção não configura regras específicas. CreateScreen, tipos e engine | Explicitar o modelo genérico atual; futuramente separar modalidade, formato e regra de resultado | Alinhar expectativa antes da competição / M para linguagem; A para regras |
| UX12 | P2 | Busca e filtros da nuvem consideram só páginas carregadas; total da Home soma esse recorte. TournamentsScreen, HomeScreen e CloudListNotice | Informar escopo carregado; planejar busca/contagem no servidor antes de grandes históricos | Evitar interpretar resultado parcial como total / M–A |
| UX13 | P3 | README ainda diz sorteio “pulável”; existem textos extensos repetindo arena/disputa/história e a mensagem preexistente `confirma??o` no Lobby | Atualizar documentação/copy, reduzir slogans recorrentes e manter energia nos momentos competitivos | Precisão e personalidade menos repetitiva / B |

Fontes de código: [Lobby](../src/screens/LobbyScreen.tsx), [Home](../src/screens/HomeScreen.tsx), [Torneios](../src/screens/TournamentsScreen.tsx), [Perfil](../src/screens/ProfileScreen.tsx), [Conta](../src/components/AccountPanel.tsx), [Criação](../src/screens/CreateScreen.tsx), [Estatísticas](../src/screens/StatsScreen.tsx), [Auth](../src/screens/AuthScreen.tsx), [Importação](../src/components/ImportTournament.tsx), [Field/estados](../src/components/ui.tsx).

### Leitura visual e de usabilidade

Hierarquia e identidade são fortes nos títulos, Home e campeão. A dificuldade é a repetição de grandes painéis/descrições entre uma ação e outra. A cápsula é reconhecível e o conteúdo continua alcançável com rolagem; um elemento estar momentaneamente atrás dela não demonstra, por si só, bloqueio permanente. A proposta é aproximar a tarefa e dar melhor densidade aos dados, preservando a reserva de espaço.

O registro de resultado envolve preencher, confirmar revisão e salvar. Não há evidência suficiente para eliminar essa confirmação: ela protege dados relevantes. Convites oferecem controles reais de validade/usos e deixam claro o acesso concedido, mas a gestão fica longa quando criação, QR, convites e membros ocupam o mesmo painel. Separar “Convidar” de “Gerenciar acessos” é uma proposta P2, não uma falha de autorização encontrada.

Em 320/390/768/1440 px não se observou overflow horizontal **da página** nos estados capturados; tabela/árvore têm rolagem interna intencional. Textos são legíveis nas capturas, mas houve leitura parcial das colunas no mobile. Tab percorreu senha, entrar, recuperação, cadastro, uso local e abas. Labels, mensagens de erro e seleção acessível existem; retorno de navegação e campeão reduzido passaram no recorte. Não foi feita certificação WCAG, leitura assistiva integral, zoom de 200%, teclado virtual nativo ou medição nova de FPS. Testes aprovados não demonstram facilidade para iniciantes nem aprovação estética.

## 6. Evolução de formatos e regras — propostas, não recursos atuais

O limite atual é estrutural: `TournamentCapacity = 4 | 8 | 16`, um único `nextMatchId` por partida, vencedor obrigatório e validação de exatamente `capacity - 1` partidas e `log2(capacity)` rodadas. A API cria `single_elimination`; rankings derivam vitórias/saldo/pontos, não uma classificação de liga. O banco também limita capacidade, posições e índices; snapshots/importação são estritos. Não basta habilitar os cards “Em breve”.

| Possibilidade | Prioridade proposta | Complexidade / impacto | Dependências e decisões anteriores à implementação |
| --- | --- | --- | --- |
| Pontos corridos | P2 | Alta; motor, classificação, UI, API e banco | Turno/returno, folgas, empate permitido, pontos e desempates. Separar tabela da liga do ranking estatístico atual; novo gerador de calendário e política de correção |
| Grupos + mata-mata | P2, após liga | Muito alta; múltiplas fases e classificação | Tamanho de grupos, vagas, critérios de empate, cruzamentos e quando congelar classificados. Correção em grupo pode invalidar chave posterior |
| Dupla eliminação | P3 | Muito alta; grafo e UI próprios | Destinos de vencedor **e perdedor**, folgas, final simples ou reset, ordenação e invalidação. O único `nextMatchId` atual não cobre ambos os caminhos |
| Equipes | P2, condicionado à demanda | Alta; identidade do competidor, elenco e acesso | Equipe separada de usuário e de grupo de amigos; elenco por competição, capitão e regras de substituição. Não tratar um apelido de time como elenco implementado |
| Melhor de três | P2 | Média–alta; resultado composto e novos comandos | Entidade série/jogos, vitória ao alcançar duas, regra de empate/mapa/set, correções e apresentação do agregado. Não representar cada jogo como outra rodada do torneio |
| Melhor de cinco | P2, sobre séries | Média depois da base; mesma mudança estrutural | Vitória ao alcançar três, limite de cinco jogos e mesmos contratos versionados; ampliar validação, não duplicar o motor |

Separar três conceitos na evolução: **modalidade** (contexto e vocabulário), **formato** (quem enfrenta quem e quem avança), **regra do resultado** (pontos, sets, desempate ou série). Não oferecer regras oficiais automáticas sem um conjunto definido e validado para cada modalidade. Novos limites de participantes dependem do formato e da capacidade operacional, não de trocar apenas o tipo TypeScript.

## 7. Evolução social e competitiva

As propostas a seguir não são bugs do MVP nem placeholders existentes.

| Possibilidade | Prioridade proposta | Complexidade / impacto | Dependências |
| --- | --- | --- | --- |
| Perfis competitivos da conta | P2 | Alta; dados/privacidade/projeções | Consentimento e visibilidade; vínculo competitivo real por membership, não nome ou `profileId` local; incluir partidas da conta sem fundir o histórico local |
| Histórico individual remoto | P2, base dos perfis | Média–alta; consultas e agregação | Torneio/partida/identidade estáveis, paginação, correções e remoção de acesso. A trajetória local já existe e deve continuar independente |
| Grupos de amigos | P3 | Alta; nova entidade e permissões | Convite ao grupo, admin/moderação, saída/bloqueio e visibilidade. Pertencer ao grupo não deve conceder automaticamente edição de qualquer torneio |
| Rankings entre campeonatos | P3 | Alta; regras e consultas novas | Recorte por modalidade/formato/temporada/grupo; comparabilidade, elegibilidade e tratamento de correções. Somar pontos de futebol e truco não define um ranking competitivo útil |
| Conquistas | P3 | Média–alta; projeções e apresentação | Critérios versionados, concessão idempotente e reversão após correção. Começar com fatos verificáveis, sem badges arbitrários |
| Rivalidades | P3 | Média após identidade/histórico | Confrontos entre identidades estáveis, consentimento/privacidade e recorte comparável; nunca deduzir adversários pelo apelido |
| Espectador ao vivo ampliado | P2 | Média na UI; alta para escala/tempo real contínuo | Leitura e acompanhamento de resultados já existem. Evoluir para partida em destaque, última atualização, favoritos e resumo de eventos. Presença/relógio/pontos durante o jogo exigem comandos, frequência e modelo distintos do resultado final |

Evitar começar por chat, feed genérico ou ranking global: não resolvem a organização da próxima disputa e exigem identidade, privacidade, operação e moderação adicionais.

## 8. Dependências técnicas e fronteiras

Base auditada: [tipos](../src/features/tournaments/domain/types.ts), [motor/ranking](../src/features/tournaments/engine/tournament.ts), [validador](../src/features/tournaments/domain/validation.ts), [snapshots](../src/features/tournaments/domain/snapshot.ts), [store](../src/store/useAppStore.ts), [cliente remoto](../src/features/tournaments/remote/client.ts), [comandos](../backend/src/commands.ts), [repositório](../backend/src/repository.ts), [fundação SQL](../supabase/migrations/20261123000100_tournament_foundation.sql) e [membership competitivo](../supabase/migrations/20261125000600_secure_invites.sql).

1. **Primeiro, UX sem mudança de domínio:** reorganização, copy, estados, foco, densidade e descoberta podem reutilizar contratos atuais. Nenhum desses itens requer migration por definição.
2. **Antes de formatos, uma decisão de arquitetura:** descrever `format`, fases, regras de resultado e versão do agregado; definir estratégias de gerar agenda, registrar/corrigir resultado, classificar e concluir. Preservar o motor v1 para torneios existentes, sem converter competições ativas silenciosamente.
3. **Compatibilidade atravessa todas as camadas:** alinhar domínio, validação, importação, persistência local, snapshots, API, banco e recibos. Validadores atuais rejeitam campos/estruturas extras; especificar versão e estratégia de leitura antes de salvar um formato novo.
4. **Concorrência e permissões continuam centrais:** conservar revisão esperada, lock, comandos idempotentes, recibos e separação preview/oficial. Notificações indicam revisão; não viram fonte canônica ou canal para dados privados. Novos comandos não podem contornar autorização por torneio.
5. **Social requer identidade autoritativa:** `tournament_members.participant_id` já fornece vínculo remoto; `profileId` local preserva associação de domínio, não concede autoridade. Usar esse limite para projeções por conta, equipes e amigos. Permissões e visibilidade devem ser explícitas.
6. **Consultas e escala:** busca/contagem de histórico amplo exigem consultas adequadas e paginação; perfis/rankings podem usar projeções derivadas com tratamento de correção. Avaliar índices, retenção e carga antes de assinaturas abrangentes ou eventos frequentes de placar ao vivo.

Mudanças futuras de schema precisam de novas migrations compatíveis, ensaio de upgrade e autorização própria. As migrations já aplicadas, inclusive 04/09, permanecem imutáveis. Nada dessa evolução foi aplicado nesta sessão.

## 9. Roadmap incremental da Fase 5

| Incremento proposto | Escopo e prioridade | Dependência | Critério de saída |
| --- | --- | --- | --- |
| **5.1 — diagnóstico** | Este documento e evidências | Base atual | Auditoria concluída; nuvem real explicitamente separada da simulação |
| **5.2 — orientação e tarefa principal** | P1: UX01–04; copy e retorno de importação relacionados | Priorizar antes de implementar; sem novo formato | Adicionar participante e retomar disputa mais diretos; conta/local inequívocos; nenhum vazio durante loading/erro; rascunhos, foco e parâmetros preservados |
| **5.3 — operação mobile e estados** | P2: formato compacto, duplicidade, ranking/detalhes, foco de erro e gestão de convites | 5.2 | Inspeção mobile/teclado/reduced motion; tarefa local completa; recorte integrado real quando os serviços estiverem disponíveis |
| **5.4 — especificação de formatos** | P1 de planejamento; entrega de ADR e exemplos, sem habilitar tudo | Decisão sobre primeiro público/modalidade | Casos de liga, empate/correção, séries e compatibilidade v1 definidos; escolher apenas um piloto |
| **5.5 — primeiro piloto competitivo** | P2: proposta inicial é pontos corridos; séries podem preceder se a demanda for de videogame | 5.4 e autorização técnica específica | Mesmo resultado em domínio/UI/servidor; persistência/importação/concorrência e upgrade comprovados, mantendo o legado |
| **5.6 — extensão guiada por uso** | P2: grupos sobre liga; equipes/séries conforme necessidade | Piloto validado | Uma extensão por vez, com regras de classificação, correção e identidade explícitas |
| **5.7 — identidade competitiva** | P2: histórico remoto/perfil e espectador ampliado | Membership, privacidade e consultas | História por conta sem fusão por nome; revogação e correções refletidas; estado de atualização compreensível |
| **Horizonte posterior** | P3: grupos de amigos, rankings, conquistas, rivalidades e dupla eliminação | Adoção e bases anteriores | Descoberta com usuários e avaliação de operação antes de abrir implementação |

Não são compromissos de prazo. P0 tem precedência se uma nova auditoria demonstrar perda de dados, bloqueio de tarefa ou falha grave de acessibilidade.

Para priorizar, medir em uma rodada pequena com organizadores e convidados: conseguir criar/adicionar sem ajuda; encontrar a próxima partida; explicar onde o torneio está salvo; compreender o vínculo do próprio jogador; entrar por convite. Não há baseline humano nesta sessão. Comparar tempo, pedidos de ajuda e erros antes/depois, em vez de inferir usabilidade pelo número de testes aprovados.

## 10. Evidências e reprodução

Pasta local ignorada pelo Git: **`.artifacts/phase5-product/20261214/`**. Os arquivos usam dados sintéticos, não contas ou torneios do operador. Capturas documentam aparência e estado, não aprovação humana ou autorização real do servidor.

| Conjunto final | Cobertura |
| --- | --- |
| `scout-final/` | 19 capturas: primeiro acesso, Auth, erros, criação, modalidade, destino e sala criada |
| `populated-final/` | 13 capturas: Home/lista, perfil, chaveamento, estatísticas, campeão e vazio |
| `hands-on-final/` | 14 capturas: campeonato local feito pela UI, edição, revisão, campeão, detalhes e trajetória |
| `cloud-final-v2/` | 24 capturas: **simulação** Auth/nuvem, gestão/QR, espectador, estados e criação até campeão |
| `quality/` | 12 capturas: 320/768/1440, teclado, detalhe do jogador e campeão reduzido em 390 |

Manifesto: [evidence-summary.json](../.artifacts/phase5-product/20261214/evidence-summary.json). Cada conjunto tem `audit.json`, textos visíveis `.txt` e capturas `.png`. Os conjuntos finais somam **82 capturas**, sem somar preliminares. As versões iniciais foram preservadas: algumas capturaram a rota ainda carregando; os primeiros roteiros também erraram seletores de Editar e do código agrupado. São limitações do roteiro, não falhas do aplicativo. A fixture posterior ajusta também a lista de membros para incluir somente papéis válidos de admitidos.

Exemplos para revisão direta:

- [Home em 390](../.artifacts/phase5-product/20261214/scout-final/01-home-empty.png) e [Home em 1440](../.artifacts/phase5-product/20261214/quality/1440-home.png).
- [Sala local criada](../.artifacts/phase5-product/20261214/scout-final/18-lobby-created.png), [formatos futuros](../.artifacts/phase5-product/20261214/scout-final/14-create-format-top.png) e [falso aviso ao editar](../.artifacts/phase5-product/20261214/hands-on-final/01-participants-edit.png).
- [Lista em 390](../.artifacts/phase5-product/20261214/populated-final/03-history-all.png), [lista em 320](../.artifacts/phase5-product/20261214/quality/320-history.png) e [ranking mobile](../.artifacts/phase5-product/20261214/populated-final/10-statistics-table.png).
- [Revisão de resultado](../.artifacts/phase5-product/20261214/hands-on-final/07-result-review.png), [detalhes do jogador](../.artifacts/phase5-product/20261214/quality/390-player-details-visible.png) e [trajetória local](../.artifacts/phase5-product/20261214/hands-on-final/14-profile-trajectory.png).
- [Conta conectada simulada](../.artifacts/phase5-product/20261214/cloud-final-v2/01-authenticated-profile.png), [QR simulado](../.artifacts/phase5-product/20261214/cloud-final-v2/08-invite-code-qr.png) e [erro de lista simulado](../.artifacts/phase5-product/20261214/cloud-final-v2/17-cloud-api-error.png).

Os roteiros operacionais `audit.cjs` e `cloud.cjs` ficam nessa pasta ignorada; não integram os testes ou o produto. Não executar os runners integrados antigos apenas para abrir o aplicativo, pois eles criam/removem fixtures reais. Nesta sessão foi usada a exportação já existente, com SHA-256 agregado `bdf86c08882268b148c3b24b1209f956f1253e6960fa768e0bcd6be5c8f1494c`, igual à revisão final da Fase 4.

Para abrir a exportação local existente:

```powershell
npm.cmd run preview
```

Endereço: `http://127.0.0.1:8081`. O preview estava disponível durante a auditoria. A nuvem real exige seus serviços e uma sessão válida; as capturas simuladas não tornam esses serviços disponíveis.

## 11. Próximo passo recomendado

Retomar em **`main` / `c616e1c`**, ler este plano e priorizar **5.2: orientação, origem/identidade e ação principal**, começando por UX01, UX03 e UX04. Conferir primeiro as capturas da sala criada e da conta conectada. Essa entrega pode reutilizar o domínio e os contratos existentes; não depende da substituição da intro ou de um novo motor competitivo.

Antes de qualquer implementação posterior, definir o recorte de aceite e preservar criação local, rascunho, revisão, vínculo, retorno, parâmetros `source=cloud`, navegação e reduced motion. A intro profissional permanece em entrega separada. **A Fase 5.1 termina no diagnóstico e no plano; nenhuma funcionalidade futura está autorizada ou implementada por este documento.**
