# Notas de seguridad para la Fase 2

Este documento describe decisiones de desarrollo y verificaciones funcionales. **No constituye la auditoría independiente de seguridad solicitada para la segunda fase ni autoriza distribución.**

## Medidas implementadas

- API Key introducida por el propietario dentro del APK; no hay clave de desarrollo, credenciales versionadas ni requisito de enviarla al agente.
- Clave de cifrado AES-GCM en Android Keystore; IV aleatorio; cifrado en `noBackupFilesDir`; sin fallback a texto plano o almacenamiento web.
- La clave guardada no vuelve a JavaScript. El campo puede mostrar la clave recién escrita, se limpia después de la operación y no se recupera de Android para mostrarla. La clave transita brevemente por JavaScript y el puente durante su introducción, y por memoria Java durante la solicitud.
- Solicitudes nativas TLS a un único host. No se siguen redirecciones con el encabezado de credencial. La app usa la confianza del sistema Android; no se empaqueta la CA del entorno de compilación ni se desactiva validación.
- Sin logs de mensajes o credenciales. Las excepciones devuelven códigos permitidos, sin `Throwable`, trazas ni cuerpos de error del proveedor a JavaScript. `loggingBehavior` está desactivado y la depuración WebView no se habilita deliberadamente.
- Único permiso de sistema: Internet. AndroidX añade un permiso de firma interno para receptores no exportados; no añade cámara, micrófono, ubicación ni almacenamiento. Backups, transferencia de datos y tráfico HTTP en claro desactivados. `FLAG_SECURE` evita capturas y miniaturas del contenido en Android.
- JSON dentro del directorio privado; rutas permitidas y canónicas, límite de tamaño, serialización de operaciones y escrituras `AtomicFile`.
- Markdown sin HTML crudo, scripts, imágenes remotas, iframes ni protocolos de enlace ejecutables. Enlaces http(s) con `noopener noreferrer`. CSP restrictiva; estilos inline habilitados para variables de tema. Capacitor inyecta su bootstrap nativo de confianza antes de la meta CSP.
- Sin analítica, anuncios, cuentas, nube propia, sincronización, SDK de seguimiento ni permisos multimedia.
- El modelo y las herramientas no cambian silenciosamente. Google Search Grounding está desactivado. No se activa facturación ni se añade una tarjeta desde la app.

## Límites reales

Un APK personal no puede garantizar que una credencial sea imposible de extraer. Root, instrumentación, una WebView/sistema comprometido, un proceso con acceso al UID o un dispositivo desbloqueado bajo control de otra persona pueden exponer datos. Keystore puede estar respaldado por hardware en ciertos dispositivos, pero no se exige ni se afirma ese respaldo en todos los teléfonos. Las cadenas JavaScript/Java no se pueden borrar de memoria de forma garantizada.

Los historiales JSON están privados mediante el aislamiento de Android; **no llevan cifrado adicional de contenido**. Esto satisface el requisito de archivos privados, pero no protege frente al control del dispositivo. La compilación de depuración permite herramientas de desarrollo/`run-as` con acceso autorizado. No debe distribuirse como una compilación final endurecida.

La eliminación de archivos y alias no garantiza borrado forense físico en memoria flash. Borrar datos o desinstalar elimina la copia local normal; no existe respaldo propio ni recuperación remota.

Eliminar la clave impide nuevas solicitudes con ella, pero no revoca una solicitud que ya haya leído la clave y esté en curso. Para revocar el acceso remoto hay que revocar la clave en Google AI Studio.

Gemini recibe instrucciones de personaje, el nombre para conversar y los turnos seleccionados al enviar. El tratamiento, retención y posible uso de datos dependen de las condiciones de Google y del nivel de API del proyecto del propietario. No se ha verificado una cuota gratuita con una clave real. No enviar información sensible sin revisar esas condiciones.

El modelo puede equivocarse y su contenido es no confiable. No tiene herramientas de ejecución, acceso a archivos, navegación automática ni memoria compartida. La navegación externa solo ocurre por enlaces que el usuario activa. Las instrucciones de personaje no son una frontera de seguridad frente a prompt injection.

Hay límites finitos de archivo, respuesta y contexto. AtomicFile protege una escritura individual, no una transacción entre chat e índice. Un fallo de almacenamiento después de la respuesta necesita guardar de nuevo; cerrar el proceso puede perder cambios en memoria.

## Trabajo de revisión independiente pendiente

La siguiente fase debe revisar fuente, dependencias y APK; analizar puente nativo, límites de rutas/origen, Keystore y comportamiento bajo fallos, navegación WebView/CSP, datos enviados al proveedor, errores, backups, restauración, logs y binario de distribución. Debe incluir pruebas en el teléfono/tablet objetivo y una clave suministrada únicamente por el propietario dentro de la app.

Las pruebas existentes son material de apoyo. No marcan automáticamente esos riesgos como resueltos ni sustituyen un análisis independiente. No hay autorización para subir código, publicar APK, configurar CI remoto ni crear un repositorio o PR durante esta fase.
