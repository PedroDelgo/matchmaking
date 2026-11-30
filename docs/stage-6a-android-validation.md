# Etapas 6A.1/6A.2 — ambiente local e validação Android

## 6A.4 — performance: nova homologação pendente em 30/11/2026

A [entrega da Fase 1](stage-6a-product-evolution.md) acrescenta checkpoint de participantes, snapshot confirmado sem refetch obrigatório e placar provisório com rollback. Jest, PostgreSQL/Auth, web e bundles Hermes Android/iOS passaram conforme o relatório. ADB retornou **zero dispositivos**, inclusive na sonda fora do sandbox. Não houve instalação, abertura física, medição de FPS ou teste TalkBack nesta intervenção. Os resultados físicos das seções anteriores continuam históricos e não homologam essas mudanças.

Ao retomar no S25: conferir inicialização/Worklets; criar torneio local e na nuvem; incluir quatro nomes observando “no rascunho”; confirmar o lote (ou sortear diretamente); registrar resultados com conexão lenta/perdida; conferir retorno ao estado oficial e retry sem duplicação; repetir com duas sessões e reconexão. Medir GET/POST reais incluindo Realtime/convites separadamente do budget controlado do relatório. Validar teclado, voltar do Android e edição ainda não confirmada. `metro.config.js`, APK, dependências, Docker, firewall e encaminhamentos não foram alterados nesta entrega.

## Carregamento e reload USB — retomada de 30/11/2026

**Resultado:** o S25 chegou à Home em três aberturas a frio e dois reloads pelo Metro, com navegação Início → Torneios → Perfil → Início aprovada. A sessão permaneceu com ADB autorizado e os três reverses presentes entre 13:52 e 13:57 (America/Sao_Paulo). Não foi necessária nova alteração de runtime ou APK; `metro.config.js`/`fbce7ac` foram preservados.

**Causa observada:** perda do transporte USB/ADB, acompanhada da remoção dos encaminhamentos. Na entrada, Git limpo em `fbce7ac`, Supabase ativo/health 200, Metro e API ausentes, um S25 autorizado sem reverses. Depois o dispositivo desapareceu do ADB e também do PnP Windows (incluindo interfaces Samsung), enquanto o servidor ADB manteve o mesmo PID. A primeira tentativa gerou bundle e mensagens JS, mas perdeu a conexão; essa tentativa não comprovou Home/reload. O usuário informou reconexão em outra porta/cabo; após restaurar somente 8081/8090/54321, os testes abaixo passaram. Isso identifica a falha de transporte nesta retomada, sem isolar cabo, porta ou driver, nem explicar definitivamente toda ocorrência histórica.

API/Metro ausentes foram iniciados nos endpoints existentes, somente em 127.0.0.1. Supabase não foi reiniciado. Não houve mudança de firewall, Docker, Auth, dependências, caches globais, dados do app ou configuração web/iOS. Não houve `gradlew clean`, prebuild, rebuild ou reinstalação. A variável ANDROID_HOME do usuário aponta para `%LOCALAPPDATA%\Android\Sdk`; a sessão antiga do terminal não a herdava, então o diagnóstico usou o caminho absoluto do ADB, sem reconfigurar o ambiente.

**Prova das três etapas:** Metro registrou `Android Bundled`; no aparelho, `files/DevLauncherApp-BridgelessReactNativeDevBundle.js` teve mtime atualizado e 10.245.433 bytes; depois vieram `loadJSBundleFromMetro(): Creating BundleLoader`, `Running "main"` e Home visível. Os reloads foram enviados pelo WebSocket de comandos do próprio Metro (`/message`, protocolo 2), com peers presentes. Portanto não se inferiu sucesso apenas pela porcentagem ou conclusão do bundling.

| Verificação desta retomada | Resultado |
| --- | --- |
| Tentativa anterior à reconexão física | Inconclusiva para Home; perda USB observada, sem nova evidência de falha Worklets |
| Aberturas a frio 1/2/3 (incluindo fechar/reabrir) | Aprovadas: Loader/Main e Home em cada tentativa |
| Reload 1/2 pelo Metro | Aprovados: novo download, Loader/Main e retorno à Home |
| Torneios, Perfil e retorno ao Início | Aprovados por hierarquia UI e screenshots, sem criar dados |
| USB/reverses durante os testes após reconexão | Aprovados na janela observada; sem restauração automática no meio das tentativas |
| Logs dos processos testados | Zero erros Worklets/JS, exceções fatais, ANR ou erros de transporte coletados; Metro sem ERROR/FATAL |
| TypeScript app e lint | Reexecutados e aprovados |
| Suites completas web/backend e fluxos Auth/PKCE/multiplayer no S25 | Não reexecutados/não homologados nesta tarefa |

Persistem avisos do SDK Auth sobre a opção `lock` deprecada; a tentativa inicial também registrou timeout de aquisição sem impedir a execução JS. Não alterada autenticação para eliminá-los. A janela curta não promete estabilidade prolongada ou em outro cabo/porta. Logs Metro/Logcat, metadados, screenshots e XMLs estão em `.artifacts/android-loading/`, ignorado e sem serial no relatório.

**Estado ao encerrar a conferência, 13:57:** Home no S25; ADB `device`, três reverses presentes; uma única instância Metro em 127.0.0.1:8081, `/status` 200/`packager-status:running`; API em 127.0.0.1:8090, consulta sem JWT 401; Supabase em 127.0.0.1:54321 e `[::1]:54321`, Auth health 200. Os serviços foram mantidos ativos para continuar a homologação. Mudanças versionadas desta retomada são somente este registro e o estado resumido no README; nenhum patch de aplicativo foi necessário.

### Repetir abertura e reload sem expor a LAN

Com o S25 desbloqueado/conectado por cabo de dados estável, na raiz:

```powershell
$adbTool = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adbTool devices
# Só continuar com exatamente um dispositivo autorizado (device).
& $adbTool -d reverse tcp:8081 tcp:8081
& $adbTool -d reverse tcp:8090 tcp:8090
& $adbTool -d reverse tcp:54321 tcp:54321
& $adbTool -d reverse --list
```

API e Supabase já estão ativos nesta sessão. Em uma sessão futura, iniciar a stack somente pelo `auth:local` protegido e a API pelo roteiro abaixo, caso estejam ausentes. Não iniciar outro Metro na 8081: usar o atual ou encerrar normalmente a instância anterior antes de executar:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
npx.cmd expo start --dev-client --localhost --port 8081
```

Não foi necessário `--clear` neste diagnóstico. Abrir o development build e selecionar 127.0.0.1:8081; após a Home, pressionar `r` no terminal. Se ADB/reverses desaparecerem, interromper a interpretação do teste, reconectar fisicamente e repetir somente os três encaminhamentos. Acompanhar `adb -d get-state` e `adb -d reverse --list`; não encaminhar banco/Mailpit, imprimir o serial no relatório ou trocar para IP LAN.

## Worklets — inicialização no S25 em 30/11/2026

O usuário instalou a development build e relatou `[Worklets] JavaScript context is not available yet`. O log do aplicativo no S25 Ultra (SM-S938B/API 37) confirmou `WorkletsModule.createHybrid` durante `initializeEagerTurboModules`. A ausência de arquivos Metro/Babel personalizados era normal: o preset Expo já inclui o plugin Worklets. Versões preservadas: Expo 58.1.0, RN 0.88.1, Reanimated 4.7.1 e Worklets 0.13.0; Metro 0.87.1, config Expo 58.0.24.

Criado somente `metro.config.js` como correção de runtime: parte de `expo/metro-config`, chama o `getTransformOptions` original, preserva suas opções (inclusive `experimentalImportSupport: true`) e ativa `inlineRequires` **somente no Android**. Web/iOS recebem o resultado original. A hipótese é sensibilidade à ordem de inicialização dos módulos; o [workaround dos mantenedores](https://docs.swmansion.com/react-native-worklets/docs/0.13/guides/troubleshooting/) é documentado para Worklets 0.13 em Bundle Mode. Isso não isola a causa da exceção nativa observada. Sem Babel personalizado, troca de versões, patches em node_modules ou rebuild/reinstalação do APK.

**Resultado real:** com Metro reiniciado e cache limpo, três aberturas a frio no aparelho chegaram à Home, comprovadas por screenshots e `Running "main"`; nenhum erro de contexto Worklets, erro JS ou exceção fatal nos logs desses processos. O reload adicional por `r` ficou inconclusivo: o aparelho saiu do ADB durante o download. Houve quedas anteriores que apagaram os reverses; o usuário autorizou restaurar exclusivamente 8081/8090/54321. Nenhuma mudança em rede Windows, firewall, Docker, Supabase, Auth ou dados do app.

**Verificações atuais:** TypeScript e lint aprovados; carregamento da configuração e comparação com defaults aprovados para Android/web/iOS; export web aprovado, seus 22 bundles JS idênticos à exportação estável anterior; 9 Playwright desktop de interface/movimento aprovados (34,9s, exit 0) no Metro existente. Não reexecutadas as suítes completas históricas abaixo. Evidências locais ignoradas em `.artifacts/worklets-startup/` e `.artifacts/worklets-web-playwright/`; sem serial no relatório. Isso comprova inicialização, sem homologar ainda Auth/PKCE, multiplayer ou toda a matriz física.

O Metro temporário dos testes foi encerrado; API/Supabase existentes permanecem ativos. Para repetir no PowerShell da raiz, executar (parar com Ctrl+C outro Metro que venha a ocupar 8081):

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
adb -d reverse tcp:8081 tcp:8081
adb -d reverse tcp:8090 tcp:8090
adb -d reverse tcp:54321 tcp:54321
npx.cmd expo start --dev-client --localhost --clear --port 8081
```

Manter o S25 autorizado/conectado; abrir o development build e selecionar 127.0.0.1:8081. Após a Home, `r` no terminal solicita reload. Se o cabo/ADB cair, conferir `adb devices` e restabelecer os mesmos reverses antes de interpretar uma tela de conexão/carregamento como falha Worklets. Para esta mudança bastou reiniciar Metro; o APK instalado foi usado nas três aberturas. A execução 6A.2 abaixo registra o checkpoint anterior, quando o aparelho ainda não estava disponível.

## 6A.2 — execução de 30/11/2026

Toolchain instalada e **APK debug arm64 compilado e inspecionado**. Regressões locais concluídas, inclusive **112 Playwright aprovados em 23,5 minutos, exit 0**. O usuário confirmou novamente que o S25 está indisponível; ADB detectou zero aparelhos. Instalação e homologação física permanecem pendentes. Os registros 6A.1 abaixo são históricos.

- **Git:** recebidos cinco arquivos staged em `07441c8`, sem alterações fora do index. A autoria exata dos 15 commits recentes foi recuperada somente em `.git/config`, conforme autorização 6A.2. Commit pendente concluído: `44bf40a`.
- **Docker:** Desktop 4.96.3/Engine 29.9.2 estavam ativos; `flowboard-db-1` em 127.0.0.1:5432 foi preservado. A primeira sonda recusou publicação insegura. O usuário aplicou **Localhost by default**, com seu próprio reinício do Desktop. A sonda seguinte revelou 127.0.0.1 + `::1`; corrigido o guard para reconhecer ambos como localhost, exigindo IPv4 por publicação e recusando wildcard/LAN/IPv6 global/link-local. Dois casos novos falharam antes e passaram depois; 33 testes mobile/rede aprovados. Commit `50e8cca`.
- **Prova operacional:** `auth:local` passou pelo guard e iniciou seis containers; 54321/54322/54324 publicadas exclusivamente em 127.0.0.1/`::1`, confirmadas no Docker **e nos listeners Windows**. Conexões do host aos próprios endereços não-loopback recusaram 54322/54324 em IPv4/IPv6. Isso não substitui teste a partir de outro cliente. Firewall, perfil de rede, volumes, pepper e chave preservados. LAN continua sem homologação; USB não encaminhará banco/Mailpit.
- **Instalação autorizada:** usuário leu/aceitou explicitamente o [contrato Android SDK](https://developer.android.com/studio/terms). Downloads oficiais com SHA256 conferido: [Microsoft OpenJDK](https://learn.microsoft.com/en-us/java/openjdk/download) 17.0.21.1+2 em `%LOCALAPPDATA%\Programs\Microsoft\OpenJDK17\jdk-17.0.21.1+2`; [Android Studio](https://developer.android.com/studio) Rabbit2/2026.2.2 Patch3 em `%LOCALAPPDATA%\Programs\android-studio` (assinatura Google válida e atalho no menu Iniciar); Command-line Tools 22.0 em `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest`. Wizard/telemetria do Studio não respondidos.
- **SDK instalado:** Platform Tools 37.0.3/ADB 1.0.41, `platforms;android-37.0` revisão 2, Build Tools 37.0.0, NDK 27.1.12297006 e CMake 3.30.5. O ID real da plataforma é `android-37.0`. O Gradle também instalou Build Tools 36.0.0 e CMake 3.22.1 pelos defaults dos módulos; preservados. `sdkmanager --list`/`--list_installed` executados, inventário final com exit 0. A CLI avisa sobre futura substituição por Android CLI; isso não impediu a instalação.
- **Ambiente:** JAVA_HOME, ANDROID_HOME e três entradas PATH definidos somente no usuário; valores anteriores guardados localmente em `%LOCALAPPDATA%\MatchmakingSetup\environment-before.json`. Ambiente de máquina, LongPathsEnabled e workspace original preservados. `java -version`, `javac -version`, `adb version` e Gradle 9.4.1 `--version` passaram usando JDK 17. Não instalado Gradle global, emulador, driver adicional ou serviço pago.
- **Expo:** alinhados somente Expo 58.1.0, Router 58.0.33, Crypto 58.0.9 e Jest Expo 58.0.16, após revisão dos changelogs/peers oficiais SDK 58; RN 0.88.1 e demais versões diretas preservadas. `check:deps` online aprovado. Audit permanece 22 moderados/20 omit-dev, zero altos/críticos; sem audit fix/overrides. Manifests anteriores preservados em `.artifacts/stage6a2/`.
- **Falha real e correção Android:** a primeira compilação falhou no Ninja do Worklets por caminho longo. Selecionar apenas CMake 3.30.5 não resolveu: ambos os pacotes SDK incluem Ninja 1.10.2, enquanto o Expo permitia objetos de 1024 caracteres. O plugin local `plugins/withAndroidCmake.cjs` persiste CMake 3.30.5 e `expo.android.cmakeObjectPathMax=240` no prebuild, permitindo hashing de caminhos. Cache efetivo do Worklets confirmou ambos; a terceira compilação concluiu em 5m04s, 486 tarefas (54 executadas). Restam avisos CMake de comprimento e depreciações Gradle; não impedem este build, nem provam outros caminhos/ABIs. Sem editar node_modules, mover o workspace ou habilitar LongPathsEnabled.
- **APK inspecionado:** `android/app/build/outputs/apk/debug/app-debug.apk`, 92.703.754 bytes, SHA256 `9452f7f032b3a80ff59696e3781b94c5a116813758b4321421a5fea23835299a`. `apksigner verify` e `zipalign -c -P 16 4` passaram. Certificado corresponde ao debug keystore preservado (SHA256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`). Package `app.matchmaking.local`, versão 1.0.0/1, debuggable, ABI arm64-v8a, compile 37/min 24/target 36; schemes `matchmaking`, `exp+matchmaking` e launcher conferidos no manifest compilado. Recursos SecureStore excluem seus dados de backup e transferência. APK, keystore e projeto nativo continuam ignorados pelo Git.
- **Inspeção de valores privados:** nenhum valor privado conhecido encontrado em 281 arquivos (Git, plugin e exports) ou nas 1.310 entradas descomprimidas do APK. Valores não impressos. APK development não embarca JS: precisa do Metro. O scan também cobriu os bundles Hermes exportados separadamente; isso não garante ausência de qualquer segredo desconhecido.
- **Validação final:** TypeScript app/backend, lint, 208 Jest/32 suítes, 5 Node backend, 33 Node mobile/rede, 48 PostgreSQL, 15 Auth, 10 Realtime e 112 Playwright aprovados. Realtime incluiu restart isolado. Builds backend, web e Hermes Android/iOS passaram. Prebuild sem limpeza preservou o hash do debug keystore; Gradle/APK concluídos. Web reexportada após o E2E com API estável `http://127.0.0.1:8090`, removendo a referência efêmera do runner; scan de valores privados repetido e aprovado.
- **Smoke e encerramento:** API manual na 8090 e Metro development na 8081 iniciaram e tiveram listeners Windows somente em 127.0.0.1. Metro `/status` respondeu 200/`packager-status:running`; consulta à API sem JWT respondeu 401. Sem telefone, não houve reverse nem prova USB/PKCE/WS nativa. Metro encerrou normalmente; parada do filho exato da API permitiu cleanup do runner, exit 0. Conferência final: zero usuários/fixtures, perfis, torneios e logins API temporários; sete migrations presentes. Stack Matchmaking parada com backup padrão, sem apagar volumes; nenhuma escuta nas cinco portas do projeto. Docker Desktop e `flowboard-db-1` saudável permaneceram ativos.

Checkpoints locais: `44bf40a` (commit 6A.1 pendente), `50e8cca` (localhost IPv4/IPv6), `fa7aa9b` (alinhamento Expo), `576397a` (CMake/caminhos), mais o commit deste registro/README/plano de staging. Sem EAS hospedado, upload de APK, push ou deploy. Logs SDK/Gradle/audit e sondas estão em `.artifacts/stage6a2/`, ignorado; o APK permanece no projeto Android ignorado. Próxima intervenção humana: conectar/autorizar o S25 e executar a matriz física abaixo. Acesso LAN, segundo dispositivo físico e os serviços externos da 6B continuam sem homologação/autorização.

Para repetir somente o build, sem telefone, carregar o ambiente abaixo e executar na raiz:

```powershell
npx.cmd expo prebuild --platform android --no-install --no-clean
Push-Location android
try {
  .\gradlew.bat :app:assembleDebug --no-daemon --console=plain --max-workers=4 '-PreactNativeArchitectures=arm64-v8a'
} finally {
  Pop-Location
}
```

### Executar com as ferramentas instaladas

No S25, habilitar Opções do desenvolvedor (sete toques em Número de compilação), Depuração USB, conectar cabo de dados, desbloquear e autorizar a chave RSA deste PC. `adb devices` deve mostrar exatamente um aparelho autorizado; não copiar seu serial para o relatório. Não houve reverse ou instalação enquanto o ADB estava vazio.

Em cada terminal já aberto antes da instalação, carregar os valores de usuário (um terminal herdado do VS Code pode ter ambiente antigo):

```powershell
$env:JAVA_HOME = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'User')
$env:ANDROID_HOME = [Environment]::GetEnvironmentVariable('ANDROID_HOME', 'User')
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:Path"
```

Com Docker Desktop ativo, no terminal da API:

```powershell
$env:MATCHMAKING_DEV_HOST = '127.0.0.1'
$env:MATCHMAKING_INVITE_BASE_URL = 'http://127.0.0.1:8081'
$env:CORS_ORIGINS = 'http://127.0.0.1:8081,http://localhost:8081'
npm.cmd run auth:local
# Só continuar se auth:local terminar com sucesso e os bindings forem localhost.
npm.cmd run api:local
```

No terminal do aplicativo, após autorizar o aparelho:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
npm.cmd run mobile:setup -- --mode usb
adb -d reverse tcp:8081 tcp:8081
adb -d reverse tcp:8090 tcp:8090
adb -d reverse tcp:54321 tcp:54321
npm.cmd run android:build:local -- --no-bundler
npx.cmd expo start --dev-client --localhost --clear --port 8081
```

No launcher instalado, selecionar o servidor 127.0.0.1:8081; no PC abrir a mesma origem no navegador. A chave pública permanece no `.env.local` existente. Não iniciar outro servidor na 8081, encaminhar banco/Mailpit, limpar dados do app ou trocar issuer/PKCE. Cadastro/recuperação devem iniciar na instalação que receberá o callback; Mailpit permanece somente no PC. O roteiro de teste A/B e a matriz física abaixo continuam obrigatórios.

## 6A.1 — registro anterior

Execução inicial em **29/11/2026**, reauditada em **30/11/2026**. Entregues diagnóstico USB e bloqueio de inicialização com publicação insegura. **Homologação Android bloqueada:** o usuário confirmou novamente que o S25 não está disponível; ADB/SDK/JDK continuam ausentes. Docker Desktop está desligado nesta retomada; a última sonda real, de 29/11, recusou a publicação. Sem APK, push, deploy, infraestrutura externa ou instalação de toolchain nesta etapa.

## 6A.1 — retomada de 30/11/2026, antes da 6A.2

### Git e preservação

Estado inicial: `main` limpa em `07441c88fc7dd0331d83a5e5f69ff5ad3c377cf8`, igual a `origin/main`. Antes de editar, executados `git status`, `git branch --show-current`, `git log --oneline -30`, `git diff`, `git diff --cached` e `git ls-files --others --exclude-standard`. `git ls-remote origin refs/heads/main` confirmou o mesmo hash no GitHub: **os sete commits da 6A e o commit 6A.1 já estão enviados**, por ação anterior a esta retomada. Não repetidos, alterados ou enviados aqui. Nenhum AGENTS adicional encontrado nos diretórios ancestrais ou no projeto.

README, 6A, 5E, plano de staging, relatório 6A.1 existente, Expo/EAS, TOML, exemplos de ambiente e scripts locais revisados. `.env.local`, chave de assinatura e pepper preservados; nenhum segredo foi impresso ou acrescentado ao Git. Configuração, package/applicationId, dependências e migrations existentes mantidos.

### Rede e serviços

Auditoria somente leitura, antes de qualquer servidor de teste:

| Item | Evidência atual |
| --- | --- |
| Rede ativa | Ethernet, perfil **Público**, IPv4 `192.168.0.156/24`, gateway `192.168.0.1`; IPv6 global e link-local presentes |
| Firewall efetivo | Habilitado em Domain/Private/Public; entrada Block, saída Allow; regras locais permitidas |
| Node | Duas regras de entrada Allow, perfil Public, TCP/UDP, porta/endereço local/remoto Any, programa `C:\Program Files\nodejs\node.exe` |
| Docker | Duas regras equivalentes para `com.docker.backend.exe`, TCP/UDP, perfil Public, escopos Any |
| Listeners do projeto | Nenhum em 8081/8090/54321/54322/54324 na auditoria inicial; processos correspondentes inexistentes |
| Portproxy | `netsh interface portproxy show all` vazio |
| Docker/WSL | Distribuição `docker-desktop` registrada; daemon/pipe Linux e processos Desktop/backend indisponíveis; `.wslconfig` de usuário ausente; sem interface WSL ativa observada |
| Bindings e volumes atuais | Não consultáveis com daemon desligado. Não se inferiu exclusão de containers/volumes; não houve início/parada de containers, probe, alteração global ou remoção nesta retomada |

Comandos: `Get-NetConnectionProfile`, `Get-NetIPAddress`, `Get-NetIPConfiguration`, `Get-NetFirewallProfile -PolicyStore ActiveStore`, `Get-NetFirewallRule` com filtros de aplicação/porta/endereço, `Get-NetTCPConnection -State Listen` associado a `Get-Process`, `netsh interface portproxy show all`, `docker version`, `docker ps -a`, `docker network ls`, `wsl.exe --list --quiet` e leitura seletiva de opções Docker. As opções de binding procuradas não estavam explicitadas no arquivo de settings; isso **não comprova o padrão efetivo**. Consultas Windows/Docker/Git remoto inicialmente recusadas pela sandbox foram repetidas com autorização de leitura; não se confundiu a recusa da sandbox com ausência de configuração.

**Caminho recomendado continua USB**, com todos os serviços no PC em `127.0.0.1` e reverse exclusivamente de 8081, 8090 e 54321. Não exige nova regra Allow de LAN. IPv6/wildcard não passam no guard Docker. PostgreSQL/54322 e Mailpit/54324 ficam fora do reverse e do acesso do telefone. A [documentação Docker Desktop](https://docs.docker.com/desktop/features/networking/) confirma a opção de localhost por padrão e a passagem do tráfego pelo backend; a [documentação de publicação](https://docs.docker.com/engine/network/port-publishing/) explica o alcance das portas e a restrição de versões anteriores ao Engine28.

**LAN continua bloqueada.** Regras amplas existentes não foram alteradas e não há prova a partir de outro cliente IPv4/IPv6. Antes de reativar a stack, revisar manualmente a opção Desktop de binding e seu impacto em outros projetos, como no checkpoint de 29/11 abaixo. Não iniciar a stack diretamente pela CLI nem remover a sonda para contornar esse gate. A opção global só deve ser aplicada pelo usuário após essa revisão; não foi presumida segura para os demais projetos.

### Correção de encerramento após falha

A revisão encontrou uma lacuna no fluxo de `auth:local`: a primeira checagem pós-start aceitava stack parcial, enquanto a checagem final de serviços, status e health ficava fora do tratamento de parada. Uma falha tardia podia deixar containers iniciados em execução. Isso foi identificado por inspeção do código, **sem ocorrência real de exposição nesta retomada**.

`withLocalStartupCleanup` agora cobre todo o período entre início e aprovação final, incluindo o caminho database, reinício DB-only, status, bindings, health assíncrono e aplicação de migrations. Qualquer erro tenta somente `supabase stop --project-id matchmaking`, com backup padrão. Pré-checagens e sonda continuam antes dessa fronteira. Se a parada também falhar, o comando informa que ela não foi confirmada e orienta manter os testes do aparelho bloqueados; não garante que os serviços tenham parado, não imprime saída capturada nem declara encerramento bem-sucedido.

Quatro testes novos cobrem stack sem Mailpit na prova final, publicação IPv6 surgindo após a primeira checagem, falhas de início/status/health e falha da própria parada. Os 27 testes anteriores foram preservados: **31 Node mobile/rede aprovados**. São testes de controle/metadata com doubles, não uma nova prova do runtime Docker. `npm.cmd run auth:local` real recusou o daemon desligado com exit1 e `Docker inspection failed; local services were not authorized.`, antes de criar chave/rede/sonda ou iniciar serviços. A stack real continua desligada.

### Toolchain, USB e build

`adb`, `java`, `javac`, `studio64` e `sdkmanager` ausentes do PATH; JAVA_HOME/ANDROID_HOME/ANDROID_SDK_ROOT ausentes. Diretórios padrão e entradas de instalação de Studio/SDK/JDK não encontrados. Consulta PnP sanitizada: zero nomes Samsung/Galaxy/Android/ADB presentes. **Usuário confirmou nesta conversa: S25 indisponível agora.** Não executados `adb devices`, reverse, Gradle, instalação ou lançamento no telefone; nenhum serial coletado.

O procedimento de instalação Windows11 e autorização física abaixo continua aplicável. Conferidos novamente no código instalado: API37/Build Tools37.0.0, target36/min24, NDK27.1.12297006, CMake3.30.5, AGP9.2.1 e wrapper Gradle9.4.1. [SDK58](https://docs.expo.dev/versions/v58.0.0/) confirma compile37/target36; [AGP9.2](https://developer.android.com/build/releases/agp-9-2-0-release-notes) confirma JDK17/Gradle9.4.1. Não instalar somente Platform36 seguindo o registro histórico 6A. LongPathsEnabled continua0; não alterado registro, PATH global ou diretório do projeto.

`mobile:setup --mode usb`, com API loopback definida apenas no processo, aprovou coerência de URLs, issuer, callback instalado, CORS e origem dos convites. Esse resultado não comprova HTTP, socket, PKCE, SecureStore ou disponibilidade do dispositivo. Realtime permanece no proxy54321, sem porta própria a encaminhar. USB usa HTTP/WS local; staging futuro exige HTTPS/WSS. Expo Go continua um caminho separado, com callback exato ainda ausente da allowlist atual. O roteiro abaixo preserva Mailpit somente no PC e o verifier na instalação que iniciou a autenticação.

Prebuild Android repetido com `--no-install` em **nova cópia isolada** `.artifacts/stage6a1-refresh/prebuild`, contendo somente package/app/EAS, sem copiar env/chaves. Aprovado; package `app.matchmaking.local`, schemes, `singleTask`, resize, orientação livre, SystemUI light e referências SecureStore conferidos. XMLs de backup são recursos da biblioteca SecureStore, não arquivos gerados dentro do app. Não houve Gradle/merge Release, APK ou instalação. A matriz física abaixo permanece inteira **Não executado**; Auth e multiplayer Android ainda não têm resultado.

### Compatibilidade Expo — análise sem atualização

`npm.cmd run check:deps` online terminou com exit1, mantendo **quatro divergências**:

| Pacote | Instalado | Recomendação online |
| --- | --- | --- |
| Expo | 58.0.26 | ~58.1.0 |
| Expo Router | 58.0.32 | ~58.0.33 |
| Expo Crypto | 58.0.8 | ~58.0.9 |
| Jest Expo | 58.0.15 | ~58.0.16 |
| Dev Client | 58.0.22 | Nenhuma divergência apontada |
| SystemUI | 58.0.7 | Nenhuma divergência apontada |
| React Native | 0.88.1 | Nenhuma divergência apontada |
| Reanimated / Worklets | 4.7.1 / 0.13.0 | Nenhuma divergência apontada |
| SecureStore | 58.0.3 | Nenhuma divergência apontada |

Consultados `npm view` dos quatro candidatos e changelogs oficiais da **branch sdk-58**, pois main não mostrava todas essas versões. [Expo58.1.0](https://github.com/expo/expo/blob/sdk-58/packages/expo/CHANGELOG.md) inclui ajustes de fetch/chunks e atualiza Core/autolinking/fingerprint; não é apenas troca do número da raiz. [Router58.0.33](https://github.com/expo/expo/blob/sdk-58/packages/expo-router/CHANGELOG.md) corrige relançamento da Activity e roteamento, relevante para a matriz física. [Crypto58.0.9](https://github.com/expo/expo/blob/sdk-58/packages/expo-crypto/CHANGELOG.md) corrige saída AES-GCM em alguns aparelhos; [JestExpo58.0.16](https://github.com/expo/expo/blob/sdk-58/packages/jest-expo/CHANGELOG.md) acrescenta mock de consentimento ExpoObserve. Nenhuma dessas notas demonstrou um bloqueio de compilação do build atual. Sem toolchain/aparelho e sem regressões online disponíveis, não se aplicou atualização especulativa; alinhamento permanece gate, sem downgrade/override/audit fix.

`npm.cmd audit --json` e `npm.cmd audit --omit=dev --json` repetidos: **22/20 moderados**, zero altos/críticos. Mesmas origens glob (`>=9 <=14.0.1`) e minimatch (`>=7 <11.0.1`), descritas no [plano de staging](staging-plan.md#auditoria-de-dependências-da-6a). Não são 22 falhas independentes nem uma prova de inclusão no Hermes. JSONs ignorados em `.artifacts/stage6a1-refresh/`; dependências e lock mantidos.

### Regressões e checkpoint de continuidade

| Comando/verificação nesta retomada | Resultado |
| --- | --- |
| `typecheck`, `backend:typecheck`, `lint` | Aprovados |
| `npm.cmd test -- --silent` | 208 testes / 32 suítes aprovados |
| `npm.cmd run backend:test` | 5 aprovados; primeira tentativa bloqueada por `uv_os_get_passwd` na sandbox, repetição autorizada passou |
| `npm.cmd run mobile:test` | 31 aprovados, incluindo4 novos |
| `node --check scripts/auth-local.mjs`, `git diff --check` | Aprovados |
| `npm.cmd run backend:build` | Aprovado; primeira tentativa esbuild sem acesso a diretório ancestral na sandbox, repetição autorizada passou |
| `npm.cmd run build:web` | Aprovado; build estável com API127.0.0.1:8090, sem reexportar `dist` durante Playwright |
| Export Hermes Android/iOS | Aprovado; dois bundles `.hbc`, 1641/1773 módulos, sem APK/IPA |
| Prebuild Android isolado `--no-install` | Aprovado; sem Gradle/APK |
| `npm.cmd run test:e2e` / Edge158 | **52 aprovados, 60 skipped, zero falhas**, 6,7min, exit0; os60 dependem das integrações Supabase não disponíveis |
| PostgreSQL/Auth/Realtime | Bloqueados pelo daemon desligado e isolamento sem nova prova; não reexecutados |
| Expo online / npm audit | Divergências e avisos descritos acima |
| S25, autenticação/multiplayer Android | Não executados; toolchain ausente e indisponibilidade física confirmada |

Comandos de empacotamento: API pública definida somente na sessão, `npx.cmd expo export --platform android --platform ios --output-dir .artifacts/stage6a1-refresh/native` e `npx.cmd expo prebuild --platform android --no-install` na cópia isolada. O primeiro lançamento do prebuild não chegou a criar processo porque a cópia ainda estava sendo preparada; repetido sequencialmente com sucesso. A primeira tentativa de export nativo não produziu artefatos concluídos; repetição autorizada concluiu com exit0. Não houve download de SDK/JDK, EAS, publicação de binário ou substituição de `.env.local`.

Playwright usou `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` para o Edge existente e somente o preview `127.0.0.1:8081`; nenhum backend foi aberto. Depois do último caso, o runner aguardou seu preview em vez de encerrá-lo. A parada PowerShell não foi confirmada; `taskkill` por PID exato, após conferir nome/comando e vínculo de pai com este runner, encerrou **somente esse preview** e liberou o resumo/exit0. Não houve parada de outros processos/projetos. Os60 skipped permanecem pendências de Auth/cloud/convites/Realtime nas quatro larguras, sem expectativas relaxadas ou testes removidos.

Busca em memória pelos valores privados locais conhecidos (pepper, componente privado da chave e DSNs locais quando presentes) em **316 arquivos** rastreados/exportados/Android gerados: zero ocorrências; valores omitidos. Isso não constitui auditoria completa nem inspeção de um APK inexistente. Datas de modificação de `.env.local`, signing_keys e pepper permanecem anteriores à retomada.

Arquivos alterados nesta retomada: `scripts/auth-local.mjs`, `scripts/local-network.mjs`, `scripts/local-network.test.mjs`, `README.md` e este documento. README agora aponta ao roteiro USB e ao bloqueio LAN. O plano de staging não mudou. A tentativa de commit seletivo `fix(dev): stop incomplete local stacks after final checks` foi recusada por **Author identity unknown**; nenhuma identidade foi configurada/inventada, conforme a instrução do usuário. Nenhum commit novo criado; os cinco arquivos ficam no stage seletivo, sem alterações fora dessa seleção. `main` continua em `07441c8`, igual ao remoto; árvore com esses cinco arquivos modificados, sem novos não rastreados. Conferência final: zero listeners nas cinco portas do projeto. Sem push/amend/reset/clean/deploy.

Para retomar: resolver o binding Desktop com revisão dos demais projetos; iniciar apenas pelo guard; obter SDK/JDK e S25 autorizado; usar os três reverses e o roteiro de build abaixo; executar toda a matriz PC A/S25 B, incluindo PKCE e Realtime. Reexecutar as integrações de banco/Auth/Realtime e os112 E2E no caminho protegido. **6B continua sem entrada** até a prova física, resolução de compatibilidade Expo e autorizações externas/políticas previstas no plano. Os registros de 29/11 abaixo são históricos, não novas aprovações.

## Checkpoint inicial — registro de 29/11/2026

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
