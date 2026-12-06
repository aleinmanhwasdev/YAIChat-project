# Centro de distribución de APK

Las descargas de este repositorio privado requieren una cuenta con acceso. Cada ficha distingue el commit de compilación del commit que aloja el binario.

## YAIChat V2 — Alpha 01

**Experimental, con validación en Android en progreso.** La APK usa firma de depuración y todavía no es una versión estable ni auditada.

| Campo | Valor |
| --- | --- |
| Archivo | YAIChat-V2-Alpha-01.apk |
| Versión Android | 2.0.0-alpha.01 · versionCode 1 |
| Paquete | dev.genshinchat.personal.yai.alpha |
| Requisitos | Android 7.0 (API 24) y WebView 111 o posterior |
| Compilación | [720f717](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/commit/720f7176afd995fc9b77d47c50b0caa6d8107339) |
| Entrega | [delivery/yaichat-alpha-01](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/delivery/yaichat-alpha-01) · [676665b](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/commit/676665bc861b275fd73ffee20b3e1dc3f6a57f33) |
| Tamaño | 16.710.419 bytes |
| SHA-256 | `327b9c2d8baa1e847e6fa68ecda882ded252dc42d82a1733a4ec646946040320` |
| Firma | Android APK Signature Scheme v2, clave debug de la compilación original |
| GitHub Releases | Borrador de pre-release `470918289` sin adjunto, con tag previsto `yaichat-v2.0.0-alpha.1` para `720f717`. [Borrador](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/releases/tag/untagged-9ca5f03f71d1a5131dbd) |

[Descargar APK](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/raw/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [Ver archivo en GitHub](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [SHA256SUMS.txt](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/SHA256SUMS.txt)

Comprueba los archivos en el mismo directorio con `sha256sum -c SHA256SUMS.txt`. El blob Git completo y la descarga autenticada se verificaron con ese hash. Instala la APK en un dispositivo de prueba o ejecuta `adb install YAIChat-V2-Alpha-01.apk`.

La Alpha incorpora Gemini, Grok y GPT, personajes y recuerdos manuales, almacenamiento local cifrado e importador V1 probado con datos ficticios. La instalación en el emulador fue exitosa. El arranque de la interfaz y las ocho pruebas instrumentadas siguen sin verificarse. Las conexiones con cuentas reales, la migración personal y la auditoría quedan pendientes. [Notas y funcionalidad](../development/YAICHAT_V2_FASE_2.md) · [Resultados](../testing/README.md)

Para completar manualmente la publicación, un mantenedor con acceso de escritura puede editar el borrador existente en GitHub, adjuntar esta APK, comprobar nombre, tamaño y SHA-256 y publicar como pre-release. Antes de publicar, debe comprobar que el tag previsto apunta al commit de compilación. La carga con la integración de Cloud quedó bloqueada por `HTTP 401: Bad credentials` en `uploads.github.com`.

## Genshin Chat 0.0.1-seguridad.3

| Campo | Valor |
| --- | --- |
| Estado | Pre-release histórica de referencia, con APK release sin firmar y sin adjuntos en GitHub al inventariar |
| Commit | [207ed3d](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/commit/207ed3dcad2e7655f97a9a80a777e3109798d8bd) |
| Paquete | dev.genshinchat.personal · versionCode 3 |
| Archivo documentado | `genshin-chat-0.0.1-seguridad.3-release-unsigned.apk` · 7.716.150 bytes |
| SHA-256 documentado | `c61ab1e1dd83298b1325932bddbf2a5cae62486913f851ec8ea7b353dbba3f21` |

[Notas de pre-release](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/releases/tag/v0.0.1-seguridad.3-unsigned) · [Resultados históricos y pendientes](../legacy/genshin-chat-v1/SECURITY_REMEDIATION_RESULTS.md) · [Ramas de diagnóstico V1](../development/REPOSITORY_INVENTORY.md#ramas-y-referencias)
