# Etapa 6A.1 — rede local e validação Android

Execução em **29/11/2026**. Entregues diagnóstico USB e bloqueio de inicialização com publicação insegura. **Homologação Android bloqueada:** o usuário confirmou que o S25 não está disponível agora; ADB/SDK/JDK não estão instalados. O Docker Desktop atual ignora o binding padrão da rede, por isso a stack permanece parada. Sem APK, push, deploy, infraestrutura externa ou instalação de toolchain nesta etapa.

## Checkpoint inicial

`main` limpa em `81ff875`, sete commits da 6A à frente do remoto. Status, branch, últimos 30 commits, diffs normal/cached e arquivos não rastreados foram consultados antes das edições. `git ls-remote origin refs/heads/main` confirmou `2d69ea4`; os sete commits anteriores continuam locais e foram preservados. README, 6A, staging, 5E, Expo/EAS, exemplos públicos, Supabase e scripts locais foram inspecionados.

Base reexecutada: TypeScript app/backend, ESLint, **208 Jest/32 suítes** e **cinco Node backend** aprovados. As integrações de banco/Auth/Realtime não foram reexecutadas com serviços expostos.

## Auditoria somente leitura antes de iniciar serviços

Ethernet com IPv4 privado `192.168.0.156`, gateway `192.168.0.1`, IPv6 global e link-local ativos. Perfil **Público**. WSL tem interface virtual separada; não foi escolhida como destino do telefone. Firewall habilitado nos três perfis, política efetiva de entrada Block/saída Allow. Existem exceções Allow para Node e Docker, TCP/UDP, perfil Público, portas e endereços Any. Não foram alteradas, removidas ou substituídas; seus usos por outros projetos não foram presumidos.

Nenhum listener nas portas 8081/8090/54321/54322/54324 e nenhum container Matchmaking estavam ativos. `netsh interface portproxy show all` não retornou encaminhamentos. Não havia `.wslconfig` de usuário; Docker usa WSL2. Docker Engine **29.9.2**, Linux/Docker Desktop. O banco de outro projeto, `flowboard-db-1`, ligado apenas em loopback/5432, foi preservado.

As exceções amplas e o IPv6 impedem tratar uma nova regra restrita como isolamento suficiente. A LAN permanece bloqueada para homologação. Caminho escolhido: serviços em **127.0.0.1**, preferindo USB/ADB reverse para as três portas necessárias. PostgreSQL/54322 e Mailpit/54324 nunca entram no reverse. A configuração e os bindings efetivos serão conferidos antes de qualquer declaração de prontidão.

## Toolchain e compatibilidade — checkpoint

ADB, Java/Javac, Android Studio e SDK Manager ausentes no PATH; variáveis JAVA_HOME/ANDROID_HOME/ANDROID_SDK_ROOT ausentes e diretórios padrão não encontrados. Não foi possível consultar aparelhos com ADB. Não se inferiu que o telefone está desconectado por esse motivo. Sem Gradle, APK, instalação ou execução física.

`check:deps` online continua recusando alinhamento: recomenda Expo `~58.1.0`, Crypto `~58.0.9`, Router `~58.0.33` e Jest Expo `~58.0.16`. A análise das release notes não demonstrou um bloqueio de compilação com a versão atual. Router inclui correção de relançamento de Activity Android que merece avaliação no aparelho. Nenhum pacote foi atualizado nesta etapa; não se declara a consulta online aprovada.

Auditoria repetida: **22 moderados**, ou **20 com omit=dev**, zero altos/críticos; mesmas origens glob/minimatch discriminadas no [plano de staging](staging-plan.md#auditoria-de-dependências-da-6a). Sem audit fix, downgrade ou overrides. Alinhamento online e revisão desses avisos permanecem gates.

## Checkpoint de segurança — configuração não basta

Criada somente a rede bridge `matchmaking_loopback`, com labels de projeto/finalidade, IPv6 desativado e `com.docker.network.bridge.host_binding_ipv4=127.0.0.1`. É o mecanismo descrito na [documentação Supabase](https://supabase.com/docs/guides/local-development). Não foram alterados daemon, contexto, firewall, perfil Windows, rede WSL ou containers de outros projetos.

Uma sonda com a imagem PostgreSQL **já instalada**, executando apenas `sleep`, sem servidor, credencial, volume ou download, mostrou publicação efetiva **0.0.0.0 e ::**. A primeira sequência de comandos prosseguiu indevidamente após a falha da sonda; a validação após o início recusou a stack e executou `supabase stop --project-id matchmaking` com backup padrão. Portanto houve tentativa intermediária de início sem isolamento comprovado. Não se declara que os serviços nunca estiveram publicados durante a execução.

A sequência foi corrigida: agora a sonda obrigatória fica **dentro** do tooling, antes da CLI de serviços. A repetição real de `npm.cmd run auth:local` terminou com exit 1 e `Docker runtime did not honor IPv4 loopback publishing; local services remain blocked.` Nenhum serviço Supabase iniciou nessa repetição; a sonda própria foi removida. Ao final não existem containers Matchmaking nem sondas remanescentes. O volume de dados foi preservado pelo stop padrão.

`local-network.mjs` verifica Engine >=28, rede/labels, ausência de containers alheios, IPv6, modo NAT e ausência de direct routing configurado. Antes de iniciar, prova a publicação real de uma sonda sem serviço. Depois confere **todas** as portas publicadas e identidade/rede dos containers. HostIp wildcard, LAN ou IPv6 não passa. Metadados Docker, que podem conter segredos, são capturados em memória e não entram no output. A sonda só é removida após conferir nome, label aleatório e ID exatos; recurso ambíguo é preservado e bloqueia a execução.

`auth:local` e `db:start` passam por essa fronteira; API e runners locais também recusam stack sem bindings verificados. Stack antiga fora da rede dedicada exige stop padrão explícito; não é migrada silenciosamente. Falha de binding após início tenta parar somente `matchmaking`, com backup. Os scripts não alteram regras globais nem corrigem configurações Docker automaticamente. Executar diretamente `supabase start` contorna essas proteções e **não é o procedimento desta etapa**.

A [documentação Docker Desktop](https://docs.docker.com/desktop/features/networking/) explica seu encaminhamento e o padrão de publicação em todas as interfaces. Há [relato no repositório Supabase](https://github.com/supabase/supabase/issues/51027) sobre a mesma limitação de Desktop e a opção **Settings → Resources → Network → Port binding behavior → Localhost by default**. Esse relato é de macOS; a evidência Windows aqui é a sonda real. O [código CLI 3.3.0](https://github.com/supabase/cli/blob/v3.3.0/apps/cli/src/command-internal/db-bootstrap/docker-create-args.ts) publica portas sem HostIp explícito; não foi localizada opção suportada por projeto que resolva essa configuração Desktop.

**Ação manual antes de retomar:** revisar o impacto dessa opção global de Docker nos outros projetos, encerrar trabalhos que seriam interrompidos e, se apropriado, selecionar Localhost by default. Não é mudança feita nesta entrega. Após aplicar, executar novamente `auth:local`; a sonda deve passar e os bindings devem ser 127.0.0.1. Não remover o gate ou usar `--ignore-health-check` para contorná-lo. Se a configuração não puder ser alterada, manter a stack parada e escolher um runtime isolado revisado separadamente. Sem essa prova, USB com backend e LAN continuam bloqueados.

Mesmo após corrigir o Desktop, **LAN não está liberada**: USB preserva o telefone sem acesso direto ao banco/Mailpit. Uma alternativa LAN futura exige rede confiável confirmada, revisão das regras amplas, tratamento explícito IPv4/IPv6 e teste a partir de outro dispositivo. Não basta mudar o perfil ou adicionar Allow restrito ao lado dos Allows amplos. Não foram criadas regras de firewall nesta execução.

## Toolchain exata para o primeiro build — instalação pelo usuário

Não foram encontrados executáveis `adb`, `java`, `javac`, `studio64` ou `sdkmanager`, variáveis configuradas, diretórios padrão de SDK/Studio/JDK ou instalação registrada nos locais pesquisados. A consulta PnP por nomes Samsung/Galaxy/Android/ADB não encontrou aparelho presente; não coletou InstanceId/serial. O usuário depois confirmou a indisponibilidade do S25. Nenhum `adb reverse`, Gradle, APK ou instalação foi executado.

O roteiro 6A mencionava Platform36. Isso é insuficiente para o **lock atual**: o plugin `ExpoRootProjectPlugin.kt` instalado e os defaults do React Native resolvem os valores abaixo. A [referência SDK58](https://docs.expo.dev/versions/v58.0.0/) confirma compile37/target36; a [compatibilidade AGP9.2](https://developer.android.com/build/releases/agp-9-2-0-release-notes) confirma JDK17/Gradle9.4.1.

| Componente | Preparação compatível com esta base |
| --- | --- |
| Android Studio | Versão estável compatível com AGP9.2; catálogo consultado: Rabbit2 2026.2.2 Patch3 |
| Java | JDK17 x64; por exemplo, [Microsoft OpenJDK17](https://learn.microsoft.com/en-us/java/openjdk/download) |
| SDK Platform | Android API37; target36, min24 definidos pelo projeto |
| SDK Build Tools | 37.0.0 |
| Platform Tools / Command-line Tools | Versões estáveis do SDK Manager, incluindo ADB/sdkmanager |
| NDK Side by side | 27.1.12297006 |
| CMake | RN solicita 3.30.5 ao compilar fonte; instalar pelo SDK Manager, confirmando a resolução no primeiro Gradle |
| AGP / Gradle | 9.2.1 / wrapper9.4.1 gerados; não trocar manualmente |

1. Baixar [Android Studio para Windows](https://developer.android.com/studio) e JDK17 de fonte oficial. Instalar apenas os componentes necessários, sem emulador para esta prova física. Nenhum download grande foi autorizado/executado pelo agente.
2. Abrir **More Actions → SDK Manager**. Em SDK Platforms instalar API37. Em SDK Tools marcar **Show Package Details** e selecionar as versões da tabela, Platform Tools e Command-line Tools. Aceitar licenças conscientemente; não selecionar outro NDK por ser o mais recente. A primeira compilação ainda fará downloads Gradle/Maven.
3. Conferir o diretório de SDK mostrado na UI e o diretório real do JDK. Usar variáveis somente na sessão PowerShell, substituindo o placeholder do JDK; não foram alteradas variáveis globais:

```powershell
$env:JAVA_HOME = 'C:\CAMINHO_REAL_DO_JDK_17'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:Path"
java -version
adb version
sdkmanager --list_installed
```

Se o SDK foi instalado em outro local, ajustar `ANDROID_HOME`. O JDK do terminal e o Gradle JDK do Android Studio precisam ser coerentes; selecionar o JDK17 em **Settings → Build Tools → Gradle** quando usar a IDE. O wrapper resolve Gradle; não instalar Gradle global. **LongPathsEnabled=0** neste Windows e o workspace está em OneDrive/caminho profundo. Não foi alterado o registro nem movido o projeto. Se houver erro de comprimento/arquivo bloqueado no primeiro build, registrar o erro e preparar checkout curto separado, preservando este workspace e dados; não executar clean/reset ou desinstalar o app como tentativa genérica.

4. S25: **Configurações → Sobre o telefone → Informações do software → Número de compilação**, tocar sete vezes e confirmar o PIN; voltar a Configurações → Opções do desenvolvedor → **Depuração USB**. Conectar cabo de dados confiável, desbloquear e autorizar a chave RSA desse computador. Não ativar depuração sem fio ou conceder acesso permanente a computador público.
5. Executar `adb devices` localmente. Deve haver exatamente um aparelho USB autorizado com estado `device`; não copiar serial para relatório, Git, logs ou prints. `unauthorized` exige conferir a autorização no telefone; sem aparelho, testar outro cabo/porta. Se necessário, instalar somente o [driver USB oficial Samsung](https://developer.samsung.com/android-usb-driver). `adb -d` escolhe USB; não usar serial fixo nos scripts. Mais de um USB exige escolher o destino localmente antes de prosseguir.

## USB: HTTP, Realtime e callbacks

`mobile:setup --mode usb` é diagnóstico **somente leitura**. Com a URL da API definida no processo, a inspeção real passou a coerência de configuração: Auth54321, API8090, web8081, external_url/issuer loopback e callback instalado já permitido. Não consulta ADB, firewall, listeners nem serviço; `ready` não é aprovação do transporte. Foram acrescentados três testes USB, preservando os nove anteriores.

USB reverse faz uma porta TCP do telefone chegar ao host. O [roteiro React Native](https://reactnative.dev/docs/running-on-device) recomenda reverse para Metro; o [ADB](https://developer.android.com/tools/adb) fornece a ferramenta. HTTP e WebSocket usam TCP, portanto as três portas são candidatas coerentes; **HTTP/WSS, lifecycle e PKCE ainda precisam da prova no S25**. Nesta stack local Realtime usa `ws://` no proxy54321; staging exige `wss://`/HTTPS.

Sem reverse, 127.0.0.1 do telefone continua sendo o telefone. Com os três reverses, o app pode manter as URLs loopback do computador, sem editar `.env.local`, issuer, external_url ou CORS para IP LAN. Não encaminhar 54322/54324 nem usar `adb reverse --remove-all`, que pode afetar outro trabalho.

Após resolver o gate Docker, no terminal da API:

```powershell
npm.cmd run auth:local
$env:MATCHMAKING_DEV_HOST = '127.0.0.1'
$env:MATCHMAKING_INVITE_BASE_URL = 'http://127.0.0.1:8081'
$env:CORS_ORIGINS = 'http://127.0.0.1:8081,http://localhost:8081'
npm.cmd run api:local
```

Em outro terminal, depois de instalar a toolchain e autorizar o telefone:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
# A chave PUBLICA existente permanece em .env.local.
npm.cmd run mobile:setup -- --mode usb
adb -d reverse tcp:8081 tcp:8081
adb -d reverse tcp:8090 tcp:8090
adb -d reverse tcp:54321 tcp:54321
npm.cmd run android:build:local -- --no-bundler
npx.cmd expo start --dev-client --localhost --clear --port 8081
```

O script existente `android:build:local` compila/instala via Expo; `--no-bundler` evita iniciar Metro implicitamente em LAN. A CLI instalada aceita essa opção. `android:dev` conserva seu comportamento LAN anterior e **não é o comando USB**. O Metro com `--localhost` usa bind127.0.0.1 no código instalado; conferir listener real e interromper se aparecer wildcard. Depois da primeira instalação, repetir os reverses caso Gradle/ADB tenha reiniciado ou após reconectar o cabo. Nenhum dos comandos de build/reverse acima foi executado nesta entrega.

Abra o launcher do development build e selecione o servidor127.0.0.1:8081. Organizador no PC abre `http://127.0.0.1:8081`. Não iniciar outro Metro na mesma porta ou aceitar mudança automática para8082 sem revisar reverse/callback/origem. App package `app.matchmaking.local`, scheme `matchmaking`, `expo-dev-client`, SystemUI e `eas.json` existentes foram preservados.

**Expo Go é um caminho separado:** usar `npx.cmd expo start --go --localhost --clear --port 8081`. O diagnóstico exige `--callback exp://127.0.0.1:8081/--/auth/callback`; essa entrada **não está na allowlist atual**. Para testar e-mail no Go, conferir a URL real gerada, acrescentar somente a entrada exata em `auth.additional_redirect_urls` e reiniciar a stack com stop padrão/auth:local, preservando dados. A alteração não foi feita nesta entrega. O scheme `matchmaking://auth/callback` já permitido pertence ao aplicativo instalado, não ao Expo Go; `exp+matchmaking` é launcher, não callback Auth.

Confirmação/recuperação devem começar no telefone. Mailpit continua acessível **somente no PC** em127.0.0.1:54324. Copiar apenas o link individual para o telefone por meio privado, sem consumi-lo no navegador PC e sem registrar o link; não encaminhar a caixa de e-mails inteira. O link Auth usa127.0.0.1:54321 e precisa do reverse ativo, depois retorna à instalação que possui o verifier PKCE. Não afirmar que enviar esse link prova abertura fria/quente ou recuperação: a jornada exige execução. Nunca desabilitar PKCE/WebCrypto ou trocar JWT/issuer para contornar falha.

Convite `/invite#token=…` continua com origem web loopback. Pelo reverse8081, o navegador do telefone pode chegar à prévia; não há App Links para abrir automaticamente o build. Para a primeira admissão, usar **código dentro do aplicativo**. QR deve ser testado com câmera e também como URL/retorno real; escanear no PC não homologa Android. Não copiar o verifier ao navegador nem usar nova identidade para reivindicar vaga pelo apelido.

Ao terminar, remover apenas `adb -d reverse --remove tcp:8081`, `tcp:8090` e `tcp:54321`, parar seus próprios Metro/API e, se encerrar a prova, usar stop padrão do projeto. Não limpar dados/SecureStore do app real; a conta convidada pode ser irrecuperável.

## Matriz física — pendente

Use **Aprovado / Falhou / Não executado**, data, versão Android/One UI, build/commit e evidência sanitizada. Não registrar serial, senha, JWT, código, QR ou link de e-mail. Todos os itens abaixo continuam **Não executado no S25**.

| Caso guiado | Critério observado no aparelho | Resultado S25 |
| --- | --- | --- |
| Inicialização USB | APK abre; HTTP autorizado e Realtime passam de Conectando para Conectado após GET/ACK/GET | Não executado |
| Campeonato4 | A cria4; B consulta código, inicia convidado e confirma; vaga/membership aparecem em A sem Atualizar | Não executado |
| Sorteio | A completa vagas e sorteia; B vê a mesma ordem/chave, sem gestão/placar | Não executado |
| Semifinais | A registra as duas semifinais; B vê placares e avanços automaticamente | Não executado |
| Final | A conclui; B vê campeão/ranking/estatísticas confirmados | Não executado |
| Correção | Corrigir final e depois semifinal; snapshots convergem e resultados dependentes são invalidados | Não executado |
| Perda do transporte | Remover temporariamente apenas reverse54321/8090 ou desconectar USB; B mostra estado antigo/indisponível, sem escrita otimista | Não executado |
| Reconexão | Recriar reverses; GET autorizado recupera mudanças feitas por A sem repetir escrita/celebração | Não executado |
| Wi-Fi | Em USB, desligar Wi-Fi não prova queda do transporte USB; ensaiar mudança de rede separadamente no caminho efetivo | Não executado |
| Background/foreground | Revalida sessão/acesso, retoma socket e não duplica listeners | Não executado |
| Fechar/reabrir/SecureStore | Restaura identidade e refresh real; não exige apagar dados | Não executado |
| Logout/A→B | Logout persiste após reinício; B não recebe cache/journal de A; local intacto | Não executado |
| Remoção de acesso | Remover espectador em outra identidade; conteúdo sai da tela/cache e novas leituras são negadas | Não executado |
| Revogar convite | Impede nova admissão, preserva membros admitidos e não transforma replay em readmissão | Não executado |
| QR/deep links | Câmera, fallback web e scheme em abertura fria/quente; link inválido/A→B não preserva prévia antiga | Não executado |
| Cadastro/recuperação | E-mail/PKCE volta à mesma instalação; nova senha aceita, antiga e link usado recusados | Não executado |
| Teclado/voltar/safe areas | Samsung, gesto/botão de voltar, modal e CTA sem encobrir conteúdo/rascunho | Não executado |
| Acessibilidade/movimento | TalkBack, fonte ampliada, rotação e movimento reduzido sem cortes ou celebração repetida | Não executado |
| Local | Envelope/torneios/rascunho antes/depois de Auth e multiplayer permanecem preservados | Não executado |

Não remover o jogador participante já iniciado para simular remoção de espectador. Preservar as regras atuais de binding/ownership. A limitação de revogação de JWT emitido, a impossibilidade de apagar cópias já recebidas e o comportamento offline descritos na5E continuam válidos.

## Regressões e limites da prova nesta rodada

| Verificação executada | Resultado 6A.1 |
| --- | --- |
| TypeScript app/backend / ESLint | Aprovados |
| Jest | 208/32 suítes aprovados |
| Node backend | 5 aprovados |
| Node mobile/rede | 27 aprovados:12 diagnóstico +15 proteção Docker |
| Pré-teste Docker real | Falhou na publicação loopback; guard recusou serviços e limpou sonda |
| Web / backend build | Aprovados; URL pública estável127.0.0.1:8090 |
| Hermes Android/iOS | Dois bundles aprovados em `.artifacts/stage6a1-native`; não APK/IPA |
| Prebuild Android | Aprovado em cópia isolada `.artifacts/stage6a1/prebuild`, `--no-install`; sem Gradle |
| Expo online | Falhou por quatro versões divergentes; sem atualização nesta rodada |
| npm audit | 22 moderados; omit-dev20; zero altos/críticos |
| PostgreSQL/Auth/Realtime | Bloqueados pela publicação Docker; não reexecutados nem declarados aprovados |
| Playwright integrado112 | Bloqueado pela mesma causa; não substituído por mocks |
| S25/APK/USB | Não executados; aparelho indisponível e toolchain ausente |

O prebuild confirmou schemes `matchmaking`/`exp+matchmaking`, `singleTask`, `adjustResize`, orientação livre, light/SystemUI e referências às exclusões SecureStore. Manifest Debug permite cleartext de desenvolvimento; manifesto principal não ganhou liberação global. Wrapper9.4.1 preservado. APK/merge Release, Keystore real e funcionamento Android não foram comprovados.

Os 48 PostgreSQL,15 Auth,10 Realtime e112 Playwright da6A são históricos; esta entrega não os converte em novas aprovações. A suíte local de navegador é executada separadamente, sem selecionar as integrações indisponíveis ou relaxar expectativas. Não houve alteração de código do app/motor/store/tema, dependências ou migrations.

Após resolver o gate Docker, repetir **em sequência**, sem exportar em `dist` durante o E2E:

```powershell
npm.cmd run backend:test:db:local
npm.cmd run backend:test:auth
$env:MATCHMAKING_TEST_REALTIME_RESTART = '1'
npm.cmd run backend:test:realtime
Remove-Item Env:MATCHMAKING_TEST_REALTIME_RESTART
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm.cmd run test:auth:e2e
```

O teste Realtime para/reinicia seu container específico; encerrar a prova humana antes. Os runners preservam os limites locais, fixtures por IDs próprios e segredos somente em memória. Esta documentação não autoriza execução desses runners contra staging.

## Arquivos, commits e entrada na 6B

Alterações restritas a tooling (`local-network`, `auth-local`, diagnóstico USB/testes e scripts), comentário do exemplo público e documentação. Nenhum segredo/binário/projeto Android gerado entra no Git. Commits seletivos desta etapa serão listados ao fechar o relatório; os sete commits6A anteriores permanecem intactos e sem push.

O [plano de staging](staging-plan.md) recebeu apenas a informação nova de binding Desktop e toolchain. Entrada na6B ainda exige: publicação local isolada; primeiro APK instalado; matriz S25/segundo dispositivo; compatibilidade Expo resolvida; aprovação de serviços/região/prazo/teto de gastos; pacote independente da API; HTTPS/WSS/SMTP/CAPTCHA; revogação, pepper/journal/recibos e ensaio de recuperação/época. Não houve autorização ou criação de infraestrutura externa. Segurança da rede e homologação física continuam pendências reais.
