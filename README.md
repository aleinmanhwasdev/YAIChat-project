# YAIChat

**Your AI Chat** · **Your AI. Your space.**

YAIChat es una aplicación personal de chat para Android. Puedes crear personajes, organizar conversaciones independientes y elegir el proveedor de IA que responde. Los historiales y las fotos se guardan en el dispositivo.

**Estado actual · YAIChat V2 Alpha 01.** Es una versión experimental en validación. La instalación en el emulador fue exitosa. El arranque de la interfaz y las pruebas instrumentadas siguen sin verificarse. La auditoría independiente está pendiente. [Resultados de validación](docs/testing/README.md)

## Descargar Alpha 01

**APK de desarrollo** · Android 7.0 (API 24) o posterior · WebView 111 o posterior. La descarga requiere acceso a este repositorio privado. El archivo original está en la rama de entrega. [Descargar YAIChat-V2-Alpha-01.apk](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/raw/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [Ver APK en GitHub](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/676665bc861b275fd73ffee20b3e1dc3f6a57f33/artifacts/YAIChat-V2-Alpha-01.apk) · [Ficha, tamaño y SHA-256](docs/releases/README.md#yaichat-v2--alpha-01)

Verifica el SHA-256 antes de instalar. En un dispositivo de prueba, abre el APK o ejecuta el comando siguiente. Después, abre **YAIChat** desde el lanzador. El paquete experimental `dev.genshinchat.personal.yai.alpha` puede convivir con Genshin Chat V1.

~~~sh
adb install YAIChat-V2-Alpha-01.apk
~~~

## De Genshin Chat a YAIChat

Genshin Chat comenzó como un proyecto de fans para conversar con Varesa, Yae Miko y Raiden Shogun mediante Gemini. YAIChat conserva los personajes originales y sus modos de conversación. La evolución amplía la elección de proveedores y permite personalizar personajes, asignarles recuerdos y gestionar historiales y fotos en el dispositivo. La protección nativa de las credenciales y el almacenamiento cifrado dan al usuario más control sobre sus datos. [Genshin Chat V1](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/legacy/genshin-chat-v1) · [Archivo técnico de V1](docs/legacy/genshin-chat-v1/DOCUMENTATION.md)

## Proveedores de IA

| Proveedor | Familia de modelos |
| --- | --- |
| Google | Gemini |
| xAI | Grok |
| OpenAI | GPT |

En **Ajustes** puedes elegir un proveedor, gestionar tu API Key personal para ese proveedor y consultar su catálogo dinámico. Los modelos se filtran por compatibilidad y dependen de la disponibilidad que ofrece cada proveedor para esa clave. Los adaptadores están implementados y se probaron con datos simulados. La generación autenticada con claves reales, las cuotas y la disponibilidad regional quedan pendientes de validación. [Arquitectura multiproveedor](docs/architecture/YAICHAT_V2_ARQUITECTURA.md)

## Qué incluye Alpha 01

- **Chat.** Arquitectura modular con selector de proveedor y modelo, respuestas en streaming, cancelación, historiales independientes y modos General y Personaje.
- **Personajes.** Creación y edición con personalidad, definición, fotos locales y recuerdos manuales asociados a cada personaje.
- **Persistencia.** SQLite mediante SQLCipher para perfil, ajustes, personajes, conversaciones y recuerdos. Android Keystore protege la llave de la base y las credenciales independientes por proveedor.
- **Migración.** El importador nativo procesa copias preparadas de JSON de V1 en una transacción. Se validó con datos ficticios. El flujo de usuario y la migración de datos personales siguen pendientes. [Esquema y migración](docs/database/README.md)

### Seguridad y privacidad

Las conversaciones, recuerdos y fotos se conservan localmente. Al generar una respuesta, la app envía los mensajes y el contexto seleccionado al proveedor elegido mediante HTTPS. Las fotos permanecen en el dispositivo. YAIChat funciona sin servidores propios y la generación remota requiere Internet. Las API Keys guardadas están protegidas por el almacén nativo y se manejan transitoriamente durante su entrada en la interfaz. La versión Alpha usa firma de depuración y está destinada a pruebas con datos sintéticos. [Controles y alcance](docs/security/README.md) · [Pruebas pendientes](docs/testing/README.md)

## Progreso del desarrollo

| Hito | Estado |
| --- | --- |
| Fase 1 · Investigación y diagnóstico | Completada |
| Fase 2 · Arquitectura y fundamentos | Implementada |
| Alpha 01 · Pruebas en dispositivos Android | En progreso |
| Alpha 02 · Interfaz y evolución del creador de personajes | Planificada |
| Alpha 03 · Memoria asistida y optimización de contexto | Planificada |
| Beta · Integración y estabilización | Pendiente |
| Release Candidate · Auditoría independiente | Pendiente |
| YAIChat V2.0 · Primera versión estable | Pendiente |

[Hoja de ruta](ROADMAP.md) · [Historial de cambios](CHANGELOG.md) · [Índice técnico](docs/README.md)

## Desarrollo y licencias

La interfaz usa React, TypeScript, Vite y Tailwind CSS. Capacitor aloja la web en Android y la capa nativa en Java implementa red y almacenamiento con AndroidX SQLite y SQLCipher. [Requisitos y comandos de desarrollo](docs/development/YAICHAT_V2_FASE_2.md#instalación-experimental)

YAIChat y Genshin Chat son proyectos de fans sin afiliación con HoYoverse. Los personajes y las ilustraciones de Genshin Impact pertenecen a sus titulares. El repositorio conserva los avisos de terceros y las licencias de DM Sans, Lora y SQLCipher. La licencia general del código queda por confirmar. [Atribuciones](THIRD_PARTY_NOTICES.md) · [Textos de licencia](licenses/)
