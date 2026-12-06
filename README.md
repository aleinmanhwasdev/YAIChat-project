# YAIChat

**Your AI Chat** · **Your AI. Your space.**

YAIChat es una aplicación personal de chat para Android. Permite conversar con personajes, gestionar historiales en el dispositivo y elegir un proveedor de IA para generar respuestas. Evoluciona de Genshin Chat V1, un proyecto de fans centrado en tres personajes y Gemini.

**Estado actual · YAIChat V2 Alpha 01.** Los fundamentos están implementados y la validación en Android está en progreso. La APK es experimental, lleva firma de depuración y todavía no es una versión estable ni auditada. La instalación en el emulador fue exitosa. El arranque de la interfaz y las pruebas instrumentadas siguen sin verificarse.

[Descargar la APK Alpha 01](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/raw/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [Ficha de la versión y SHA-256](docs/releases/README.md#yaichat-v2--alpha-01) · [Documentación técnica](docs/README.md)

## Qué incluye Alpha 01

- **Proveedores de IA.** Adaptadores nativos para Google Gemini, xAI Grok y OpenAI GPT. Cada proveedor tiene credenciales y catálogo de modelos propios. La generación admite streaming y cancelación.
- **Personajes.** Creación y edición de personajes, con definición, personalidad, foto local y recuerdos manuales. Se conservan Varesa, Yae Miko y Raiden Shogun, con los modos General y Personaje y conversaciones independientes.
- **Datos locales.** SQLite con SQLCipher guarda el perfil, los personajes, los chats y los recuerdos. Un importador nativo transaccional conserva en pruebas los registros de una copia preparada de V1. Su validación se hizo con datos ficticios.
- **Privacidad.** Las credenciales guardadas permanecen en el almacén nativo protegido con Android Keystore. La generación envía al proveedor elegido el texto y el contexto necesarios, incluidos los recuerdos seleccionados. Las fotos quedan en el dispositivo. [Arquitectura](docs/architecture/YAICHAT_V2_ARQUITECTURA.md) · [Seguridad y privacidad](docs/security/README.md)

## Instalar la Alpha

1. Usa un dispositivo Android de prueba con Android 7.0 o superior (API 24) y WebView 111 o posterior.
2. Descarga la APK desde una cuenta con acceso al repositorio privado y comprueba el SHA-256 indicado en la ficha de la versión. [Vista del archivo en GitHub](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [Ficha de la versión](docs/releases/README.md#yaichat-v2--alpha-01)
3. Abre el APK en el dispositivo o ejecuta `adb install YAIChat-V2-Alpha-01.apk`. Abre **YAIChat** desde el lanzador. El paquete `dev.genshinchat.personal.yai.alpha` puede convivir con Genshin Chat V1.

Usa datos de prueba. La Alpha carece de un flujo para importar datos personales de V1 y las integraciones con proveedores fueron comprobadas con datos simulados. La instrumentación en Android, el comportamiento en dispositivos objetivo y la revisión independiente siguen pendientes. [Resultados y limitaciones](docs/testing/README.md)

## Desarrollo y próximos hitos

La interfaz usa React, TypeScript, Vite y Tailwind CSS. Capacitor aloja la web en Android y la capa nativa en Java implementa red y almacenamiento. SQLCipher se integra con AndroidX SQLite. El informe de Fase 2 recoge las herramientas, los comandos de desarrollo y compilación y las comprobaciones realizadas. [Informe de Fase 2](docs/development/YAICHAT_V2_FASE_2.md)

La evolución de la interfaz y del creador de personajes se planifica para Alpha 02. La memoria asistida y la optimización del contexto se planifican para Alpha 03. [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Archivo de Genshin Chat V1](docs/legacy/genshin-chat-v1/README.md)

## Licencias y avisos

Genshin Chat y YAIChat son proyectos no oficiales, sin afiliación con HoYoverse. Los personajes y las ilustraciones de Genshin Impact pertenecen a sus titulares. El repositorio conserva los avisos de terceros y las licencias de DM Sans, Lora y SQLCipher. La licencia general del código queda por confirmar. La distribución fuera del repositorio privado requiere revisar los derechos sobre los recursos. [Atribuciones](THIRD_PARTY_NOTICES.md) · [Textos de licencia](licenses/)
