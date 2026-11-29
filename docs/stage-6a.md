# Etapa 6A — preparação Android e staging

Iniciada em **29/11/2026**, no Windows/PowerShell, Node **24.22.1**. Esta etapa prepara a homologação; não há acesso ao Galaxy S25 Ultra, execução nativa, APK/IPA, build EAS, ambiente remoto, push ou deploy.

**Preparação 6A entregue no computador:** configuração Android/development build, diagnóstico LAN sem mutação, correções reproduzidas, matriz manual e plano de staging. **208 Jest, 112 Playwright, 48 PostgreSQL, 15 Auth, 10 Realtime, 5 Node backend e 9 Node mobile** aprovados. Homologação física, liberação segura da LAN e alinhamento ao catálogo Expo online permanecem gates explícitos.

## Auditoria inicial e preservação

`main` em **`2d69ea4`**, limpa e sincronizada com `origin/main`. Os oito commits da 5E já foram enviados por autorização posterior; o estado ao encerrar o relatório 5E é histórico. Status, branch, 30 commits, diffs normal/cached e arquivos não rastreados foram examinados antes das edições. Nenhum AGENTS adicional foi encontrado.

Foram lidos README/5E e inspecionados Expo, scripts, Auth, API, Realtime, dependências nativas e configuração pública de exemplo. Já existiam scheme `matchmaking`, teclado Android resize, SafeArea/KeyboardAvoidingView, BackHandler da criação, SecureStore fragmentado, PKCE, modais, redução de movimento, journal, cache isolado e reconciliação Realtime. Motor/store/envelope local e identidade visual são preservados.

Base reexecutada: TypeScript app/backend e ESLint aprovados, **199 Jest/30 suítes**, **5 Node**, **48 PostgreSQL**, **15 Auth** e **10 Realtime** aprovados. Os runners de integração foram executados em sequência, incluindo o restart isolado da suíte Realtime. Docker estava parado e foi iniciado, depois `auth:local` recuperou a stack existente; sem reset, exclusão de volumes, mudança de chaves/pepper ou configuração LAN ativa.

## Checkpoint A — development build

- Expo **58.0.26** e React Native **0.88.1** preservados. Acrescentado `expo-dev-client` **58.0.22**, com faixa **`~58.0.21`** indicada pela matriz do Expo instalado e versão concreta no lockfile. A instalação acrescentou sete pacotes, sem atualizar o SDK.
- Plugins incluem `expo-dev-client`, mantendo scheme, package `app.matchmaking.local`, orientação default e teclado resize. Não há projectId EAS ou conta inventada.
- `eas.json` contém somente perfil `development`, interno, developmentClient e APK. É preparação; nenhum comando EAS/login/link/build hospedado foi executado.
- `start`, `android` e `ios` usam `--go` explícito: instalar dev client não muda silenciosamente o destino anterior para um binário ainda ausente. `android:dev` inicia Metro para development build; `android:build:local` reserva compilação local com dispositivo quando SDK/JDK estiverem disponíveis.
- `.gitignore` protege projetos nativos gerados, binários e chaves; `.easignore` também exclui env reais, backend, Supabase e artefatos de um futuro arquivo de build. A seleção do arquivo de upload deverá ser revisada antes de qualquer build externo autorizado.

`expo config --type introspect --json` executado com sucesso, sem JDK/SDK ou build externo. O manifesto resolvido contém `matchmaking` e `exp+matchmaking`, MainActivity `singleTask`, `adjustResize` e regras `secure_store_backup_rules`/`secure_store_data_extraction_rules`. Isso valida configuração/plugins, não compilação Gradle ou comportamento Android. Backup geral segue a configuração existente; excluir tokens SecureStore não define a política de backup de torneios/journal.

Depois foi executado `expo prebuild --platform android --no-install` em **duas cópias isoladas em `.artifacts/stage6a/`**, sem criar `android/` no projeto principal. O primeiro revelou o aviso real de que `userInterfaceStyle: light` não seria aplicado sem `expo-system-ui`. Acrescentados módulo/plugin **`expo-system-ui ~58.0.7`**, compatíveis com o SDK instalado; o segundo prebuild passou sem esse aviso e gerou `expo_system_ui_user_interface_style=light`. Nenhuma versão de Expo/React Native mudou. A [documentação SystemUI](https://docs.expo.dev/versions/v58.0.0/sdk/system-ui/) confirma essa dependência.

Verificados no projeto gerado: `singleTask`, orientação livre, `adjustResize`, os dois schemes e exclusões SecureStore. O manifesto **Debug** permite cleartext para desenvolvimento LAN; o manifesto principal não ganhou permissão global de HTTP. Merge/compilação Release e rede no aparelho não foram executados; staging deverá exigir HTTPS. Hermes/New Architecture/edge-to-edge permanecem os padrões gerados do SDK. Artefatos gerados são ignorados e não são binários ou fontes nativas entregues no Git.

A cópia de inspeção continha `package.json` com o mesmo nome do app e provocou aviso real de colisão Haste no Jest, mesmo com todos os testes aprovados. `modulePathIgnorePatterns` passou a excluir `.artifacts/`, como TypeScript/ESLint já faziam. As suítes em `tests/` continuam todas disponíveis; nova execução confirma a remoção do aviso.

ADB, emulator, java/javac não encontrados no PATH; ADB também ausente no caminho padrão `%LOCALAPPDATA%\Android\Sdk`. Nenhum SDK/JDK grande foi instalado. Expo Go continua o caminho básico; scheme próprio, cold/warm links e persistência nativa exigem development build/aparelho.

Referências oficiais consultadas: [development builds](https://docs.expo.dev/develop/development-builds/introduction/), [DevClient SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/dev-client/), [compilação local](https://docs.expo.dev/guides/local-app-development/) e [deep links](https://docs.expo.dev/linking/into-your-app/).

## Compatibilidade e dependências — estado inicial

`check:deps` online, nesta data, recomendou Expo `~58.1.0`, Crypto `~58.0.9`, Router `~58.0.33` e Jest Expo `~58.0.16`, falhando na checagem de alinhamento ao catálogo atual. Isso difere da matriz reproduzida do SDK instalado. A checagem em `EXPO_OFFLINE=1` passou contra essa matriz, com o aviso explícito do Expo de validação menos confiável offline. Não se registra a consulta online como aprovada, nem se aplica upgrade de Expo/React Native para silenciar o aviso. As atualizações precisam de avaliação isolada antes de uma publicação.

Auditoria npm inicial: 22 moderados, zero altos/críticos. O [plano de staging](staging-plan.md) detalhará origem, alcance e alternativas; sem `audit fix --force`.

## LAN — inspeção e gate

Interface Ethernet encontrada em **192.168.0.156**, gateway **192.168.0.1**. Endereço pode mudar. A interface WSL tem outro IPv4 privado e não é assumida como rota do telefone. **O perfil Ethernet atual é Público**, conforme consulta somente leitura. Não houve alteração de perfil/regras/firewall. Antes de testar LAN, o usuário deve confirmar que está em rede confiável e ajustar o perfil para Privado se apropriado; não criar exceção ampla em rede Pública.

Portas necessárias: Expo/Metro 8081, API 8090, Supabase Auth/Data API/WebSocket 54321. PostgreSQL 54322 e Mailpit 54324 **não devem ser acessíveis pelo telefone**; seu isolamento é gate anterior ao teste. HTTP LAN web não garante WebCrypto; o caminho nativo de desenvolvimento é distinto de uma futura origem HTTPS de staging.

A consulta encontrou regras **Allow** existentes para Node/Docker no perfil Público, TCP/UDP com porta/origem `Any`, e bindings Docker `0.0.0.0`/`::` para 54321, 54322 e 54324. Portanto **não se comprovou isolamento de banco/Mailpit na LAN**; a simples ausência de uma regra nova não garante bloqueio. Não alteramos essas regras. A stack deste projeto **foi parada com backup padrão** ao terminar as provas, preservando volumes; o roteiro abaixo exige isolamento/verificação antes de reiniciá-la para o S25.

## Checkpoint B — inspeção sem mutação

`npm.cmd run mobile:setup -- --mode web` inspeciona loopback; Android exige `--mode android --ip <IPv4 atribuído>`, com callback Expo Go exato ou `--callback matchmaking://auth/callback` para development build. O plano gerado distingue `--go` de `--dev-client`. Staging exige três origens DNS HTTPS explícitas e não gera comandos de provisionamento.

O script lê configuração/env em memória, omite chaves e valores de erro, recusa segredo em configuração pública, IP inválido/não atribuído, URLs inseguras e CORS amplo. Compara endereço navegável dos e-mails com `external_url`, preserva issuer loopback da API e verifica callback exato. Não escreve arquivo, altera credencial, inicia serviço, consulta projeto remoto ou modifica firewall. Coerência de configuração não comprova que serviço, rota, TLS ou WebSocket estão funcionando.

**Nove testes Node** passaram, incluindo CLI sem mutação e ausência de segredos no output. Inspeção real recusou prontidão Android pois o ambiente permanece loopback, sem callback Expo Go LAN e sem bind/CORS/origem de convite LAN. Isso é o comportamento esperado antes da preparação manual. Na inspeção web, a variável de URL da API não estava no arquivo público existente; o script pede defini-la no processo, conforme o procedimento anterior, sem sobrescrever `.env.local`.

## Checkpoint C — links e movimento

Encontrados e corrigidos problemas reproduzíveis, sem alterar layout/design system:

- A ampliação do QR usava fade apesar da preferência de movimento reduzido. Agora reutiliza `useReducedMotion` e o fechamento Android preserva o QR original.
- Link nativo quente inválido mantinha prévia/apelido/continuação do convite anterior. Trocar A→B podia receber resposta tardia da prévia ou do aceite A e substituir B. Novo link agora limpa o estado, invalida gerações e preserva o journal da requisição já enviada, sem reenviar o POST.
- O processamento da primeira URL era deduplicado antes de sua microtask executar; remontagem de efeitos podia cancelar o processamento e perder o link. A marcação agora só ocorre quando o efeito vivo consome a URL.
- A mesma corrida de aceite foi confirmada no handler web de `hashchange`/`popstate` e corrigida; o fragmento continua removido antes das requisições.

**Nove novos casos Jest**: dois QR, seis links nativos e um web. Sete casos falharam antes de suas correções; os demais preservam retorno de Auth/serialização. O total final de **208 testes/32 suítes** passou, com TypeScript app/backend e ESLint. Isso é prova da lógica React e das cercas, não entrega de deep link pelo Android real. Cadastro, confirmação, refresh, logout, recuperação e convidado foram novamente exercitados no Auth local real; sem enfraquecer PKCE/JWT.

Skill Refero e guia de movimento consultados, referência travada no componente e [design existente](design-decisions.md). A consulta ao catálogo retornou `NO_SUBSCRIPTION`. Sem novos assets, cor, fonte, animação pesada ou redesign.

| Área inspecionada | Implementação preservada | O que ainda exige aparelho |
| --- | --- | --- |
| Shell/teclado | Safe areas, KeyboardAvoidingView e navegação inferior oculta com teclado | Teclado Samsung, resize e barras/gestos com edge-to-edge |
| Voltar/modais | BackHandler por foco na criação; onRequestClose, scroll e insets nos modais | Botão/gesto de voltar e roteamento pelo sistema |
| Layout/fonte | Coluna única com fonte ampliada, rodadas mobile e árvore horizontal medida | Escala real do Android, nomes longos, rotação e ausência de corte |
| Animações | Redução de movimento e cancelamento de timers ao sair; campeão não repete por reconexão | Fluidez real, TalkBack e suspensão sob pressão de memória |
| Auth/ciclo | AppState pausa/retoma refresh, revalida identidade e remove listeners | KeyStore/SecureStore real, processo encerrado e refresh após suspensão |
| Realtime | Leases compartilhados, teardown, backoff e GET antes/depois do join | Troca Wi-Fi/dados móveis, app suspenso e consumo real |

Não foram feitos ajustes especulativos de layout nem medições de FPS, memória, bateria ou desempenho do S25. Os testes web em larguras pequenas e os mocks nativos não comprovam esses resultados.

## Expo Go, instalação própria e ferramentas

| Caminho | Uso nesta etapa | Limite |
| --- | --- | --- |
| Expo Go compatível com SDK 58 | Navegação, criação, código de convite, Realtime e teste inicial de layout | O binário é do Expo Go; `matchmaking://` e configurações próprias não são homologados nele |
| Development build Android | Scheme próprio, links, SecureStore, Back/Share, fechamento/reabertura e configuração nativa | Configurado e prebuild validado; compilação/instalação não executadas sem SDK/JDK/aparelho |
| Hermes Android/iOS | Verificar empacotamento JavaScript | Não é APK/IPA, Gradle, Keychain/Keystore ou execução nativa |
| EAS hospedado | Alternativa futura para gerar APK sem toolchain local | Exige autorização explícita, conta e revisão do arquivo enviado; nada executado |

Para compilar no Windows, instalar Android Studio/SDK conforme [o guia oficial](https://docs.expo.dev/workflow/android-studio-emulator/), JDK 17, Platform 36 e build/platform tools indicados pelo SDK. Configurar `JAVA_HOME`, `ANDROID_HOME` e PATH conforme seus diretórios reais; não copiar valores de outro computador. Conferir `java -version` e `adb version`. No S25, habilitar opções de desenvolvedor/depuração USB e autorizar apenas o computador confiável; `adb devices` deve mostrar o aparelho como `device`, sem publicar seu serial no relatório.

Depois de preparar rede/configuração, com o telefone conectado:

```powershell
npm.cmd run android:build:local
# Após instalar o build; se o Metro já estiver rodando, use o existente:
npm.cmd run android:dev
```

O primeiro comando executa `expo run:android --device`, gera o projeto nativo ignorado e compila/instala de verdade. Requer downloads/toolchain; não foi executado aqui. O segundo só inicia Metro e pressupõe APK já instalado. Recompilar após mudar dependência nativa ou config; não apagar dados do app para atualizar. Debug tem ferramentas de inspeção de rede: não compartilhar capturas com sessão, senha ou códigos.

`eas.json` não cria projeto/conta. Um futuro `eas build --platform android --profile development` só poderá ser usado após autorização para o serviço externo e revisão de `.easignore`, variáveis e assinatura. EAS `--local` também pode consultar conta/credenciais e não é alternativa oficialmente suportada em Windows nativo; `expo run:android` é o caminho local indicado aqui. [Limites EAS local](https://docs.expo.dev/build-reference/local-builds/), [.easignore](https://docs.expo.dev/build-reference/easignore/).

## Procedimento LAN reproduzível — não executado no S25

### 1. Conferir isolamento antes de iniciar

PC e telefone na mesma rede **privada e confiável**, sem isolamento de clientes. Descobrir IPv4 do PC e do S25 novamente; `192.168.0.156` é somente o endereço observado nesta execução. Não escolher WSL/VPN por ser o primeiro IP. No PC:

```powershell
Get-NetIPConfiguration
Get-NetConnectionProfile
Get-NetFirewallProfile | Select-Object Name,Enabled
npm.cmd run mobile:setup -- --mode android --ip 192.168.0.156
```

O script é diagnóstico e pode terminar com exit 1 até corrigir as divergências. `ready` significa coerência das configurações verificadas, sem comprovar perfil, firewall, conexão do S25 ou WebSocket. A inspeção inicial não libera a LAN.

Se a rede atual realmente for sua rede confiável, o usuário pode mudar seu perfil para Privado pelas configurações do Windows. Não mudar uma rede pública para contornar o firewall. Revisar regras amplas existentes, inclusive as encontradas nesta auditoria; não basta acrescentar outra regra restrita enquanto a ampla continua aplicável.

Uma opção manual de firewall, **após revisar o perfil e os escopos**, é bloquear os serviços de dados para a sub-rede e permitir somente as três portas de teste para o IPv4 exato do S25. Exemplo em PowerShell administrativo, substituindo os placeholders antes de executar:

```powershell
New-NetFirewallRule -DisplayName 'Matchmaking 6A proteger dados LAN' -Direction Inbound -Action Block -Protocol TCP -LocalPort 54322,54324 -Profile Private -RemoteAddress LocalSubnet
New-NetFirewallRule -DisplayName 'Matchmaking 6A S25 APIs' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8081,8090,54321 -Profile Private -LocalAddress '<IP_PC>' -RemoteAddress '<IP_S25>'
```

**Essas regras não foram criadas.** Não excluir/restringir indiscriminadamente regras de outros projetos. Verificar em outro cliente incluído no escopo, ou no próprio S25, que 54322 e 54324 não aceitam conexão, incluindo IPv6 quando disponível. `Test-NetConnection <IP_PC> -Port 54322`/`54324` em outro Windows deve falhar; a consulta feita no próprio PC não prova isso. Confirmar que a regra de bloqueio foi efetiva no caminho Docker/WSL usado. Se não for possível provar, não prosseguir com LAN.

Para rede não confiável, a [documentação Supabase](https://supabase.com/docs/guides/local-development) descreve rede Docker com `com.docker.network.bridge.host_binding_ipv4=127.0.0.1` e `supabase start --network-id <rede>`: restringe **todos** os serviços a loopback, inclusive Auth, e não oferece LAN direta. Não foi criada nessa etapa. Uma prova USB com encaminhamento de apenas 8081/8090/54321 por `adb reverse` é alternativa a planejar quando ADB estiver disponível; PostgreSQL/Mailpit nunca são encaminhados. Não há túnel público de Auth/API/banco. [Regras Windows](https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/windows-firewall/rules), [New-NetFirewallRule](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule).

### 2. Preparar Auth e callbacks sem trocar o issuer

Com serviços parados e volumes/chaves preservados, revisar **somente localmente** `supabase/config.toml`:

- `auth.external_url = "http://<IP_PC>:54321/auth/v1"`: endereço navegável do e-mail no telefone.
- Manter `auth.jwt_issuer = "http://127.0.0.1:54321/auth/v1"`: claim validada pelo backend local.
- Acrescentar à `additional_redirect_urls` a URL **exata** `exp://<IP_PC>:8081/--/auth/callback` para Expo Go. Conservar os redirects web loopback e `matchmaking://auth/callback` para o build instalado. Confirmar a URL efetivamente retornada por `Linking.createURL` no destino; `exp+matchmaking` é launcher do dev-client, não callback Auth.
- Não usar wildcard geral, mudar chaves/pepper ou desabilitar confirmação/PKCE. `site_url` loopback não substitui o callback explícito do telefone.

Essas edições LAN não foram aplicadas nesta entrega. Depois da preparação do isolamento, `npm.cmd run auth:local` inicia a stack e aplica somente migrations locais já existentes. Se ela estiver rodando com configuração antiga, encerrar as provas e usar `npx.cmd supabase stop` padrão, depois `auth:local`, sem `--no-backup`, reset ou exclusão de volume.

### 3. Iniciar API e Metro em terminais separados

No terminal da API, após conferir o IPv4 atual:

```powershell
$env:MATCHMAKING_DEV_HOST = '192.168.0.156'
$env:MATCHMAKING_INVITE_BASE_URL = 'http://192.168.0.156:8081'
$env:CORS_ORIGINS = 'http://127.0.0.1:8081,http://localhost:8081,http://192.168.0.156:8081'
npm.cmd run api:local
```

No terminal do Expo, mantendo a chave **pública** existente de `.env.local`, sem copiá-la para o relatório:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'http://192.168.0.156:54321'
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://192.168.0.156:8090'
# Repetir somente os valores públicos do servidor para o diagnóstico completo:
$env:MATCHMAKING_DEV_HOST = '192.168.0.156'
$env:MATCHMAKING_INVITE_BASE_URL = 'http://192.168.0.156:8081'
$env:CORS_ORIGINS = 'http://127.0.0.1:8081,http://localhost:8081,http://192.168.0.156:8081'
npm.cmd run mobile:setup -- --mode android --ip 192.168.0.156
npx.cmd expo start --go --lan --clear --port 8081
```

Para o aplicativo instalado, usar o diagnóstico com `--callback matchmaking://auth/callback` e **`npm.cmd run android:dev`**, em vez de iniciar outro Metro/Expo Go. Manter a porta 8081; se ocupada, parar apenas seu servidor ou revisar todas as URLs/allowlists para uma porta explícita, sem aceitar troca silenciosa.

Variáveis de servidor ficam no terminal da API; o diagnóstico no terminal do Expo também pede bind/CORS/origem esperados. Para conferir o conjunto todo, definir as três variáveis públicas de servidor acima nesse processo de diagnóstico, sem colocá-las em `EXPO_PUBLIC_*` ou revelar credenciais. Cada terminal tem seu ambiente; o script não transmite variáveis de um terminal para outro.

No computador, abrir o organizador em `http://127.0.0.1:8081`, usando o mesmo Metro. A origem loopback permite WebCrypto, ainda que suas APIs de teste apontem ao IP LAN. Abrir web em HTTP pelo IP do PC no telefone não comprova Auth: usar Expo Go/build nativo, ou preparar HTTPS confiável também nas APIs em etapa própria. Não desabilitar proteção do navegador.

### 4. Verificar rede, Auth e WebSocket

Antes de credenciais, confirmar as portas necessárias e que as proibidas estão bloqueadas a partir da rede do telefone. No PC, `Test-NetConnection <IP_PC> -Port 54321`/`8090`/`8081` apenas verifica o caminho local. O S25 precisa efetivamente abrir o app e consultar código; resposta HTTP isolada não comprova WebSocket. **Conectado** exige inscrição e GET reconciliado no aplicativo.

Mailpit fica somente no PC, em `http://127.0.0.1:54324`. Cadastro/recuperação devem começar no próprio destino e o link individual deve voltar à mesma instalação/origem PKCE. Copiar o link ao telefone com cuidado, sem logs/prints/Git; não abrir primeiro no navegador do PC quando o verifier está no telefone. Não compartilhar verifier, token ou chave. Usar contas e torneios fictícios próprios.

## Matriz de homologação — preencher no aparelho

Todos os resultados S25 abaixo estão **não executados**. PC/React/bundles não os substituem.

| Caso | Critério de aprovação no S25 | Resultado S25 |
| --- | --- | --- |
| Inicialização fria/quente | Abre sem travar; estado carregado e fontes legíveis | Não executado |
| Local/offline | Cria 4/8/16 sem conta; envelope/rascunho preservados após reinício e Auth | Não executado |
| Conta/perfil | Cadastro, confirmação, login, edição persistida e erro sanitizado | Não executado |
| PKCE/recuperação | E-mail retorna à mesma instalação; senha nova aceita, antiga negada | Não executado |
| Links | Abertura fria/quente, duplicado, expirado/usado e A→B não expõem convite anterior | Não executado |
| Sessão/SecureStore | Fecha/reabre e restaura; refresh real; logout permanece após reinício | Não executado |
| Convidado/A-B | Identidades isoladas; não assume ownership; nenhuma associação por apelido | Não executado |
| Convite/código/QR | Prévia não consome vaga; aceite explícito único; câmera abre destino acessível | Não executado |
| Jogador/espectador | Só leitura competitiva; espectador não ocupa vaga nem altera revisão | Não executado |
| Multiplayer | Entrada, sorteio, placares, final/campeão e correção chegam sem Atualizar | Não executado |
| Reconexão/AppState | Wi-Fi/background/foreground recuperam acesso e snapshot, sem replay de escrita | Não executado |
| Remoção/revogação | Remoção encerra acesso; revogar convite não expulsa admitidos | Não executado |
| Edição concorrente | Outra sessão altera revisão; texto preservado, nova revisão explícita/409 | Não executado |
| Teclado/SafeArea | Samsung não encobre CTA; modal/QR e nav/gesto respeitam áreas do sistema | Não executado |
| Voltar/rotação | Preserva rascunho; fecha modal; cancela animação e mantém estado correto | Não executado |
| Acessibilidade | TalkBack lê rótulos/erros/status; fonte ampliada sem corte; movimento reduzido | Não executado |
| Desempenho/ciclo | Sem listeners/canais duplicados, travamento ou celebração repetida após retomadas | Não executado |

### Jornada PC A / S25 B

1. Registrar versões do app/Expo Go ou APK, Android/One UI, rede e escala de fonte. Guardar evidência do envelope/rascunho local antes de Auth, sem sobrescrever dados existentes.
2. A entra como organizador permanente e cria campeonato online de quatro vagas. B abre o Matchmaking no S25, com conta distinta ou convidado iniciado voluntariamente.
3. A cria convite de jogador; B digita o código, confere a prévia e confirma apelido/entrada. Prévia e login não devem ocupar vaga.
4. A vê automaticamente novo jogador, membership e vaga consumida, sem Atualizar. Nomes iguais não vinculam outra identidade. B não recebe gestão/placar.
5. A completa as três vagas restantes por operações confirmadas e sorteia. Comparar no B ordem/IDs/confrontos com o snapshot persistido; não sortear novamente ao reconectar.
6. A registra cada semifinal; B vê placares e avanço automaticamente. Concluir a final; B recebe campeão/ranking/estatísticas confirmados. Animação sozinha não confirma a gravação.
7. A corrige final e depois muda vencedor de semifinal. Ambos convergem; final/campeão dependentes deixam de estar confirmados quando invalidados. Reconexão simples não repete celebração.
8. Repetir com **outra identidade espectadora**, inclusive após sorteio: não ocupa vaga nem altera chave/revisão. Aceitar outro convite com membro já existente não promove/rebaixa seu papel.
9. Desligar Wi-Fi de B, alterar em A e religar. Estado antigo deve ser sinalizado quando visível; retorno revalida sessão/acesso e busca a versão atual, sem aplicar comando offline.
10. Repetir background/foreground e fechamento/reabertura, em intervalos curtos e suficientes para observar refresh real. Não forjar JWT ou mudar relógio do telefone para declarar refresh testado.
11. Em duas sessões do **organizador**, deixar placar aberto, alterar noutra e tentar salvar o antigo. Deve exigir revisão explícita ou responder 409; nenhuma correção reaplicada automaticamente.
12. Remover membership do espectador com tela aberta: dados protegidos saem e novas leituras falham. Repetir removendo durante offline: a cópia anterior só é retirada após aviso/revalidação, sem promessa de apagá-la à distância.
13. Revogar convite ainda ativo e confirmar que nova admissão é recusada, sem expulsar quem já entrou. Testar cheio/iniciado, último uso e link usado/expirado sem registrar credenciais.
14. Testar confirmação/recuperação por e-mail e QR com câmera, abertura fria/quente e troca A→B/links inválidos. Testar tanto o código no Expo Go quanto o scheme no build instalado; navegador de câmera pode continuar na web sem App Links.
15. Testar logout, reinício e outra conta. Convidado anônimo não tem recuperação: use contas de teste permanentes para preservar acessos entre jornadas; não apague armazenamento de um usuário real.
16. Conferir local/rascunho intactos, teclado Samsung, gestos, rotação, TalkBack, fonte ampliada e redução de movimento. Registrar problema com passos e mensagem sanitizada, sem afirmar 60 FPS sem medição.

### Registro que o usuário pode devolver

```text
Data / commit / versão do APK ou Expo Go:
Modelo / Android / One UI:
Rede privada e portas verificadas (sem SSID/endereço público):
Destino: Expo Go | development build:
Casos da matriz: aprovado | falhou | não executado:
Falha: passos -> esperado -> observado:
Persistência local preservada: sim | não:
Auth/deep links frios/quentes e refresh realmente executados:
Multiplayer jogador/espectador e reconexão realmente executados:
Evidência sanitizada / observações:
```

Não enviar senha, e-mail pessoal, serial do aparelho, JWT, link/código/QR ativo, DSN ou verifier. Se uma etapa não foi executada, manter essa classificação; abrir a Home não homologa Auth/Realtime/SecureStore.

Ao terminar, parar somente API/Metro próprios, usar `supabase stop` padrão quando não precisar da stack e reverter as edições LAN/variáveis que você fez. Remover somente regras temporárias criadas por você depois de parar serviços, preservando o bloqueio necessário contra exposição. Não restaurar regra ampla insegura como suposta limpeza.

## Segurança e preparação da 6B

O [plano de staging](staging-plan.md) foi criado e revisado com fontes oficiais: projeto Supabase separado, API Node existente, HTTPS/WSS, SMTP, CAPTCHA, links verificados, runtime independente, credenciais, backups/época, pooler/TLS, observabilidade e custos qualitativos. Não há contratação, criação de conta/projeto, migrations remotas, domínio ou deploy. A 6B exige autorização dos recursos e limites de gasto.

Revogação criptográfica imediata de access JWT continua não implementada. Proposta: janela curta explícita e verificação de sessão para operações sensíveis, cobrindo também Data API/Realtime antes de prometer logout global. Ownership anônimo continua negado pelo serviço/banco. Pepper/chaves locais preservados; retenção/rotação versionada, eliminação de journal/recibos e recuperação após restore continuam decisões operacionais pendentes.

Auditoria repetida após as duas dependências nativas: **22 moderados** no grafo completo e **20 com omit=dev**, zero altos/críticos. Duas origens reais são `glob`/`minimatch`, propagadas por fingerprint/Jest/cobertura; o plano lista versões, advisories e candidatos incompatíveis. Não foi aplicado downgrade/override forçado. Essa contagem não prova inclusão no Hermes nem exposição de uma API específica. Nenhum novo alerta direto foi apontado nas duas bibliotecas adicionadas; isso não é garantia de segurança.

## Comandos de regressão

Executados nesta etapa, com Node 24 e stack local; DB/Auth/Realtime/E2E devem rodar em sequência. O runner Realtime interrompe somente seu container local identificado e o restaura; não rodar junto de outra prova/aplicação que dependa dele. Antes de iniciar a stack em uma rede, atender ao gate de isolamento acima.

```powershell
npm.cmd run typecheck
npm.cmd run backend:typecheck
npm.cmd run lint
npm.cmd test -- --silent
npm.cmd run mobile:test
npm.cmd run backend:test
npm.cmd run backend:test:db:local
npm.cmd run backend:test:auth
$env:MATCHMAKING_TEST_REALTIME_RESTART = '1'
try {
  npm.cmd run backend:test:realtime
} finally {
  Remove-Item Env:MATCHMAKING_TEST_REALTIME_RESTART
}
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm.cmd run test:auth:e2e
# Somente depois de encerrar o E2E que usa dist:
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
npm.cmd run build:web
npx.cmd expo export --platform android --platform ios --output-dir .artifacts/stage6a-native
```

Também executado `npm.cmd run check:deps`, com divergência online descrita acima; não é uma aprovação. Para reproduzir a comparação limitada à matriz instalada, usar `EXPO_OFFLINE=1` somente durante `check:deps` e remover a variável depois. A instalação das duas bibliotecas usou essa matriz para preservar SDK/RN; o lock registra as versões concretas. Auditorias `npm.cmd audit --json` e `npm.cmd audit --omit=dev --json` foram lidas sem aplicar correções. Não houve `npm ci` limpo nesta execução; o comando permanece disponível para uma nova instalação reproduzível.

## Validação final no computador

| Verificação | Evidência atual |
| --- | --- |
| TypeScript app/backend e ESLint | Aprovados |
| Jest/RNTL | 208 testes / 32 suítes, incluindo 199 anteriores |
| Node backend | 5 aprovados |
| Tooling mobile | 9 aprovados, CLI sem mutação/segredos |
| PostgreSQL real | 48 aprovados; migrations/asserts em banco descartável |
| Auth real | 15 no runner aprovados |
| Realtime real | 10 no runner aprovados, inclusive restart |
| Playwright | **112 aprovados em 18,1 min**, sem falhas/skips, nas quatro larguras existentes |
| Expo config/prebuild | Introspecção e prebuild Android isolado aprovados, sem APK/Gradle |
| Hermes Android/iOS | Exportações finais com SystemUI aprovadas; sem APK/IPA ou aparelho |
| Web/backend | Aprovados; web final reexportada com API estável em `http://127.0.0.1:8090` após o E2E |
| Expo check | Online divergente; matriz instalada offline aprovada com aviso explícito |
| Auditoria npm | 22 moderados / omit-dev 20; zero altos/críticos |

As integrações usam PostgreSQL/Auth/Realtime reais, preservando concorrência/idempotência/RLS. Os 112 casos anteriores foram preservados: Auth, importação, convites/QR, jornadas com sessões independentes, offline, conflitos, correções e remoção. Os testes novos de UI isolam APIs nativas para exercer lógica React e não alegam equivalência a aparelho. Não foram removidos testes para obter aprovação. Traces/screenshots sensíveis permanecem desligados nos arquivos de integração. O build web da suíte permaneceu fixo durante sua execução.

O frontend de links/QR estava finalizado antes do export usado pelo E2E. Durante a matriz foi acrescentado o plugin nativo SystemUI após o aviso do prebuild, sem novo import ou mudança de lógica React/web. Prebuild, Hermes, TypeScript/lint e os 208 Jest foram repetidos com essa configuração final. O bundle web estável foi reexportado após a matriz; manteve 1344 módulos, com as mesmas telas de competição.

Antes de parar a stack, a inspeção confirmou **sete migrations, 17 tabelas de domínio com RLS, publicação dedicada INSERT-only e política de canal privado**. **Zero bancos/logins temporários, contas Auth de teste/anônimas e e-mails temporários remanescentes**. Configuração pública de Auth confere com a stack local. Busca específica por segredos conhecidos do operador, chave privada e pepper em **277 arquivos** revisáveis e artefatos web/Hermes: zero ocorrências, sem imprimir valores. Isso não é auditoria completa de segurança.

Os padrões `.easignore` foram verificados contra caminhos de env real, pepper, chave de assinatura, artefatos/keystore e fontes necessárias; segredos ficaram excluídos e app/config/lock permaneceram incluídos. Não foi gerado nem enviado arquivo EAS. A configuração do futuro upload ainda exige revisão própria antes de autorização externa.

Depois das verificações, `supabase stop --project-id matchmaking` concluiu com `backup:true`. Somente a stack deste projeto foi encerrada; não houve reset ou exclusão de dados. Não deixamos esses serviços publicados enquanto o gate de rede permanece pendente. Docker e outros projetos não foram encerrados. A consulta somente leitura ao remoto confirmou `origin/main` em `2d69ea4`, sem enviar os commits 6A.

## Arquivos, checkpoints e continuidade

Configuração/dependências: `app.json`, `package.json`/lock, `eas.json`, `.gitignore`, `.easignore`, `jest.config.cjs`. Tooling: `scripts/mobile-setup.mjs` e testes. Correções: `InviteQr.tsx`, `InviteScreen.tsx`, duas novas suítes RNTL. Documentação: este relatório, `staging-plan.md` e README. Motor, domínio de torneios, Zustand/envelope, tema e logo não mudaram.

| Commit | Checkpoint |
| --- | --- |
| `6f50f57` | Development build Android, Expo Go preservado e auditoria inicial |
| `901cd25` | Diagnóstico somente leitura web/LAN/staging e nove testes |
| `5b5f23d` | Links nativos/web, respostas tardias e movimento do QR |
| `7047def` | Tema Android light e prebuild nativo isolado |
| `3388df4` | Roteiro de homologação e arquitetura/gates de staging |
| `3aff33c` | Artefatos de inspeção fora da resolução de módulos Jest |
| Commit deste relatório | Fechamento da 6A; hash em `git log` e na resposta final |

Stage seletivo, autor histórico somente por comando, sem alterar configuração Git. Nenhum reset/amend/clean/push/deploy, segredo, env real, binário ou artefato no Git. Estado ao encerrar: **`main` limpa, sete commits locais à frente de `origin/main`**, todos desta etapa. O hash do fechamento está em `git log` e na resposta final.

## Entrega e próximos gates

- [x] Preparação Expo Go/development build e configuração Android verificadas localmente.
- [x] Diagnóstico somente leitura, procedimentos LAN/PKCE, matriz S25 e formato de retorno entregues.
- [x] Bugs reproduzidos corrigidos, regressões executadas e fontes/dados locais preservados.
- [x] Auditoria de segurança/dependências e plano de staging sem recursos externos.
- [ ] Confirmar rede confiável, revisar regras e provar isolamento das portas de dados antes de ligar a LAN.
- [ ] Disponibilizar SDK/JDK/build instalado e executar a matriz real no S25; iOS continua sem homologação.
- [ ] Resolver a divergência Expo online e revisar advisories antes de distribuir build externo.
- [ ] Autorizar explicitamente serviços/orçamento e cumprir os gates do plano antes da 6B.

Não há requisito de dispositivo declarado homologado. A próxima ação é executar o procedimento no S25 e registrar resultados; a 6B deve começar fechada e condicionada às autorizações e provas operacionais, sem publicar o protótipo local diretamente.
