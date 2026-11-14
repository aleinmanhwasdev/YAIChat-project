# Genshin Chat Hydrogen Diagnóstico · 0.0.1-hydrogen-diagnostico.6-debug

Esta rama experimental `testing/hydrogen-diagnostics` parte del commit `46ce1ff2308e9099e7b9be489f5a9050b2098a46`. La APK usa el paquete independiente `dev.genshinchat.personal.hydrogen`; conserva las instalaciones y APK anteriores.

- [Descarga privada, SHA-256 e instrucciones para la tablet](testing/hydrogen-diagnostics/README.md).
- [Compatibilidad oficial, cambios, validación y pendientes](docs/HYDROGEN_DIAGNOSTICS.md).
- Modelo fijo `gemini-4-hydrogen`, API `v1`, razonamiento `LOW`, máximo diagnóstico 1024 tokens y tiempos 15000/60000 ms.
- Tres pruebas manuales como máximo; Varesa solo se habilita tras texto válido del POST mínimo. Sin fallback, reintentos automáticos, streaming ni Grounding.
- No se realizaron solicitudes autenticadas a Gemini desde cloud. El acceso de la cuenta y el funcionamiento real quedan pendientes de la tablet. Es una APK debug de diagnóstico, no una integración definitiva ni una release aprobada.

La documentación siguiente se conserva como referencia histórica del diagnóstico anterior y de la entrega base. Para esta APK Hydrogen usa los enlaces de arriba.

---

# Genshin Chat Diagnóstico · 0.0.1-diagnostico.5-debug

Esta rama **`testing/gemini-diagnostics`** parte de `e293ac034b7d51ef6d2d3d085b89662d96c599c5`, con las correcciones de claves con puntos y capturas. Contiene el código de la APK experimental **Genshin Chat Diagnóstico**, paquete independiente `dev.genshinchat.personal.diagnostic`.

- [Descarga privada, SHA-256 e instrucciones para la tablet](testing/gemini-diagnostics/README.md).
- [Diagnóstico técnico, evidencia, errores y pruebas pendientes](docs/GEMINI_DIAGNOSTICS.md).
- Panel en **Ajustes → Diagnóstico de conexión Gemini**: tres pruebas manuales como máximo, una por tipo, espera mínima de 60 segundos y copia local de un informe sin credenciales ni contenidos. Abrir Ajustes no consulta Gemini.
- No se hicieron generaciones reales desde la nube ni se utilizaron claves personales. La disponibilidad REST para la clave del propietario continúa pendiente de las pruebas desde su tablet.
- `main` mantiene `0.0.1-seguridad.3`; `testing/pre-release` mantiene el commit anterior. No hay una nueva Release ni despliegues.

La documentación siguiente describe la entrega base de seguridad conservada en `main`. Para la versión de diagnóstico y su firma debug, utiliza los enlaces anteriores.

## Entrega base de referencia · 0.0.1-seguridad.3

Aplicación personal y privada de fans para conversar con Varesa, Yae Miko y Raiden Shogun mediante Gemini. Basada en el prototipo Figma del proyecto. Es un proyecto **no oficial**, sin afiliación a HoYoverse; los personajes y las ilustraciones pertenecen a sus respectivos titulares. Véase [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Versión Android de la entrega base: **0.0.1-seguridad.3**, `versionCode=3`, paquete `dev.genshinchat.personal`. Incluye las personalidades detalladas y las correcciones de seguridad de la fase 3. La versión base de `package.json` sigue siendo `0.0.1`.

## Estado del APK y de seguridad

El artefacto de referencia es `genshin-chat-0.0.1-seguridad.3-release-unsigned.apk`: una compilación **release sin firmar**, con depuración nativa y del WebView desactivadas. **No puede instalarse normalmente en Android hasta firmarse.** No es una distribución definitiva aprobada.

La pre-release de referencia se identifica con la etiqueta `v0.0.1-seguridad.3-unsigned`. Los artefactos descargables, cuando estén disponibles, se encuentran en [Releases del repositorio](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/releases), accesibles únicamente a las cuentas autorizadas por GitHub en el repositorio privado.

| Archivo | Tamaño | SHA-256 |
| --- | --- | --- |
| `genshin-chat-0.0.1-seguridad.3-release-unsigned.apk` | 7.716.150 bytes | `c61ab1e1dd83298b1325932bddbf2a5cae62486913f851ec8ea7b353dbba3f21` |

**Todavía no se recomienda introducir una API Key personal.** Permanecen pendientes cinco pruebas instrumentadas de Android, comprobaciones reales de Keystore/puente/TLS/logcat, transferencia/restauración y revisión final del release firmado. GC-05 está mitigado parcialmente: los plugins internos CapacitorHttp/WebView conservan algunos métodos explícitos.

La fase 3 registró 51 pruebas unitarias, 14 de navegador y 10 Java aprobadas, además de comprobaciones de compatibilidad y transporte simulado. La auditoría npm de esa fase devolvió cero avisos. Esos resultados tienen la fecha y los límites documentados; no constituyen una garantía permanente ni convierten mocks en pruebas de Keystore real.

Consulta [resultados de las correcciones](docs/SECURITY_REMEDIATION_RESULTS.md), [auditoría original](SECURITY_AUDIT.md) y [guía de documentos y evidencias](docs/README.md). La firma Android y las pruebas con credenciales reales requieren pasos posteriores. Utilizar una firma distinta de la debug anterior puede impedir una actualización directa; no desinstalar una instalación con chats que se quieran conservar.

## Funcionalidad

- Tres personajes con paletas, ilustraciones y configuraciones de personalidad independientes.
- Onboarding con nombre de perfil y nombre para conversaciones separados; sin chats ni mensajes iniciales ficticios.
- Modos Personaje y General asociados a cada conversación; creación, renombrado y borrado confirmado de chats.
- Historial completo local; cada solicitud utiliza únicamente contexto reciente de ese chat y su configuración de personalidad. No hay memoria compartida entre conversaciones.
- Markdown sin HTML ejecutable ni imágenes remotas, bloques de código desplazables, estados de error y reintentos sin duplicar el mensaje local.
- Diseño para teléfonos y tablets, iconos Android personalizados y pantallas de inicio nativa/React.

Gemini se comunica mediante HTTPS nativo al destino oficial configurado. No se probaron solicitudes autenticadas con una clave real. No se garantiza acceso gratuito, cuota ni disponibilidad del modelo. La búsqueda web/Google Search Grounding está desactivada; no se simulan búsquedas ni fuentes.

## Tecnologías y estructura

React 19, TypeScript, Vite 8.1.6, Tailwind 4, Capacitor 8 y Java Android. Persistencia JSON privada, Android Keystore con AES-GCM y cliente REST nativo de Gemini. El lockfile y `pnpm-workspace.yaml` registran las resoluciones y los overrides de seguridad de Minimatch.

```text
src/
  components/      # marca, Markdown, diálogos y navegación
  screens/         # inicio, onboarding, historial, chat, perfil y ajustes
  domain/          # tipos, validación, personajes y rutas
  personalities/   # Varesa, Yae Miko y Ei; sin historial aprendido
  services/        # contexto, proveedor, errores y puente nativo
  storage/         # repositorio y adaptadores JSON
public/            # ilustraciones, favicon y página de compatibilidad
android/           # proyecto nativo, recursos, Gradle y pruebas Java
tests/             # pruebas unitarias, navegador y seguridad local
scripts/           # herramientas de preparación y compilación cloud
docs/              # informes, límites y decisiones técnicas
licenses/          # licencias de fuentes empaquetadas
```

Los APK, respaldos, cachés, archivos de dispositivo y logs brutos no se guardan en Git. El APK de referencia se aloja como adjunto de una pre-release; no se usa Git LFS. No hay workflows de GitHub Actions ni despliegues configurados.

## Requisitos de desarrollo

- Node 24 y pnpm **11.25.0**; versiones fijadas en `.node-version`, `.mise.toml` y `package.json`.
- Para Android: JDK **21**, Android SDK **36**, Build Tools compatibles con AGP 8.13.0 (en el entorno se usaron 35.0.0/36.0.0), platform-tools y licencias del SDK aceptadas.
- Gradle **8.14.3**, descargado por el wrapper con SHA-256 fijado. Configurar `JAVA_HOME`, `ANDROID_HOME` y la ubicación local del SDK; `android/local.properties` es local y no se versiona.
- Para navegador: Chromium/Chrome. Playwright usa `/usr/bin/chromium` por defecto; definir `CHROMIUM_PATH` si corresponde a otra ubicación.

## Dependencias y desarrollo web

Desde la raíz del proyecto:

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
pnpm dev
```

`pnpm dev` sirve en `127.0.0.1:5173`; `pnpm preview` también escucha solo loopback. `dev:cloud` y `preview:cloud` permiten vistas remotas explícitas en un entorno confiable. La vista web guarda JSON de desarrollo en el navegador y **no permite guardar claves ni llamar a Gemini**. Los fixtures y respuestas simuladas pertenecen exclusivamente a las pruebas.

## Compilación Android

Preparar las herramientas anteriores y ejecutar primero la sincronización Capacitor, que genera assets y módulos auxiliares:

```sh
pnpm android:sync
cd android
./gradlew :app:assembleRelease :app:testReleaseUnitTest :app:lintRelease --max-workers=2
```

En Windows PowerShell, sustituir `./gradlew` por `.\gradlew.bat`. El artefacto resultante queda en `android/app/build/outputs/apk/release/app-release-unsigned.apk`. La variante release no utiliza credenciales de firma ni recurre silenciosamente a la firma debug.

Para compilar la variante debug de desarrollo y los tests instrumentados, sin confundir compilación con ejecución:

```sh
./gradlew :app:assembleDebug :app:assembleDebugAndroidTest --max-workers=2
```

`connectedDebugAndroidTest` requiere un emulador/dispositivo confiable, disponible y autorizado, e instala la variante de pruebas. No se ejecutó con éxito durante las fases documentadas. Las instrucciones de firma y verificación posterior están en [el informe de fase 3](docs/SECURITY_REMEDIATION_RESULTS.md).

Los scripts `scripts/setup_cloud.py` y `scripts/android_cloud.py` son auxiliares para el entorno cloud preparado bajo `/workspace/toolchains`; no son necesarios para utilizar el APK ni sustituyen la instalación de Android Studio en Windows. Inspeccionar el setup antes de ejecutarlo. Con esas herramientas cloud ya presentes, puede usarse:

```sh
python scripts/android_cloud.py :app:assembleRelease :app:testReleaseUnitTest :app:lintRelease
```

## Datos locales y configuración de Gemini

En Android, perfil, ajustes, índice y chats se almacenan en `getFilesDir()/GenshinChat`, con rutas limitadas, UUIDv4, operaciones serializadas y escrituras `AtomicFile`. Los directorios de conversaciones están separados por personaje; cada conversación tiene su propio JSON. Los historiales no tienen cifrado adicional de contenido y dependen del sandbox y del sistema del dispositivo. No hay sincronización ni servidor propio.

La configuración de la API Key se realiza **dentro de Ajustes de la app**, una vez completadas las verificaciones y con un APK firmado adecuadamente. La clave introducida transita brevemente por el campo JavaScript y el puente, se cifra con Android Keystore/AES-GCM en `noBackupFilesDir` y se utiliza nativamente en una cabecera HTTPS. No debe escribirse en el código, `.env`, Git, logs, chat con agentes ni archivos de firma.

Guardar/reemplazar/borrar la clave no debe borrar conversaciones. Borrar localmente no revoca la clave en Google ni cancela una solicitud que ya la haya recuperado. Borrar datos o desinstalar puede eliminar irreversiblemente el historial; no existe exportación ni recuperación remota implementada.

Google recibe los mensajes y contexto reciente enviados, el nombre para conversar y las instrucciones de personaje/modo. Las condiciones de procesamiento, cuotas y posibles costes dependen del proyecto del propietario. La app puede mostrar interfaz e historial local sin Gemini; enviar y comprobar conexión requieren Internet.

Compatibilidad declarada: minSdk 24, target 36 y WebView mínimo 111. No equivale a haber probado cada versión, fabricante o tablet. Mantener Android/WebView con parches vigentes. Root, depuración y un dispositivo comprometido conservan riesgos.

## Documentación

- [Guía de documentos](docs/README.md): distingue la revisión actual de los informes históricos y evidencias locales.
- [Resultados de correcciones de fase 3](docs/SECURITY_REMEDIATION_RESULTS.md): estados de GC-01 a GC-05, pruebas, límites y firma.
- [Auditoría de fase 2](SECURITY_AUDIT.md) y [plan de correcciones](docs/SECURITY_REMEDIATION_PLAN.md): preservados como antecedentes.
- [Arquitectura](ARCHITECTURE.md), [personalidades](docs/PERSONALIDADES.md), [proveedor Gemini](docs/PROVIDER.md) y [atribuciones](THIRD_PARTY_NOTICES.md).

Este repositorio sirve para alojamiento privado y desarrollo posterior. No implica aprobación para distribuir la aplicación, instalarla con credenciales personales ni activar servicios públicos.
