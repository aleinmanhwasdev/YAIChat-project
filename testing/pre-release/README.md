# Genshin Chat Pruebas · 0.0.1-pruebas.4-debug

APK experimental **debug firmado automáticamente**, destinado a comprobar las correcciones de claves de Gemini y capturas. Este directorio pertenece a la rama `testing/pre-release` del repositorio privado; `main` conserva `0.0.1-seguridad.3` y el release unsigned anterior permanece intacto.

## Descargar e identificar

- [Descargar GenshinChat-test.apk](GenshinChat-test.apk?raw=true) — requiere una sesión de GitHub autorizada para este repositorio privado.
- [SHA256SUMS](SHA256SUMS).
- Nombre visible: **Genshin Chat Pruebas**.
- Versión: **0.0.1-pruebas.4-debug**, `versionCode=4`.
- Identificador: **dev.genshinchat.personal.testing**; namespace nativo conservado: `dev.genshinchat.personal`.
- Tamaño: **8.680.827 bytes**.
- SHA-256: `53fd3793e0187bea11bf44eb0bcde6050f298f2e0845ef77cf80254e80922470`.
- Firma: certificado **Android Debug**, verificado con `apksigner` y esquema APK v2. No se generó una firma definitiva ni se incluyen keystores privados.

Se guarda este único APK de pruebas mediante Git normal, por solicitud del propietario, sin Git LFS. No es un adjunto de GitHub Releases ni sustituye los artefactos de distribución.

## Correcciones

1. La validación local acepta puntos, credenciales opacas más largas y el alfabeto seguro de tokens, sin exigir prefijos como `AIza` o `AQ.`. Rechaza nulos/vacíos, espacios, caracteres de control/no ASCII, entradas claramente inválidas y longitudes fuera de **20–4096 caracteres**. Es una política local de seguridad y tamaño, no una garantía de que Google acepte una clave. No se recorta ni reescribe el valor.
2. El cifrado continúa con Android Keystore/AES-GCM, IV aleatorio y `noBackupFilesDir`. El límite de lectura del cifrado se ajustó al tamaño admitido; no cambió su formato ni existe fallback a texto plano.
3. Los mensajes distinguen formato local (sin solicitud a Google), credencial rechazada por Google, permisos, modelo, cuota y conexión. Los cuerpos sensibles del proveedor no se muestran ni registran.
4. Se retiró el `FLAG_SECURE` global de nuestra actividad. Las capturas y grabaciones quedan permitidas por la app; su funcionamiento visual real debe comprobarse en la tablet. El campo de clave sigue oculto por defecto y se limpia tras la operación. Si se muestra manualmente, una captura podrá revelar lo visible.
5. La variante debug tiene un applicationId y nombre propios para separar sus datos de la aplicación anterior. No cambian ilustraciones, temas, personalidades, modos ni aislamiento de conversaciones.

## Instalar en paralelo

1. Accede a GitHub con una cuenta autorizada y descarga el archivo completo, no una página HTML ni un puntero LFS.
2. Comprueba su SHA-256. En PowerShell: `Get-FileHash .\GenshinChat-test.apk -Algorithm SHA256`.
3. Transfiere el APK a tu tablet y ábrelo. Si Android lo solicita, autoriza la instalación desde esa fuente siguiendo las opciones normales del dispositivo.
4. Abre **Genshin Chat Pruebas**. Se espera un onboarding nuevo y sin chats precargados: usa un espacio privado independiente.
5. Conserva la app anterior. **No es necesario desinstalarla ni borrar sus datos.** No se migran automáticamente sus historiales ni su credencial.

Alternativa desde un equipo con ADB autorizado: `adb install GenshinChat-test.apk`. Se permite instalar según los requisitos del dispositivo (Android API 24 o posterior y WebView compatible); no se ha probado aún esta instalación en una tablet real. Si ya existe una instalación `.testing`, revisar su versión/firma antes de actualizarla y conservar sus datos.

El APK puede instalarse porque está firmado, pero Android puede mostrar advertencias sobre procedencia/debug. No desactivar protecciones adicionales ni forzar una desinstalación para resolver conflictos. Sistemas antiguos, políticas del dispositivo, WebView incompatible o firmas diferentes pueden requerir diagnóstico.

## Reproducir desde esta rama

Requisitos: Node 24, pnpm 11.25.0, JDK 21 y Android SDK 36/Build Tools compatibles. Desde la raíz:

```sh
pnpm install --frozen-lockfile
pnpm android:sync
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest --max-workers=2
```

En Windows usar `.\gradlew.bat`. La salida debug es `android/app/build/outputs/apk/debug/app-debug.apk`. La firma automática corresponde al keystore debug de cada equipo: una recompilación local puede tener otro certificado/hash y no actualizar una instalación `.testing` firmada en otro entorno. No se publica ni se necesita el keystore privado de esta compilación.

## Pruebas realizadas

- **53 pruebas unitarias TypeScript**, typecheck y ESLint aprobados.
- **15 pruebas de navegador** aprobadas: creación/borrado y aislamiento de chats, nombres, diseño, Markdown, credenciales ocultas y paso exacto de un fixture largo con puntos al puente, errores diferenciados y ausencia de filtración de cuerpos.
- **14 pruebas Java JVM** aprobadas: política de rutas, protocolo y formatos/límites de credenciales.
- **53 aserciones del harness Java** aprobadas con transporte, vault y AtomicFile simulados. No se consideran pruebas reales de cifrado Android.
- Build web, sincronización Capacitor, debug e instrumentación compilados; Android Lint: 0 errores y 1 aviso de recurso de compatibilidad Capacitor.
- APK inspeccionado: package/label/version, permisos esperados, 18 exclusiones de respaldo, política de red, CSP, configuración WebView y recursos visuales. Firma v2 verificada y hash calculado.

Solo se utilizaron claves ficticias. Ninguna prueba hizo una llamada autenticada a Gemini. No se cambiaron dependencias, modelo ni endpoint.

## Fuentes oficiales y limitación documental

Se consultaron los SDK oficiales de Google [JavaScript](https://github.com/googleapis/js-genai/blob/main/README.md) y [Python](https://github.com/googleapis/python-genai/blob/main/README.md), y el [cliente Python](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py), el 12 de noviembre de 2026. Confirman el ejemplo `gemini-3.8-flash`, API estable `v1`, destino `generativelanguage.googleapis.com` y cabecera `x-goog-api-key` para credenciales opacas. Se conservaron modelo/endpoint; no hay fallback ni activación de facturación.

La [página oficial de claves](https://ai.google.dev/gemini-api/docs/api-key) redirige a [AI Studio](https://aistudio.google.com/docs/api-key), bloqueado por la política de red de la sesión. **No se pudo confirmar allí una especificación completa de los nuevos formatos/prefijos.** El fixture `AQ.` representa el formato reportado por el propietario; pasar la validación local no demuestra autenticación ni acceso al modelo. Los límites de longitud/alfabeto arriba descritos son de la app y no se presentan como límites oficiales de Google.

## Pendientes y riesgos

No había dispositivo en ADB. **Siete tests instrumentados están compilados, cero ejecutados**: cinco previos y dos nuevos para credenciales largas con cifrado real y actividad/capturas/retorno desde segundo plano. Pendientes en tablet: guardado/lectura/reemplazo/borrado en Keystore, convivencia real, arranque, capturas/grabación, segundo plano, logs, TLS, respaldo/transferencia y respuesta real del proveedor.

Este APK tiene **depuración nativa habilitada por ser debug** y no equivale a una release aprobada. Conserva JSON privado, TLS, reglas de respaldo y restricciones del WebView; la mitigación de métodos internos de Capacitor sigue siendo parcial. Eliminar una clave local no la revoca en Google ni cancela peticiones ya iniciadas. Capturas/grabaciones pueden revelar nombres, chats o una clave mostrada por el usuario.

Antes de recomendar una API Key personal quedan pendientes las verificaciones reales de Android y del proveedor. No compartas claves en el repositorio, logs o mensajes. No se ofrece garantía de cuota gratuita ni disponibilidad del modelo. Véase el [informe de esta revisión](../../docs/TESTING_PRE_RELEASE_RESULTS.md).
