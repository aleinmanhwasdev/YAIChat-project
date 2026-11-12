# Genshin Chat Diagnóstico · 0.0.1-diagnostico.5-debug

APK experimental **debug firmada automáticamente**, para diagnosticar desde la tablet la conexión REST con Gemini. Proyecto privado y no oficial. No es una versión definitiva ni una declaración de que Gemini ya funciona.

## Descarga privada

- [Descargar GenshinChat-Diagnostic.apk](GenshinChat-Diagnostic.apk?raw=true). Requiere una sesión de GitHub autorizada para este repositorio privado.
- [SHA256SUMS](SHA256SUMS).
- [Código de esta rama](../../) e [informe técnico completo](../../docs/GEMINI_DIAGNOSTICS.md).

| Identidad | Valor |
| --- | --- |
| Nombre visible | Genshin Chat Diagnóstico |
| Versión | `0.0.1-diagnostico.5-debug` |
| Código Android | `5` |
| Identificador de instalación | `dev.genshinchat.personal.diagnostic` |
| Namespace nativo | `dev.genshinchat.personal` |
| Tamaño | 8,849,818 bytes |
| SHA-256 | `4a6d0947fd04131215873600b1eee26561253c5091d6dc1d15734b8ffc6dee4c` |
| Firma | Android Debug; verificada con `apksigner`, esquema APK v2 |
| Requisitos | Android API 24 o posterior, WebView compatible (mínimo 111) |

El APK se guarda completo mediante Git normal en `testing/gemini-diagnostics`, por autorización del propietario, sin LFS. No se creó una Release ni un despliegue público. No se incluyen keystores ni credenciales de firma.

## Instalar sin afectar las otras versiones

1. Accede a GitHub con tu cuenta autorizada y descarga el APK completo. No guardes una página HTML como si fuera un APK.
2. Si dispones de una herramienta de hashes, compara el SHA-256 con `SHA256SUMS`. En PowerShell: `Get-FileHash .\GenshinChat-Diagnostic.apk -Algorithm SHA256`.
3. Transfiere el archivo a la tablet o descárgalo allí; ábrelo y sigue el procedimiento normal de Android para instalar desde esa fuente.
4. Abre **Genshin Chat Diagnóstico** y completa su onboarding. Esta instalación usa datos y credenciales independientes; no contiene chats precargados ni importa los existentes.
5. Conserva las aplicaciones anteriores. No hace falta desinstalarlas ni borrar sus historiales. Introduce la clave nuevamente dentro de esta instalación cuando decidas ejecutar las pruebas.

No necesitas ADB, Codex ni herramientas de desarrollo en la tablet. La instalación real y el portapapeles Android aún deben verificarse en tu dispositivo.

## Ejecutar las tres pruebas

1. Ve a **Ajustes** y guarda tu clave directamente en la aplicación. Nunca la pegues en un informe, captura compartida o conversación con Codex.
2. Busca **Diagnóstico de conexión Gemini** y pulsa **Iniciar sesión de diagnóstico**. Esto solo inicia el contador local; no envía HTTP.
3. Pulsa **1. Consultar modelo (GET)** una vez. Un resultado correcto indica metadatos disponibles; no comprueba generación.
4. Espera a que termine y a que la cuenta atrás de **60 segundos** llegue a cero. Pulsa **2. Generación mínima (POST)** una vez.
5. Espera otra vez a que termine y pasen los 60 segundos. Pulsa **3. Generación Varesa (POST)** una vez.
6. Pulsa **Copiar informe anonimizado**. Después pulsa **Finalizar sesión** para volver a habilitar las conversaciones y la comprobación habitual.

Si una prueba falla, su intento también se consume: continúa con el siguiente botón cuando termine la espera. **No repitas la sesión ni los mensajes de chat para comprobarlo muchas veces**; comparte primero el informe de estos tres intentos. El contador y la espera también se imponen en Java, aunque cierres Ajustes o se recree el proceso.

No hay HTTP automático al abrir el panel, reintentos automáticos de aplicación, fallback de modelo, búsqueda web, Grounding ni herramientas. Los POST usan mensajes fijos sin historial ni nombres de perfil. La prueba mínima omite personalidad; la de Varesa utiliza sus instrucciones estáticas existentes. Ambas limitan la salida a **1024 tokens** sin añadir parámetros de razonamiento. Las respuestas no se insertan en tus conversaciones.

Una solicitud fallida o interrumpida puede haber consumido cuota. La espera no cancela el procesamiento en Google. El límite de tres intentos es por sesión explícita; cerrar y abrir Ajustes no crea otra. Al iniciar una sesión nueva se reemplaza el informe anterior: cópialo antes.

## Qué compartir después

Comparte únicamente el texto que produce **Copiar informe anonimizado**. Incluye versión, modelo/API, tipo de prueba, HTTP si consta, etapa, duración, código, finalización y contador. Puedes añadir si la app estuvo en segundo plano durante alguna prueba. No necesitamos la clave, cabeceras, conversaciones, respuestas de Gemini ni capturas de AI Studio con datos del proyecto.

- `METADATA_OK` en GET: todavía no prueba generación.
- `TEXT_OK` en un POST: llegó texto en esa prueba concreta, sin incluirlo en el informe.
- `SERVICE_UNAVAILABLE` / HTTP 503: indisponibilidad temporal del servicio, compatible con saturación.
- `SERVER_TIMEOUT` / HTTP 504: timeout del servidor.
- `READ_TIMEOUT` o `CONNECT_TIMEOUT`: timeout local de Android. HTTP puede ser «sin respuesta HTTP»; si llegaron cabeceras 200 antes de fallar el cuerpo, se conserva el 200.
- `EMPTY_RESPONSE` con `MAX_TOKENS`: podría agotarse el presupuesto antes de producir texto final; es distinto de un bloqueo.
- `INTERRUPTED`: el intento se interrumpió y permanece consumido; no se repite automáticamente.

El informe se copia al portapapeles local solo cuando lo solicitas. No se envía automáticamente a ningún servidor. Los datos guardados del diagnóstico están en `noBackupFilesDir` y contienen únicamente metadatos permitidos.

## Comprobaciones y límites

Se aprobaron **72 tests TypeScript, 16 de navegador, 16 Java/JVM y 137 aserciones de transporte/almacén simulados**; typecheck, ESLint, build web/Android y lint Android completados. Se comprobó la firma, la identidad, los iconos adaptativos, la configuración de respaldo/red y que los 28 archivos de la compilación web coincidan con el APK. La clave con puntos, capturas habilitadas, personalidades, recursos y protecciones anteriores se conservan.

No hubo generaciones reales desde la nube ni uso de claves personales. Las siete pruebas instrumentadas Android se compilaron, pero **siguen pendientes** por falta de dispositivo/emulador funcional. También quedan pendientes las tres solicitudes autenticadas, la instalación, el funcionamiento del puente/Keystore/portapapeles y las capturas en la tablet. El proyecto mantiene las limitaciones de seguridad documentadas anteriormente.

## Reproducir desde el código

En esta rama, con Node 24, pnpm 11.25.0, JDK 21 y Android SDK/Build Tools 36:

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec cap sync android
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest --max-workers=2
```

La salida es `android/app/build/outputs/apk/debug/app-debug.apk`. En el entorno actual se utilizó `scripts/android_cloud.py` para suministrar JDK/SDK y la configuración del proxy únicamente al proceso de compilación. No se empaquetan certificados o credenciales del entorno. La firma debug de otra máquina puede diferir; este código permite reconstruir la versión, sin prometer igualdad binaria entre herramientas/keystores distintos. Para comprobar el APK entregado utiliza el hash publicado.
