# Arquitectura

## Mantener la interfaz de Figma

Se eligió React + TypeScript + Capacitor porque el ZIP ya contenía una interfaz React reutilizable. No hay migración a React Native ni un backend. Se reutilizaron los SVG de Icon/Brand, las ilustraciones, las tarjetas, la jerarquía visual y el CSS del prototipo. Se retiraron los plugins de despliegue de Figma, los nombres de ejemplo, los chats iniciales y las respuestas por temporizador.

`App.tsx` coordina rutas y operaciones; las pantallas están en `screens`, los controles compartidos en `components`, y los servicios no dependen de React. Los tres personajes comparten componentes y reciben variables CSS desde `domain/characters.ts`. Raiden usa geometría y Electro; no hay motivos de gatos.

El navegador es una superficie de desarrollo. La decisión de plataforma se toma mediante Capacitor: Android usa el plugin nativo, y el navegador usa únicamente JSON local de desarrollo. Las credenciales y el proveedor real nunca recurren a `localStorage`.

## Persistencia

```text
Context.getFilesDir()/GenshinChat/
  profile.json
  settings.json
  index.json                     # resumen derivado, sin cargar todos los mensajes
  characters/
    varesa/chats/chat_<uuid>.json
    yae_miko/chats/chat_<uuid>.json
    raiden/chats/chat_<uuid>.json
Context.getNoBackupFilesDir()/gemini-key.enc
AndroidKeyStore: genshinchat.gemini.v1
```

Cada JSON tiene versión de esquema. Las conversaciones incluyen UUID, personaje, título, modo, fechas ISO y mensajes con UUID, rol, fecha, estado y texto. Los archivos de conversaciones no contienen credenciales. El índice contiene solo metadatos, conteo y una vista previa corta; también es privado.

El repositorio serializa escrituras y modificaciones para evitar perder actualizaciones concurrentes. El plugin nativo utiliza un ejecutor único para archivos y `AtomicFile`: escribe, sincroniza y reemplaza el archivo, con recuperación de la copia anterior si una escritura falla. Solo admite rutas concretas y UUID válidos; verifica rutas canónicas y limita archivos a 16 MiB. No hay permisos de almacenamiento público.

Al iniciar se leen perfil, ajustes, índice y nombres de archivos. Los mensajes se cargan al abrir una conversación, o al reconstruir una entrada ausente del índice. Un índice ausente o dañado se reconstruye a partir de los chats válidos; los archivos de chat inválidos se conservan y se aíslan con un aviso. Abrir un chat dañado no invalida los demás.

El índice es un dato derivado: chat e índice no forman una transacción entre archivos. Si el proceso termina entre ambas escrituras, el contenido autoritativo permanece en el chat. Un resumen previo puede quedar desactualizado hasta la siguiente apertura/escritura; un chat nuevo sin entrada se descubre por nombre de archivo. No se reescribe un chat inválido como si estuviera vacío.

## Envío y recuperación

`ChatService` recibe interfaces `Repository` y `AiProvider`; los tests suministran un proveedor ficticio solamente en el proceso de pruebas. El adaptador de producción llama a Gemini a través del plugin nativo.

1. Comprueba límites y exclusión de otra petición del mismo chat.
2. Añade un mensaje de usuario con estado pendiente y lo guarda antes de llamar al proveedor.
3. Genera instrucciones de personaje y modo, y selecciona contexto de esa conversación.
4. En caso de error, conserva el mismo UUID de usuario y un código seguro. Reintentar reutiliza ese mensaje.
5. En caso de éxito, marca el mensaje enviado, añade la respuesta y guarda el chat completo.

No hay reintentos automáticos ni respuestas simuladas como recuperación. Al reiniciar tras una interrupción, los pendientes pasan a fallidos y requieren un reintento explícito. Una solicitud interrumpida puede haber consumido cuota aunque no se haya recibido su respuesta.

Si la respuesta llegó pero su escritura final falla, sigue visible en memoria y se muestra un aviso persistente con «Volver a guardar». La navegación se bloquea para reducir la pérdida accidental; cerrar o terminar el proceso antes de guardar todavía puede perder esos cambios. Si falla la escritura inicial, no se llama al proveedor y se recupera el texto del compositor.

## Contexto e IA

El historial completo queda en disco. `buildContext` incluye turnos completos recientes, empezando por usuario, con hasta 24.000 caracteres y mensajes de entrada de hasta 6.000. Es un presupuesto aproximado de tokens, no un contador oficial. Si un turno antiguo supera el presupuesto, se descarta del contexto enviado, sin modificar el historial local. No hay memoria entre conversaciones ni personajes.

Las instrucciones de personalidad proceden de `src/personalities/varesa.ts`, `yae_miko.ts` y `raiden.ts`, con un esquema de solo lectura y un formateador sin estado. Identidad canónica, adaptación, estilo y pautas permanecen separados de los JSON de historial. No hay estado de afinidad ni personalidad aprendida.

En cada envío y reintento se reconstruye `systemInstruction`: pautas comunes, configuración del personaje, modo y nombre para conversaciones serializado como dato. El nombre de perfil no se envía. El puente nativo lo coloca en `systemInstruction.parts`, separado de los mensajes `contents`; no se inserta como mensaje del usuario. General conserva la voz y prioriza precisión, declarando que no dispone de búsqueda; Personaje favorece creatividad y conversación en Teyvat. La cercanía solo puede derivarse del contexto actual. Véase [docs/PERSONALIDADES.md](docs/PERSONALIDADES.md).

`AiProvider` permite añadir otro adaptador en el futuro sin cambiar el repositorio. La interfaz no expone selectores de proveedor ni modelo. El modelo interno, el endpoint y la política sin herramientas están en `GeminiClient`/`GeminiProtocol`. Consulta [docs/PROVIDER.md](docs/PROVIDER.md).

## Android y presentación

El Java nativo cifra la clave con una clave AES de 256 bits no exportable de Android Keystore, GCM e IV aleatorio por escritura. Guarda el cifrado mediante `AtomicFile` fuera de backups. Las llamadas a Gemini leen la clave nativamente y la envían en `x-goog-api-key` a un destino HTTPS fijo; no hay un método puente que devuelva la clave guardada.

MainActivity registra el plugin, aplica escala de fuente de Android y consume insets de sistema, recortes y teclado en el contenedor WebView. El botón Atrás cierra primero el diálogo o vuelve al historial/inicio. Los diálogos HTML nativos contienen el foco. En tablets anchas se muestra una lista de conversaciones al lado del chat. CSS soporta áreas seguras, fuente relativa, movimiento reducido y desplazamiento horizontal del código.

Todo el código, imágenes y tipografías que necesita la interfaz viaja en el APK. No hay solicitudes remotas para fuentes, avatares ni Markdown. Los enlaces explícitos pueden abrir el navegador del sistema. La app no solicita cámara, micrófono, contactos, ubicación ni almacenamiento público.
