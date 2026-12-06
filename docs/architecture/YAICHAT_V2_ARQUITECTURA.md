# Arquitectura de YAIChat V2 Alpha 01

React conserva el recorrido de perfil, personajes, historial y chat. En Android, Capacitor registra el plugin `YAIChat`. El puente expone operaciones de dominio. La versión de navegador usa almacenamiento local de desarrollo y mantiene deshabilitadas las credenciales y conexiones de IA.

## Generación y catálogo

1. El servicio de chat persiste el mensaje pendiente, reúne los recuerdos del personaje activo y construye instrucciones, turnos recientes completos y mensaje actual. La configuración, la fotografía y los identificadores de otros chats permanecen en el dispositivo.
2. El plugin valida límites y roles y resuelve el proveedor/modelo a partir de la preferencia del personaje o la selección global. Comprueba el modelo contra el catálogo del proveedor. Si venció, solicita metadatos antes del envío. Un modelo retirado requiere una nueva selección explícita.
3. El adaptador arma una petición oficial. El transporte nativo extrae la clave para esa operación, la pone en la cabecera y mantiene TLS con confianza del sistema y redirecciones desactivadas. `store=false` se establece en Responses para evitar guardar la respuesta para recuperación por API. La política de retención del servicio y de la cuenta sigue aplicándose.
4. Android entrega deltas de texto a React por el ID de solicitud. Un fin válido permite persistir el texto definitivo junto al proveedor y modelo solicitados. Un corte incompleto, bloqueo, rechazo o cancelación deja el mensaje del usuario recuperable. Detener la conexión no revierte el procesamiento o consumo ya iniciados. Los reintentos son explícitos.

| Adaptador | Autenticación y catálogo | Generación |
| --- | --- | --- |
| Gemini | `x-goog-api-key` hacia `generativelanguage.googleapis.com`. Lee páginas de `GET /v1beta/models`, filtra `generateContent` y familias de texto conocidas, y aprovecha `inputTokenLimit`. | `POST /v1beta/models/{id}:streamGenerateContent?alt=sse`, `systemInstruction` y `contents` con roles `user` y `model`. Solo partes de texto visibles. Se eligió v1beta porque su contrato publicado declara `systemInstruction`. |
| Grok | `Authorization: Bearer` hacia `api.x.ai`. `GET /v1/language-models`, modalidades de texto y familias Grok compatibles con el contrato elegido. | `POST /v1/responses`, `instructions` e `input` con roles `user` y `assistant`. |
| OpenAI | `Authorization: Bearer` hacia `api.openai.com`. `GET /v1/models`, filtrado conservador de familias GPT de texto documentadas, porque la lista no proporciona modalidades. | `POST /v1/responses`, con adaptación de turnos y eventos de texto. |

Los filtros comprueban compatibilidad documentada y presencia en el catálogo. Una respuesta de catálogo no prueba cuota, facturación ni generación. Las familias desconocidas quedan fuera de esta Alpha hasta revisar su contrato. El caché dura 24 horas y está ligado al proveedor y a su clave local. Se invalida al cambiar o eliminar la clave y cuando la generación señala que el modelo o autorización ya no valen. Un catálogo antiguo puede verse con la fecha o aviso de caducidad. El selector de personaje usa los catálogos guardados en Ajustes. No se mezclan catálogos ni se elige automáticamente otro proveedor o modelo.

El volumen de contexto se acota de forma conservadora por longitud y bytes UTF-8, con una reserva para la salida y el límite de entrada cuando el catálogo lo publica. Los recuerdos se consultan por personaje antes de ordenar por coincidencia léxica. Se conserva el mensaje actual y se descartan turnos completos antiguos si exceden el presupuesto. El texto de identidad, definición y memoria se trata como datos del prompt y no concede acceso al puente. La arquitectura no invoca herramientas ni calcula recuerdos con llamadas adicionales.

## Persistencia y relaciones

[DDL que se empaqueta en Android](../../android/app/src/main/assets/yaichat/schema-1.sql)

| Relación | Regla |
| --- | --- |
| `characters` → `conversations` | Un personaje agrupa varios chats. Se restringe borrar el personaje mientras algún chat lo referencia. Los tres IDs originales se inicializan con el esquema y sus personalidades siguen empaquetadas localmente. |
| `conversations` → `messages` | Borrado de mensajes en cascada al borrar su chat con confirmación. PK `(chat,id)` y ordinal único por conversación. El reemplazo de la instantánea del chat y sus mensajes es atómico. |
| `characters` → `memories` | Consulta, edición y borrado con el propietario como condición. Borrado en cascada al eliminar el personaje. |
| `providers` → `provider_models`, `preferences`, `characters`, `messages` | El proveedor referencia un espacio de modelos. La elección de cada proveedor y la elección global se actualizan en una transacción. Las preferencias pueden sobrevivir al borrado de metadatos. |
| `profile`, `settings`, `legacy_import` | Filas únicas para perfil, opciones de presentación y marcador de importación. Las API Keys no se guardan en SQLite. |

SQLCipher **4.21.0**, AndroidX SQLite **2.7.0** y SQLiteOpenHelper gestionan el esquema 1. La base se abre con una contraseña aleatoria de 32 bytes envuelta por AES-256-GCM con Android Keystore. La envoltura versionada está en `noBackupFilesDir`. Cada proveedor dispone de otro alias y sobre autenticado por su propósito. Los fallos de la llave de base o de versión se anuncian como errores de almacenamiento. El código evita la recuperación destructiva y las aperturas en texto plano. La base habilita claves foráneas, borrado seguro de SQLite y temporales en memoria. Android excluye sus dominios de copia y transferencia según las reglas del manifest.

Una foto se elige con el selector de documentos de Android (`ACTION_OPEN_DOCUMENT`). Se verifica el esquema de la URI, el tamaño y el formato decodificado (JPEG, PNG o WebP en esta Alpha). Android reduce la imagen y la vuelve a codificar como JPEG sin copiar metadatos y guarda la miniatura como BLOB cifrado. El proveedor y los catálogos nunca reciben esa foto. La eliminación reduce las copias accesibles para la app. Android no ofrece una garantía general de borrado físico forense de flash o de copias que el usuario haya exportado por su cuenta.

## Importador V1

`LegacyImport` procesa una copia privada de preparación de los JSON V1. Reconoce `profile.json`, `settings.json` y las carpetas `varesa`, `yae_miko` y `raiden`. Conserva IDs, orden, modo, texto y fechas, y convierte un mensaje pendiente en fallido recuperable. Si hay archivos de recuperación `.new` o `.bak` de un documento, la copia debe prepararse antes de importar. El índice V1 no dirige la migración.

La transacción escribe los registros y el marcador de huella SHA-256, verifica los datos restaurados, claves foráneas e integridad y revierte todo si falla. Repetir el mismo inventario devuelve el resultado registrado. Si cambia el inventario, se pide resolución en lugar de volver a aplicarlo. El importador no escribe en los archivos fuente ni expone un endpoint a JavaScript. Solo se prueba con datos ficticios. La Alpha arranca en un sandbox distinto y no lee el de V1.

## Referencias

- [Google Gemini API v1beta](https://github.com/googleapis/googleapis/tree/master/google/ai/generativelanguage/v1beta)
- [OpenAPI de xAI, SDK 0.2.13](https://github.com/xai-org/xai-sdk-ts/blob/v0.2.13/spec/openapi.json)
- [OpenAI, recursos Models y Responses del SDK 3.65.0](https://github.com/openai/openai-python/blob/v3.65.0/api.md)
- [SQLCipher para Android 4.21.0](https://github.com/sqlcipher/sqlcipher-android/tree/v4.21.0)
- [Storage Access Framework](https://developer.android.com/guide/topics/providers/document-provider)
