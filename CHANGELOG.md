# Historial de cambios

Las versiones se identifican con el nombre registrado en sus informes, commits o etiquetas. Los resultados corresponden al alcance de cada revisión.

## Transición del repositorio a YAIChat

- **Agregado.** Presentación de YAIChat, hoja de ruta, registro de cambios y centro de APK con datos verificables de Alpha 01.
- **Modificado.** La documentación vigente de V2 se organiza por arquitectura, datos, seguridad, desarrollo, pruebas y distribución. Se incorporó el informe original de Fase 1.
- **Historial.** El estado original de Genshin Chat V1 se preservó en la rama histórica. Su documentación y sus informes de auditoría y remediación también se consultan en el archivo documental. [Rama histórica](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/legacy/genshin-chat-v1) · [Archivo V1](docs/legacy/genshin-chat-v1/DOCUMENTATION.md)
- **Distribución.** La APK de Alpha 01 sigue disponible desde su rama de entrega y conserva su firma y SHA-256. [Índice de APK](docs/releases/README.md)

## YAIChat V2 Alpha 01 · Android 2.0.0-alpha.01

Fundamentos en `720f717`. [Commit de compilación](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/commit/720f7176afd995fc9b77d47c50b0caa6d8107339) · [Informe de Fase 2](docs/development/YAICHAT_V2_FASE_2.md)

| Categoría | Cambios |
| --- | --- |
| Agregado | Adaptadores para Gemini, Grok y GPT, selección por catálogo, streaming y cancelación. Personajes personalizados, fotos locales, recuerdos manuales e importador V1 transaccional probado con datos ficticios. |
| Modificado | Identidad YAIChat y paquete Android experimental independiente. El contexto se limita por conversación y los recuerdos se recuperan por personaje. |
| Corregido | El importador revierte la operación ante conflictos y reconoce un inventario ya importado para evitar duplicados. |
| Seguridad | Base SQLite cifrada con SQLCipher, protección de llaves con Android Keystore y credenciales separadas por proveedor. |
| Retirado | En el recorrido Alpha, la persistencia de chats por archivos JSON de V1 deja de ser el almacenamiento principal. Se conserva el lector necesario para importar copias preparadas. |
| Limitaciones conocidas | Firma debug, sin auditoría independiente. Se instaló en un emulador; arranque e instrumentación pendientes. Las integraciones solo se probaron con simulaciones y la importación con datos ficticios. |

## Genshin Chat 0.0.1-seguridad.3

Referencia histórica en `207ed3d`. [Etiqueta](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/v0.0.1-seguridad.3-unsigned) · [Resultados originales](docs/legacy/genshin-chat-v1/SECURITY_REMEDIATION_RESULTS.md)

| Categoría | Cambios |
| --- | --- |
| Agregado | Avisos de seguridad y página de compatibilidad para WebView antiguo. |
| Modificado | Herramientas de desarrollo actualizadas según el informe de remediación. Se conservaron personalidades, protocolo de Gemini y almacenamiento JSON. |
| Corregido | Se resolvieron los ocho avisos npm observados en esa revisión mediante cambios en Vite y las resoluciones de Minimatch. |
| Seguridad | Exclusiones de respaldo y transferencia ampliadas, variante release sin depuración y restricciones adicionales del WebView. GC-05 quedó mitigado parcialmente. |
| Retirado | La variante de referencia dejó de incorporar firma automática y su CSP de producción perdió las excepciones WebSocket. |
| Limitaciones conocidas | APK de referencia sin firmar. Quedaron pendientes la instalación del binario firmado, cinco pruebas instrumentadas y la comprobación de transferencia entre dispositivos. |

## Genshin Chat 0.0.1-personalidades.2

Nombre y código Android 2 documentados en el informe histórico. [Personalidades](docs/legacy/genshin-chat-v1/PERSONALIDADES.md) · [Pruebas](docs/legacy/genshin-chat-v1/TESTING.md) · [Auditoría original](docs/legacy/genshin-chat-v1/SECURITY_AUDIT.md)

- **Agregado.** Perfiles de voz, modos y pruebas de las seis combinaciones de personaje y modo.
- **Modificado.** La instrucción de sistema se reconstruye en cada envío y reintento sin mezclar el estado de chats.
- **Limitaciones conocidas.** El transporte se probó con mocks. Los resultados de auditoría de esta revisión se conservan con su veredicto original.

## Genshin Chat 0.0.1

- **Agregado.** Primera app Android compilable a partir del prototipo, con tres personajes, modos de conversación, Gemini, historiales locales y gestión de perfil.
- **Seguridad.** HTTPS nativo, credenciales protegidas por Android Keystore y renderizado Markdown restringido. Los historiales se almacenaban como JSON privados.
- **Limitaciones conocidas.** Las llamadas reales a Gemini y las pruebas de dispositivo quedaban pendientes. [Informe de entrega inicial](docs/legacy/genshin-chat-v1/ENTREGA.md)

Las ramas de diagnóstico y sus paquetes de prueba se preservan como antecedentes V1. [Ramas y evidencia](docs/development/REPOSITORY_INVENTORY.md)
