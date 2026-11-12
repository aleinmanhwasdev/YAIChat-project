# Correcciones funcionales y APK de pruebas — revisión 4

Fecha: 12 de noviembre de 2026. Base: `main`, commit `207ed3dcad2e7655f97a9a80a777e3109798d8bd`. Rama de trabajo y publicación: `testing/pre-release`.

## Resultado y artefacto

Se preparó **0.0.1-pruebas.4-debug**, `versionCode=4`, con identificador **dev.genshinchat.personal.testing** y nombre visible **Genshin Chat Pruebas**. El namespace, los identificadores de plugins Capacitor y el appId base de su configuración no cambian. La variante debug añade el sufijo con Gradle y un overlay de recursos para su nombre.

- Archivo: [testing/pre-release/GenshinChat-test.apk](../testing/pre-release/GenshinChat-test.apk).
- Tamaño: **8.680.827 bytes**.
- SHA-256: `53fd3793e0187bea11bf44eb0bcde6050f298f2e0845ef77cf80254e80922470`.
- Firma automática Android Debug, APK Signature Scheme v2 verificado.
- Es un APK firmado apto para intentar instalación de pruebas según compatibilidad del dispositivo; **no es una distribución release aprobada**.

La información de descarga, instalación paralela y reproducción está en [el README de pruebas](../testing/pre-release/README.md). La publicación de este artefacto se realiza únicamente mediante Git normal en esta rama, con una excepción precisa de `.gitignore`; el APK anterior unsigned no se reemplaza ni se firma.

## Archivos y correcciones

| Área | Archivos | Cambio |
| --- | --- | --- |
| Formato y almacenamiento | `CredentialFormat.java`, `CredentialVault.java` | Política de token opaco con puntos, sin prefijos obligatorios; límites 20–4096, rechazo de controles/espacios/no ASCII; lectura de cifrado hasta 4126 bytes |
| Errores de Gemini | `GeminiProtocol.java`, `GeminiClient.java` | HTTP 401 → credencial rechazada; 403 → permisos; razones estructuradas de clave inválida/caducada conservan su clasificación; lectura limitada de cuerpos 400/401/403 sin exponerlos |
| Mensajes y entrada | `src/domain/models.ts`, `src/services/errors.ts`, `src/screens/Settings.tsx` | `KEY_FORMAT` local y `PERMISSION_DENIED` separados; no trim de la credencial; entrada oculta; rechazo seguro de códigos desconocidos |
| Capturas | `MainActivity.java` | Eliminación de la aplicación global de `FLAG_SECURE`; resto de configuración WebView/insets sin cambios |
| Variante instalable | `android/app/build.gradle`, `android/app/src/debug/res/values/strings.xml` | Versión 4, sufijo `.testing` y etiqueta de pruebas; release sigue sin firma y sin depuración |
| Organización | `.gitignore`, `.gitattributes`, README raíz, carpeta `testing/pre-release` | Único APK autorizado en Git y enlace a instrucciones; `main` conserva su entrega |
| Pruebas | Java de formatos/protocolo, harness, errores TypeScript, navegador e instrumentación | Casos nuevos descritos abajo; no se eliminan pruebas previas |

La política local admite letras/dígitos, `.`, `_`, `~`, `+`, `/`, `-` y hasta dos `=` finales. No depende del prefijo `AQ.`/`AIza`, exige algún carácter alfanumérico y nunca recorta ni transforma la clave. Se distingue admitir un token local de autenticarlo con Google. El campo admite hasta 8192 caracteres para que una entrada superior al límite nativo se rechace, en lugar de truncarla a una longitud aceptable.

AES-256-GCM, Android Keystore, alias por UID, IV aleatorio, `noBackupFilesDir`, AtomicFile y formato del cifrado siguen intactos. El nuevo tamaño permite leer lo que ahora puede guardarse. La instalación de pruebas tiene su propio UID/sandbox, por lo que sus alias, archivos y preferencias quedan separados por Android; **la convivencia real no se ejecutó en dispositivo**.

El formato local falla con `KEY_FORMAT` antes de usar Keystore o contactar a Google. Los errores del servidor solo producen códigos cerrados; HTTP 404/410 siguen indicando modelo no disponible, 429 cuota/límite, 408/504 timeout y errores de conexión conservan `OFFLINE`. No se muestran cuerpos, tokens, claves ni trazas sensibles. Algunas respuestas genéricas no permiten una clasificación más específica y conservan `SERVICE`.

## Documentación oficial consultada

Se descargaron, sin claves ni solicitudes de generación, los README de Google [googleapis/js-genai](https://github.com/googleapis/js-genai/blob/main/README.md), [googleapis/python-genai](https://github.com/googleapis/python-genai/blob/main/README.md) y su [cliente Python](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py). Esas fuentes muestran el modelo `gemini-3.8-flash`, API estable `v1`, base `generativelanguage.googleapis.com` y uso de `x-goog-api-key` para una cadena opaca. **No se cambian modelo, versión REST ni autenticación de cabecera**, y no se activan búsquedas, fallback ni facturación.

La URL oficial `ai.google.dev/gemini-api/docs/api-key` redirige a `aistudio.google.com/docs/api-key`, cuyo acceso está bloqueado (CONNECT HTTP 403). Otras páginas de referencia de Google tampoco pudieron recuperarse. No se eludió el bloqueo. Por ello no se afirma haber comprobado una especificación oficial completa de longitudes/prefijos ni haber autenticado una clave `AQ.` real. Los fixtures se basan en el formato reportado por el propietario, y la política de aceptación local se mantiene deliberadamente independiente del prefijo. Las copias públicas consultadas y el resultado de red quedan en las evidencias locales.

## Pruebas ejecutadas

| Comando o comprobación | Resultado | Límite |
| --- | --- | --- |
| `pnpm typecheck` y `pnpm lint` | Aprobados | TypeScript/ESLint |
| `pnpm test` | **53 pruebas aprobadas**, 7 archivos | Incluye errores nuevos, personalidades, contexto, aislamiento, JSON y Markdown |
| `pnpm exec playwright test --reporter=list --output=artifacts/testing-pre-release-r4/playwright-results` | **15 aprobadas** | Navegador; credenciales/puente simulados, no cifrado Android |
| `python tests/security/run_native_harness.py` | **53 aserciones aprobadas** | Cliente/protocolo/formato reales; transporte, vault y AtomicFile simulados |
| `pnpm build`; `pnpm exec cap sync android` | Aprobados | Build web y assets Android |
| `python scripts/android_cloud.py :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest` | **BUILD SUCCESSFUL**, **14 tests Java aprobados** | 9 de protocolo, 3 de formato y 2 de rutas; instrumentación solo compilada |
| Android Lint | 0 errores y 1 aviso de recurso Capacitor aparentemente no usado | No se suprimió globalmente |
| `apksigner verify --verbose --print-certs` | Verificación correcta, Android Debug, firma v2 | No utiliza una identidad de distribución |
| `aapt` y revisión del ZIP | Package, versión, etiqueta, actividad, permisos y políticas esperados | No ejecuta el APK |
| Hashes de fuente/artefactos previos | Personalidades, diseño, ilustraciones, persistencia, dependencias y artefactos anteriores intactos | Cambios de fuente limitados al alcance documentado |

Los fixtures abarcan tokens legacy construidos ficticiamente, credenciales con punto, longitudes superiores a 256 y el límite 4096, entradas nulas/vacías, espacios, CR/LF/NUL/DEL, Unicode y caracteres no admitidos. El harness comprueba que el token llega sin cambio a la cabecera nativa y no a URL/cuerpo, que un reemplazo inválido conserva la credencial anterior simulada, y errores de Google/permisos sin texto sensible. El navegador verifica que no se hace trim, se limpia y oculta el campo y cada error tiene un mensaje distinto.

Los recursos públicos empaquetados coinciden con la fuente: las seis ilustraciones/avatares, favicon y página de compatibilidad se preservan. Los archivos de control ocultos de Git no se esperan en assets Android. Se comprobaron las 18 exclusiones de backup, TLS sin confianza permisiva, CSP sin WebSockets en producción, logging none, WebView debugging false y los controles de rutas de Capacitor.

## Pendientes en Android real

ADB no listó dispositivos; no se intentaron arranques indefinidos de emulador. **Siete tests instrumentados compilados, cero ejecutados**:

- Cinco anteriores: vault, ciclo de vida de la credencial, JSON, puente y rutas WebView.
- `CredentialFormatsDeviceTest`: guardado, cifrado real, lectura interna, reemplazo, IV variable, rechazo de actualización inválida y borrado sin perder datos con fixtures largos/con puntos.
- `TestingActivityTest`: paquete de pruebas, ausencia de FLAG_SECURE en la ventana propia, settings WebView y retorno desde segundo plano conservando un marcador ficticio.

No se afirma que capturas, grabaciones, segundo plano, instalación paralela, Keystore, arranque, logs, TLS ni transferencia/restauración hayan pasado en la tablet. La configuración del paquete y su separación sí están comprobadas en el APK. Los tests de navegador mantienen instalación limpia sin chats precargados y creación/borrado independientes; no sustituyen esas pruebas nativas.

Para una sesión de pruebas autorizada con un dispositivo confiable, ejecutar `:app:connectedDebugAndroidTest` tras construir ambos APK de debug/pruebas. Ese comando instala la aplicación `.testing`; no debe desinstalar la app `.personal` ni usar sus datos. El propietario puede comprobar manualmente capturas y grabación, retorno desde segundo plano y primeras operaciones antes de plantearse una credencial personal. No enviar una clave real al agente ni a los tests.

## Seguridad y conservación

El APK debug es instalable pero depurable y no se considera distribución aprobada. No se retiran controles adicionales para instalarlo. La captura permite compartir información visible y puede revelar un secreto si el usuario lo muestra. Se conserva la ocultación del campo por defecto y su limpieza tras guardar. Los chats siguen privados mediante el sandbox; no tienen cifrado adicional propio.

Todos los artefactos anteriores, incluidos el APK de personalidades y el release unsigned, se conservaron. El código de `main` no se modifica. Las evidencias de esta revisión están en `artifacts/testing-pre-release-r4/`, excluidas de Git; la carpeta publicada contiene únicamente el APK, checksum y README solicitados, junto con el código de la rama. El alojamiento privado no acredita seguridad completa ni disponibilidad/cuota de Gemini.
