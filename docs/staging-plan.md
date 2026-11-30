# Staging — plano técnico para a Etapa 6B

Preparado em **29/11/2026**, durante a 6A. Este documento é uma proposta de implantação e critérios de entrada. **Nenhum projeto remoto, domínio, conta, serviço pago, SMTP externo, build EAS, migration remota ou deploy foi criado/executado nesta preparação.** O ambiente comprovado continua local; os resultados de aparelho devem ser registrados em [stage-6a.md](stage-6a.md).

A 6B depende de autorização explícita para os serviços externos, seus responsáveis, região, limite de gastos e pessoas admitidas. O plano preserva o backend Node, Auth, PostgreSQL, motor, convites, journal e protocolo Realtime existentes. Não propõe outro backend ou sincronização de escrita offline.

## Arquitetura proposta

```mermaid
flowchart LR
  Phone[Android de testes] -->|HTTPS / WSS| SB[Supabase de staging]
  Browser[Navegador autorizado] -->|HTTPS| Web[Web de staging]
  Phone -->|HTTPS + JWT| Edge[Proxy / TLS da API]
  Web -->|HTTPS + JWT| Edge
  Web -->|HTTPS / WSS| SB
  Edge --> Node[API Node 24 existente]
  Node -->|TLS / login restrito| PG[(PostgreSQL de staging)]
  SB --> PG
  Auth[Auth de staging] --> SMTP[SMTP externo autorizado]
  SB --- Auth
```

O aplicativo continua falando diretamente com Supabase para Auth, perfis permitidos pela Data API e sinais Realtime. Escritas competitivas continuam passando pela API. O telefone nunca recebe conexão PostgreSQL. Banco, Auth e Realtime pertencem a **um projeto exclusivo de staging**, sem dados, usuários, chaves, pepper ou credenciais copiados do computador ou de uma futura produção.

Recomenda-se inicialmente processo Node persistente e uma instância pequena, com região próxima ao banco. A escolha do provedor continua aberta: medir conectividade, suspensão, limites e preço antes de aprovar. Um servidor persistente corresponde ao pool atual e reduz alterações de runtime. Edge/serverless não foi homologado para esta API.

| Ambiente | URLs e identidade | Dados e finalidade |
| --- | --- | --- |
| Web local | Loopback, portas 8081/8090/54321, issuer local | Testes no computador, Mailpit e fixtures locais |
| Android LAN | IPv4 privado explícito para Metro/API/Supabase; HTTP somente de desenvolvimento | Mesmo banco local; acesso apenas na rede privada preparada |
| Staging futuro | Origens HTTPS aprovadas; WSS; issuer real do projeto separado | Contas de teste consentidas, dados fictícios e quota definida |
| Produção | Fora da 6A/6B inicial | Exige decisão e revisão próprias |

Não há domínio escolhido nem registros DNS/associações registrados. Não se devem inserir placeholders de staging no config ativo ou substituir silenciosamente `.env.local`.

## Diferenças que impedem publicar diretamente os scripts locais

`auth:local`, `api:local` e os runners são ferramentas do computador. Validam destino loopback, usam operador local para criar logins descartáveis e não servem como provisionamento remoto. `config.toml` não garante que as opções tenham sido aplicadas a um projeto hospedado.

`backend:build` externaliza pacotes, enquanto `pg` e `jose` estão nas devDependencies da raiz. Antes de hospedar, preparar manifesto/lock e artefato independente com dependências de runtime, Node 24, execução sem Expo/Jest/CLI e instalação reproduzível. Não se pode presumir que `npm ci --omit=dev` da raiz inicia esse backend.

O HTTP atual abre somente em loopback fora de desenvolvimento. Uma VM com proxy TLS no mesmo host pode manter essa fronteira. Hospedagem cujo proxy/container exija outra interface precisará de configuração explícita e validada em 6B. Não usar `NODE_ENV=development`, liberar `0.0.0.0` indiscriminadamente ou transformar `MATCHMAKING_DEV_HOST` em atalho de produção.

O processo atual tem limite de corpo, timeout HTTP, respostas `no-store`, validação JWT e tratamento sanitizado de erros. Ainda faltam empacotamento, readiness/liveness sem dados privados, encerramento com prazo, métricas e validação operacional do destino. O proxy precisa preservar códigos e headers, sem cachear dados autenticados ou registrar corpos/credenciais.

## Configuração e segredos

| Configuração | Destino permitido | Preparação para a 6B |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Bundle web/nativo | URL HTTPS do projeto de staging |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Bundle web/nativo | Chave pública do mesmo projeto, nunca secret/service role |
| `EXPO_PUBLIC_MATCHMAKING_API_URL` | Bundle web/nativo | Origem HTTPS da API de staging |
| `SUPABASE_AUTH_URL` | Servidor | Issuer exato, HTTPS, do projeto de staging; conferir claim `iss` e JWKS reais |
| `DATABASE_URL` | Cofre/processo servidor | Login exclusivo restrito, TLS validado; nunca operador/migrador |
| `MATCHMAKING_INVITE_PEPPER` | Cofre/processo servidor | Novo segredo de staging, criptograficamente aleatório; backup protegido e acesso mínimo |
| `MATCHMAKING_INVITE_BASE_URL` | Servidor | Origem web HTTPS aprovada, com rota de convite e fallback |
| `CORS_ORIGINS` | Servidor | Lista exata de origens web de staging; sem wildcard |
| Credencial de migration | Job/operador autorizado | Separada da API, com acesso limitado ao período de implantação |
| SMTP, CAPTCHA secreto, tokens administrativos e assinatura Android | Cofres específicos | Não entram no cliente, Git, logs ou artefatos revisáveis |

Variáveis `EXPO_PUBLIC_*` são públicas mesmo quando fornecidas por um serviço que chama suas variáveis de “secrets”. O Expo as inclui no código distribuído. URL/chave pública não substituem RLS. [Documentação Expo sobre variáveis](https://docs.expo.dev/guides/environment-variables/).

O arquivo local ignorado `backend/.invite-pepper` deve ser preservado. Não será enviado, apagado ou rotacionado pela 6A. No staging, o mesmo pepper precisa sobreviver ao reinício/substituição da API e ser compartilhado por suas réplicas autorizadas. Sua perda quebra códigos HMAC, buckets e hashes de replays; não basta gerar outro na inicialização. Uma rotação futura precisa de versão de chave, janela de compatibilidade, revogação planejada de códigos e provas de replay. Ainda não existe esse protocolo.

A chave privada ES256 local também não será copiada. Usar o gerenciamento de chaves do projeto separado, guardar só a URL JWKS no verificador e ensaiar rotação com tokens antigos/novos. A implementação atual aceita ES256/RS256, valida issuer/audience/role/UUID/tempo e recusa HS256. A disponibilidade dessas chaves deve ser comprovada no destino antes de distribuir o build.

## Auth, revogação e prevenção de abuso

O verificador atual é criptográfico e **não consulta revogação de sessão**: logout revoga refresh, mas um access JWT já emitido pode funcionar até expirar. Remover membership corta acesso ao torneio; não equivale a encerrar toda a sessão do usuário. A política pública deve definir por escrito a janela tolerada de revogação e o comportamento offline.

Para a 6B, propor duas camadas, ainda não implementadas: manter JWT curto com rotação de refresh do SDK e acrescentar verificação de sessão nas operações consideradas sensíveis. Usar o `session_id` assinado para detectar sessão removida, sem confiar só em `getSession()` do cliente. A documentação permite conferir a existência da sessão em `auth.sessions`, mas presença não comprova validade de todas as políticas de inatividade/duração. Reduzir validade abaixo de cinco minutos é desaconselhado; escolher a janela com base em testes e carga. [Sessões Supabase](https://supabase.com/docs/guides/auth/sessions).

Uma verificação online na API não cobre sozinha leituras diretas Data API/Realtime. Se o requisito for revogação antecipada também ali, a 6B deve revisar suas políticas com um predicado estreito de validade de sessão, disponível apenas para o uso necessário, sem conceder SELECT amplo em `auth.sessions`. Função privilegiada, caso necessária, exige `search_path=''`, nomes qualificados, grants mínimos, custo medido e revisão. Não ampliar `matchmaking_command` para ler todo Auth.

Antes de prometer a janela definida, testar logout remoto, troca de senha, sessão excluída, token ainda assinado, socket já aberto, novo join, Data API, leitura/escrita HTTP, cache e indisponibilidade do verificador. Uma checagem sem cache tem custo/disponibilidade diferentes de uma com cache; o TTL de cache participa da janela. Falha de verificação deve negar a operação remota protegida, mantendo disponível o modo local. Nenhuma dessas garantias novas está entregue na 6A.

Anonymous Sign-ins cria identidade `authenticated` com `is_anonymous=true`; a role `anon` é outra entidade. O serviço e o trigger de ownership atuais recusam proprietário anônimo. Manter essas negativas, o perfil sem edição anônima e a separação entre membership/jogador/owner. Não reivindicar jogador por nome nem converter convidado implicitamente em conta recuperável.

CAPTCHA deve ser configurado **no Auth**, com integração compatível no cliente Android/web e verificação real de token, inclusive para convidados. Uma barreira apenas na interface pode ser contornada pela API pública. Projetar quotas pequenas de signup/guest, recuperação/reenvio de e-mail e limpeza de identidades inativas conforme dependências; o valor local `anonymous_users=200` existe para testes e não é recomendação pública. A documentação recomenda CAPTCHA para convidados e descreve limites Auth configuráveis. [Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous), [rate limits](https://supabase.com/docs/guides/auth/rate-limits).

O limiter de convites atual persiste buckets HMAC no PostgreSQL: 60/IP/minuto para prévia/aceite, mais 20/ator/minuto para aceite. Usa o IP do socket e ignora `X-Forwarded-For`. Atrás de proxy todos podem aparentar o mesmo IP; confiar em qualquer header permitiria falsificação. Antes da abertura externa, definir quais proxies podem fornecer IP, impedir acesso direto à API que contorne o proxy e testar IPv4/IPv6, múltiplos clientes, headers forjados e réplicas. Aplicar orçamento adicional na borda para corpos, conexões, brute force e endpoints ainda sem limite próprio. CORS não restringe clientes nativos ou scripts externos.

A inspeção de `invites.ts` preserva a fronteira já existente: token aleatório de 32 bytes armazenado como digest SHA-256; código de oito símbolos/40 bits protegido por HMAC com propósito separado; prévia sem consumo; aceite explícito sob lock da raiz; limite de usos/validade pelo banco. Credenciais aparecem somente na criação fresca e não são reconstruídas do recibo. Isso reduz exposição, mas não dispensa limites externos, proteção do pepper e revisão dos dados pendentes no journal.

## E-mail, PKCE e links

Mailpit permanece apenas local. Staging precisa de SMTP externo autorizado, domínio remetente e validação DNS solicitada pelo provedor, limites e acompanhamento de falhas. A entrega externa deve ser comprovada com caixas de teste; o SMTP padrão Supabase tem restrições e não substitui essa preparação. Não copiar a quota local `email_sent=100`. [SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp).

Configurar Site URL e redirect allowlist exatos do ambiente: callback HTTPS web e callback do build instalado. Não adicionar wildcard geral, URLs de produção ou esquema de outro ambiente. Preservar PKCE: o verifier permanece na instalação que iniciou cadastro/recuperação, e o link deve voltar a ela. SMTP, navegador de e-mail e redirecionamentos não devem consumir antecipadamente o código nem alterá-lo. Testar confirmação, recuperação, link usado/expirado, abertura fria/quente, callback duplicado e conta trocada durante a troca de código. Não desabilitar PKCE para contornar diferença entre Expo Go e aplicativo instalado.

O scheme `matchmaking` existente permite a prova em development build. Para coexistir com outro app/ambiente, a 6B precisa decidir package/applicationId e scheme exclusivos ou sua estratégia de roteamento, preservando dados existentes. App Links exigem domínio HTTPS aprovado, filtro Android com verificação e `/.well-known/assetlinks.json` correspondente ao package e certificado **do build distribuído**. Universal Links exigirão AASA e associação de domínio/assinatura iOS. Nenhuma associação pode ser declarada funcional apenas pela existência de JSON. [Android App Links Expo](https://docs.expo.dev/linking/android-app-links/), [Universal Links Expo](https://docs.expo.dev/linking/ios-universal-links/).

Convites devem continuar usando `/invite#token=…`, com captura/higienização do fragmento e segredo em header/body para prévia, sem analytics/referrer/cache. Configurar SPA/deep-route fallback para `/invite`, `/invite/[token]`, `/auth/callback` e rotas do torneio, preservando `/.well-known`. Não trocar para token em query/path durante uma migração de domínio sem revisão de logs e histórico. Testar fallback sem app, QR/câmera, copiar/compartilhar e aceite no aplicativo com o mesmo fluxo PKCE.

## PostgreSQL, migrations e conexões

O banco hospedado precisa suportar as sete migrations existentes e os objetos gerenciados Auth/Realtime. Aplicar em ordem, sem editar migrations já entregues. Auditar previamente privilégios do instalador e donos de funções; o `postgres` Supabase não deve ser tratado como superusuário irrestrito. O operador de migration é distinto do login da API, que mantém NOINHERIT/NOSUPERUSER/NOBYPASSRLS e apenas `SET LOCAL ROLE matchmaking_command` dentro da transação.

A migration 007 recusa publicação `supabase_realtime` compartilhada com outras tabelas/schemas ou `ALL TABLES`. Confirmar antes que o projeto separado permite a publicação dedicada e INSERT-only. Não resolver uma recusa apagando publicação alheia ou expondo snapshots completos. Verificar as 17 tabelas com RLS, funções privilegiadas, grants por coluna, schema privado fora da Data API, políticas Realtime e negativas de escrita por cliente/serviço. A configuração de exposição automática de tabelas deve ser conferida no projeto hospedado, não inferida do TOML local.

Para processo persistente, começar avaliando conexão direta; se o host for só IPv4, avaliar Supavisor em modo de sessão. Usar host/usuário reais obtidos do projeto e testar login customizado. O serviço hoje usa pool máximo de oito por processo: o orçamento total inclui todas as réplicas, Auth, Realtime, migração e monitoramento. TLS deve verificar CA/hostname; não usar `rejectUnauthorized:false` para fazer a conexão funcionar. [Conexões Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).

Modo transacional é opção futura condicionada a prova: mesmo client entre BEGIN/COMMIT, `SET LOCAL ROLE`, timeouts, advisory locks transacionais, `FOR UPDATE`, REPEATABLE READ, rollback com descarte da conexão e ausência de vazamento de role. O código não usa prepared statements nomeados ou pipelining; isso ajuda, mas não comprova Supavisor remoto. Reexecutar concorrência, idempotência, importação e última vaga/uso nesse caminho antes de adotá-lo. Não migrar para Edge nem trocar driver nesta preparação.

As suítes administrativas atuais recusam destino remoto e criam banco/login local descartável. **Não remover essa proteção** para testar staging. Criar em 6B uma suíte específica de smoke/end-to-end com referência allowlisted de staging, fixtures identificadas e limpeza por IDs exatos, sem poder apagar contas/dados genéricos. Não executar reset ou o runner descartável contra o projeto hospedado.

## Realtime e capacidade

Preservar sinais mínimos INSERT-only, RLS por registro, canal privado, ACK de replicação e releitura autorizada antes/depois do join. O staging gerenciado pode usar versão diferente do Realtime local: validar suporte e comportamento de `postgres_changes_options.wait`, primeiro sinal, refresh, reconexão/background e remoção no socket aberto. Ausência de ACK/sinal deve aparecer como indisponibilidade e manter atualização manual; não marcar Conectado sem reconciliação.

Testar WSS sem bloqueio do provedor/rede, mudança de Wi-Fi/dados móveis e app suspenso. Medir latência commit→sinal→GET, número de sockets/assinaturas, consultas por sinal, espera do pool, CPU/IO e fan-out. O feed retém 256 sinais por torneio e não é fila de entrega; snapshot recupera o estado. A autorização por assinante tem custo, portanto dimensionamento depende de medição. [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).

## Backups, restauração e dados persistidos

Definir responsáveis, RPO, RTO e retenção antes de admitir dados importantes. Confirmar a cobertura do plano escolhido e manter cópia protegida separada quando necessário. O serviço não usa Storage para arquivos, mas um backup de banco não cobre futuros objetos de Storage. Senhas de roles customizadas exigem reposição segura após restauração; pepper, assinatura Android, DNS, SMTP e configuração também precisam de recuperação fora do dump. [Backups Supabase](https://supabase.com/docs/guides/platform/backups).

Ensaiar restauração em destino separado e fechado antes de qualquer restauração no staging ativo. Conferir migrations, RLS, proprietários, grants, publicação, Auth, perfis, eventos/recibos, convites/pepper e continuidade de transações; medir o tempo real. Não confundir backup existente com restauração comprovada.

O protocolo atual não tem época de restauração. Restaurar um ponto antigo pode retroceder revisões/cursor e retirar recibos que um cliente já considera confirmados. Reenviar journal antigo nessa situação pode alterar o estado novamente. A 6B deve definir manutenção com escritas suspensas, identificação da nova época, invalidação/reconciliação de caches e tratamento explícito das tentativas antigas. Até existir prova dessa política, não prometer recuperação transparente nem reenviar comandos antigos automaticamente após restore.

Journal fica separado por API/usuário em localStorage/AsyncStorage e pode conter nomes/snapshot e credencial de aceite **enquanto pendente**. Não é cofre; a sessão nativa usa SecureStore, que tem outro propósito. Definir retenção, limpeza voluntária e tratamento de dispositivo perdido sem quebrar replay. Eventos/recibos privados também podem conter dados históricos; sua exclusão/anonimização precisa preservar ou encerrar explicitamente as garantias de idempotência. Não apagar o original local ou o envelope v1 ao trocar de ambiente/conta.

Para a web, sessão em localStorage exige proteção de origem contra XSS: reduzir scripts terceiros, definir política CSP compatível com o export real, headers, dependências e logs. Não declarar cookie HttpOnly ou criptografia do journal que o app não implementa.

## Auditoria de dependências da 6A

Consulta somente leitura ao registro em **29/11/2026**: `npm audit --json` retornou **22 moderados, zero altos/críticos**. A primeira tentativa foi bloqueada pela sandbox/rede; a repetição autorizada obteve o JSON real. A auditoria foi repetida após `expo-dev-client 58.0.22` e novamente após `expo-system-ui 58.0.7`, confirmando as mesmas contagens/origens. `npm audit --omit=dev --json` confirmou **20 moderados**, também zero altos/críticos. Não houve `audit fix` nem instalação para corrigir esses advisories; as duas bibliotecas pertencem à preparação Android documentada na 6A.

Os 22 nomes são nós afetados do grafo npm; não representam 22 falhas independentes. O relatório contém dois advisories de origem:

| Origem | Evidência na árvore instalada | Correção indicada / limite |
| --- | --- | --- |
| `glob`, [GHSA-3g3m-2fjr-6pw4](https://github.com/isaacs/node-glob/security/advisories/GHSA-3g3m-2fjr-6pw4) | `10.5.0` via cobertura/test-exclude; `13.0.7` via Jest. A travessia pode continuar após AbortSignal/timeout, consumindo IO/CPU. | Advisory: versões 9–14.0.1 afetadas, correção `14.0.2`. Não foi encontrada correção na linha 10/13 consultada. |
| `minimatch`, [GHSA-g3hv-75wg-m249](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249) | `9.0.9` em glob; `10.2.6` em fingerprint/test-exclude. Padrão controlado pelo atacante pode amplificar processamento de globparts. | npm marca `>=7 <11.0.1`; advisory do mantenedor reproduz `10.2.6`, com correção `11.0.1`. Atualização cruza major para os consumidores afetados. |

Propagação observada: `expo → @expo/fingerprint → minimatch` e `jest`/`jest-expo → @jest/* → babel-plugin-istanbul → test-exclude → glob/minimatch`, além dos usos diretos de glob pelo Jest. A lista completa de nós do relatório é: `@expo/fingerprint`, `@jest/core`, `@jest/expect`, `@jest/globals`, `@jest/reporters`, `@jest/transform`, `babel-jest`, `babel-plugin-istanbul`, `expo`, `glob`, `jest`, `jest-circus`, `jest-cli`, `jest-config`, `jest-expo`, `jest-resolve-dependencies`, `jest-runner`, `jest-runtime`, `jest-snapshot`, `jest-watch-typeahead`, `minimatch` e `test-exclude`.

Não classificar todos como “apenas dev”: o comando omitindo dev mantém 20 nós por classificação/compartilhamento da árvore. Isso também não prova que esses módulos foram incluídos no Hermes ou executados pela API. O empacotamento independente do backend deve gerar seu próprio inventário/audit. `pg`, `jose`, Supabase JS, CLI e as bibliotecas de QR não aparecem como origens diretas nesses dois advisories; isso não atesta ausência de outras falhas.

Consulta de candidatos sem instalação: `glob14.0.2` e `minimatch11.0.1` aceitam Node 24, porém não cabem automaticamente nos ranges afetados. O registro também oferece `expo58.1.0` e `jest-expo58.0.16`; o primeiro usa `@expo/fingerprint^0.22.0`, que ainda depende de `minimatch^10.2.6`, e o segundo mantém dependências Jest30. Portanto não há evidência de que esses upgrades eliminem os advisories. Não atualizar Expo/React Native apenas para reduzir a contagem.

A verificação Expo online desta 6A passou a recomendar `expo~58.1.0`, `expo-crypto~58.0.9`, `expo-router~58.0.33` e `jest-expo~58.0.16`. As versões existentes foram preservadas; a comparação offline com a matriz instalada passou com aviso do próprio Expo sobre a confiabilidade dessa modalidade. Esse resultado offline não substitui a divergência online. A 6B deve resolver o gate de compatibilidade com documentação/release notes e regressões antes do build distribuído, sem pressupor que atualizar todos os pacotes corrija os advisories ou que o check online esteja aprovado. Detalhes e comandos executados estão em [stage-6a.md](stage-6a.md).

**Atualização 6A.2, 30/11/2026:** esses quatro alinhamentos foram aplicados após revisão dos changelogs/peers oficiais SDK58, e o `check:deps` online passou. Audit repetido mantém 22 moderados/20 omit-dev e zero altos/críticos: o alinhamento não eliminou glob/minimatch. Toolchain Windows instalada e APK debug arm64 compilado localmente; o S25 continua indisponível, sem instalação ou homologação física. Evidências, falha/correção CMake e comandos estão em [stage-6a-android-validation.md](stage-6a-android-validation.md). Nenhum serviço externo foi provisionado; os demais gates da 6B permanecem.

O `fixAvailable` de npm propõe Expo52/Jest29 e downgrade de jest-expo58.0.6, mudanças incompatíveis com a base atual sem avaliação. Não aplicá-las. A correção futura deve usar patch oficial/backport dos consumidores ou avaliação isolada de override/major, com testes de matching/fingerprint, Jest, Expo check, export web/nativo e development build. Até lá, não aceitar glob/padrões de usuários nas ferramentas de build/teste, restringir CI a código confiável e registrar a exposição residual. Essas medidas não equivalem à correção do pacote.

## Observabilidade e orçamento

Propor logs estruturados com ID de requisição, rota normalizada, código de erro, duração e revisão/cursor quando apropriado, sem Authorization, senha, DSN, corpos, e-mail, código/fragmento de convite ou verifier PKCE. Definir retenção curta e acesso restrito. Medir erros 401/403/409/429/5xx, latência, locks/pool, indisponibilidade Auth/Realtime, reconexões e atraso de sincronização. Alertas devem distinguir conflito esperado, perda de rede e falha do servidor.

| Fonte potencial de custo | O que confirmar antes da autorização |
| --- | --- |
| Supabase | Compute, armazenamento/banco, usuários Auth, conexões/mensagens Realtime, tráfego, pausa e quotas do plano |
| API Node | Instância/memória, tráfego, balanceamento/proxy e se pode suspender ou escalar automaticamente |
| Domínio/TLS | Registro/renovação de domínio e eventuais recursos do provedor; certificado pode ter condições próprias |
| E-mail/CAPTCHA | Mensagens, limite de envio, domínio remetente e condições do provedor escolhido |
| Android/iOS | Tempo/fila e eventual cobrança do build hospedado; conta/assinatura/distribuição de teste conforme plataforma |
| Operação | Logs/métricas, retenção, backup/PITR, cópia externa, restauração e ambientes adicionais |

Complexidade inicial **média/alta**: aplicação já implementada, mas segredos, SMTP, links instalados, pooler, revogação e recuperação exigem prova no destino. Não há estimativa monetária ou compromisso de gratuidade. Antes de contratar, levantar os preços vigentes, desligar autoescala sem teto, definir orçamento/alertas e procedimento de suspensão que preserve dados. Começar com poucos testadores convidados e duração limitada.

## Ordem segura e critérios de entrada da 6B

1. **Fechar a evidência Android local:** instalar o build autorizado, executar a matriz S25/segundo dispositivo e registrar falhas, versão e resultado. Ausência de aparelho deixa esse gate pendente; Hermes não o substitui.
2. **Aprovar serviços externos:** usuário escolhe/autoriza Supabase separado, região, hospedagem Node, domínio/SMTP, participantes, prazo e teto de gastos. EAS hospedado requer autorização própria; não vincular GitHub automaticamente.
3. **Preparar artefatos e política:** pacote runtime independente, configuração explícita por ambiente, revisão de advisories, política de revogação, retenção/journal/pepper, dados fictícios e recuperação/época. Revisar tudo localmente antes de usar credenciais externas.
4. **Provisionar staging fechado, após autorização:** credenciais separadas/cofre, chaves assimétricas, acesso administrativo mínimo e orçamento. Não importar contas ou torneios do dispositivo automaticamente.
5. **Inspecionar e aplicar migrations no destino correto:** verificar projeto/referência, objetos gerenciados/publicação, backup/ponto de retorno e permissões; instalar em ordem por operador distinto do servidor. Registrar hash/versão e execução, sem imprimir segredo.
6. **Configurar borda e identidade:** HTTPS/WSS, CORS exato, proxy confiável/limites, SMTP/CAPTCHA, redirect allowlist e links verificados. Conferir ausência de segredo no web/Hermes e que não há URL HTTP/loopback no build de staging.
7. **Provar transações e autorização no caminho hospedado:** login restrito, TLS/pooler escolhido, falha/rollback, replay, concorrência, último uso/vaga, acesso externo negado, anônimo sem ownership, RLS/Data API e publicação INSERT-only. Não usar o runner administrativo local contra staging.
8. **Provar jornada real externa:** navegador e S25 em redes diferentes, cadastro/e-mail/PKCE, participante/espectador, QR/App Links, ciclo/correção, Wi-Fi/dados móveis, background, refresh, logout/revogação e A/B. Medir sincronização e confirmar snapshot pela API.
9. **Ensaiar recuperação e limites:** backup/restore isolado, época/journal, segredo/role recuperados, indisponibilidade Auth/API/Realtime, alertas, quotas e limite de gastos. Definir responsável pela resposta a incidente.
10. **Abrir lote restrito somente com gates aprovados:** distribuição privada do build, convidados identificados, dados fictícios e coleta de erros sanitizada. Staging não autoriza produção/Play Store ou abertura pública irrestrita.

Cada gate precisa de evidência própria e confirmação da referência/ambiente. Se um gate falhar, registrar a pendência e manter o acesso externo fechado; não enfraquecer JWT, RLS, HTTPS ou idempotência para fazê-lo passar. A preparação documental da 6A não conta como implantação ou homologação dessas etapas.
