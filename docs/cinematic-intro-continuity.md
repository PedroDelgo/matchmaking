# Cinematic Video Intro — continuidade

Data: 14/12/2026. Branch `feat/cinematic-video-intro`, criada de `main` limpa em `5118c1c`. Entrega independente da Fase 5.2. Sem push, merge, deploy, banco, migrations ou builds Android.

## Incremento 0 — auditoria e referência

Relidos Fases 4/5.1, layout, BrandExperience/BrandIntro, sessão, PresentationContext, preferências e testes. Providers, Stack e tela real permanecem montados sob a camada visual. Política `matchmaking-brand-intro-v1` e fallback de sessão em memória serão preservados.

O caminho oficial ainda não existia. Os dois MP4 otimizados fornecidos em Downloads, `matchmaking-mobile-v2(1).mp4` e `matchmaking-mobile-v2(2).mp4`, são idênticos. Copiada a segunda cópia para **`assets/video/matchmaking-mobile-v2.mp4`**, sem transcodificação. Não foram usados o master, o WebM alternativo ou gravações antigas.

| Verificação | Resultado |
| --- | --- |
| Bytes / SHA-256 | 707.790 / `d8a2b3c590a98e609720af140689100d89d4ba65281182bf080f6be06271614f` |
| Duração / resolução / proporção | 4,000 s / 1080 × 1920 / 9:16 |
| Frame rate / codec | 60 FPS; AVC `avc1.64002a` |
| Áudio | Ausente, confirmado por Video Understanding |
| Primeiro quadro | RGB 0 em todos os pixels extraídos pelo Chromium |
| Último quadro | Logo sobre branco; cantos brancos, pequena variação de compressão |
| Decodificação Chromium | Reprodução até `ended`, 240 frames reportados |

FFmpeg/FFprobe não foram encontrados no PATH. Metadados e imagens foram inspecionados com Video Understanding; extração/cor e reprodução também foram verificadas por canvas no Chromium. Evidências ignoradas: `.artifacts/cinematic-intro/source/{inspection.json,first-frame.png,last-frame.png}`. Os FPS do arquivo não garantem 60 FPS no dispositivo.

Direção pela habilidade Refero Design, com **o vídeo fornecido e seu quadro final como referência travada**. A superfície final clara favorece crossfade de 500 ms para a interface existente. Não recriar palavras/geometria, animar outra logo sobre a do vídeo ou acrescentar uma segunda intro. Enquadramento preserva o vídeo inteiro e integra as áreas excedentes à cor da composição, com prioridade ao mobile. Nenhuma direção visual nova do catálogo foi necessária.

| Decisão | Fonte / motivo |
| --- | --- |
| Usar o MP4 otimizado, inalterado | Pedido + identidade/hash verificados |
| Fundo inicial preto, superfície terminal branca | Quadros reais extraídos do próprio asset |
| Manter último quadro e crossfade de 500 ms | Quadro final claro + guia de motion; sem duplicar logo como shared element |
| Preservar sessão/providers/rota e PresentationContext | Arquitetura e garantias anteriores |
| Encerrar por `ended`, com limites de falha | Evento real de mídia; timer não substitui reprodução |
| Web com HTML video; nativo com marca estática | Escopo web e ausência de dependência nativa de vídeo |

Próximo incremento: substituir somente a apresentação, implementar lifecycle/fallbacks e atualizar os testes de sessão/coordenação sem modificar domínio, permissões ou outras animações.
