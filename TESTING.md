# Pruebas de desarrollo — 12 de noviembre de 2026

Estas son comprobaciones funcionales y de calidad de la Fase 1. No sustituyen una auditoría de seguridad independiente.

## Revisión actual de personalidades: 0.0.1-personalidades.2

Resultados de esta revisión: TypeScript y ESLint correctos; **46 pruebas unitarias en cinco archivos**, **10 pruebas de navegador** y **8 pruebas Java** correctas, sin casos fallidos u omitidos. Build web, sincronización Capacitor, APK debug y APK de instrumentación compilados. Android Lint mantiene 0 errores y 1 aviso de `config.xml` de compatibilidad de Capacitor.

Las nuevas pruebas de `personalities.test.ts` y `provider.test.ts` cubren las seis combinaciones personaje/modo mediante el adaptador de Gemini de producción con transporte nativo mockeado; instrucciones completas en cada envío/reintento; nombre actualizado; distinción sistema/mensajes; nuevo chat tras otro con 200 mensajes; aislamiento entre personajes; JSON sin campos de personalidad; configuración sin estado aprendido; presupuesto nativo de 6.000 caracteres y errores/reintentos del proveedor. El test previo de voz de Raiden ahora compara sin distinguir mayúsculas, manteniendo la comprobación de serenidad. No se eliminó ninguna prueba anterior.

En Java se refuerza la separación de `systemInstruction.parts` y `contents`, y se comprueba que el payload de una petición no reutilice instrucciones o mensajes de otra. El transporte real, modelo y almacenamiento de credenciales no se modifican.

Comandos ejecutados: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm exec cap sync android`, `pnpm exec playwright test --reporter=list` y `python scripts/android_cloud.py :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest`.

Los informes y artefactos nuevos están en `artifacts/personalidades-r2/`; se conserva la entrega inicial. El APK declara `versionName = 0.0.1-personalidades.2` y `versionCode = 2`. Se comprobó que contiene los perfiles nuevos y que su HTML coincide con el build web.

No se usa una API Key real y no se ha evaluado la respuesta exacta de Gemini en vivo. No se repitieron intentos de emulador: las tres pruebas de dispositivo de la entrega inicial continúan pendientes de ejecución; recompilar su APK no significa haberlas ejecutado. Véase [docs/PERSONALIDADES.md](docs/PERSONALIDADES.md).

## Resultados de la entrega inicial 0.0.1

| Comprobación | Resultado |
| --- | --- |
| `pnpm typecheck` | Correcto; incluye app, tests y configuraciones TypeScript |
| `pnpm lint` | Correcto, ESLint 10 |
| `pnpm test` | 27 pruebas correctas, 3 archivos; sin casos omitidos |
| `pnpm build` | Build de producción correcto |
| `pnpm exec playwright test` | 10 pruebas correctas en Chromium real, sin casos omitidos |
| `python scripts/setup_cloud.py` repetido | Correcto, lockfile congelado, sin cambios de fuente |
| `:app:assembleDebug` | APK de depuración compilado |
| `:app:testDebugUnitTest` | 7 pruebas Java correctas, sin errores ni omitidas |
| `:app:lintDebug` | 0 errores; 1 aviso de recurso de compatibilidad Capacitor |
| `:app:assembleDebugAndroidTest` | APK de pruebas nativas compilado |
| `apksigner verify --verbose` | Firma APK v2 válida |
| `aapt dump badging` | Versión 0.0.1, mínimo API 24, target/compile API 36 |
| Integridad de assets | El HTML empaquetado coincide con el build actual; seis imágenes de personajes incluidas |

Comando Android usado en la instancia cloud:

```sh
python scripts/android_cloud.py \
  :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest
```

Las variantes `:app:` seleccionan la aplicación y sus dependencias, sin intentar compilar los APK de pruebas internos de todas las bibliotecas de Capacitor. El módulo de pruebas de la app alinea Kotlin mediante BOM para evitar la mezcla transitiva de stdlib y módulos jdk7/jdk8.

## Qué cubren las pruebas

Pruebas de lógica: instalación sin datos, nombres separados, persistencia de perfil, validación de esquema, aislamiento entre personajes y modos, UUID, renombrado, borrado, reconstrucción del índice, archivos JSON dañados, carga diferida de mensajes, escrituras concurrentes, fallos de disco e interrupciones de solicitudes.

Pruebas del envío: persistencia previa, respuestas de un proveedor de prueba inyectado, duplicados, reintento con el mismo UUID y errores NO_KEY, INVALID_KEY, OFFLINE, QUOTA, MODEL_UNAVAILABLE, TIMEOUT, BLOCKED, SERVICE y UNSUPPORTED. Una respuesta recibida sigue visible si falla su guardado final. Estos mocks no están disponibles en producción.

Contexto: límites, turnos y roles conservados, historial local sin recorte, conversaciones sin memoria compartida y reglas diferenciadas para precisión e interpretación.

Markdown: formato, listas, tablas, código, rechazo de enlaces ejecutables, HTML y recursos remotos. Chromium comprueba una respuesta extensa con un bloque de código ancho, sin desbordar la página ni cargar imágenes externas.

Pruebas de navegador: onboarding y edición persistente; error de almacenamiento visible dentro del diálogo; cero chats por personaje; paletas; conversaciones múltiples; selección de modo; renombrado y confirmación de borrado; error real de la vista web sin simular Gemini; reintento sin duplicados; claves deshabilitadas en navegador y ausencia de solicitudes externas.

Responsive: 360, 390, 600 y 840 px; estados iniciales, diálogos, chat, fuente ampliada al 150%, disposición horizontal, compositor visible, mensajes de 16 px y botón de envío de al menos 48 × 48 px. Se capturaron pantallas en `artifacts/screenshots/`. Esto no equivale a probar un teclado físico, recorte concreto ni escalado del sistema en todos los modelos Android.

Las siete pruebas Java verifican construcción del payload REST sin claves/herramientas, roles/contexto inválidos, extracción de texto sin partes de razonamiento, truncamiento, respuestas bloqueadas y clasificación de errores sin devolver cuerpos remotos.

## Pruebas de dispositivo

El APK de instrumentación incluye tres pruebas: escritura y rutas del almacén privado; cifrado, IV aleatorio y borrado del almacén de credenciales con un alias exclusivamente de pruebas; y carga del WebView empaquetado con una operación de archivo a través del plugin real.

Se intentó utilizar un emulador x86_64 por software, porque no hay KVM ni extensiones de virtualización disponibles. Se resolvieron sus rutas de configuración y se reutilizó una identidad ADB local autorizada para las pruebas, manteniendo autenticación. Tras dos arranques prolongados siguió en estados `offline`/`unauthorized`; tampoco completó una captura de pantalla desde su consola. No se consiguió un dispositivo autorizado y operativo: **las tres pruebas de instrumentación están compiladas, pero no ejecutadas**. Requieren un emulador con soporte adecuado o un dispositivo de pruebas. No usar una instalación personal con datos valiosos.

Para repetir en un emulador/dispositivo de pruebas disponible:

```sh
adb devices
python scripts/android_cloud.py :app:connectedDebugAndroidTest
```

Fuera de cloud, con JDK/SDK configurados: `cd android && ./gradlew :app:connectedDebugAndroidTest`.

## Incidencias investigadas y corregidas

- El entorno tenía JRE 21 sin compilador: se instaló Eclipse Temurin JDK 21.0.13+9, verificando su SHA-256 oficial.
- El Android CLI nuevo intentaba escribir en el directorio personal protegido: se usaron sus directorios de configuración soportados en `/workspace/toolchains`.
- Gradle necesitaba la CA y el proxy de la sesión: el helper configura un truststore de herramientas; no altera TLS ni la confianza del APK.
- Lint detectó `File.toPath()` no disponible en API 24: se sustituyó por comprobación canónica con separador de directorios. No se elevó el mínimo para ocultar el problema.
- Se retiraron pruebas triviales y recursos de ejemplo de Capacitor.
- El APK de instrumentación mezclaba dos versiones de bibliotecas Kotlin: se alineó su grafo con BOM, sin excluir assertions o tests.
- Vite observaba informes HTML de Gradle y recargaba el navegador durante las pruebas: se excluyeron directorios generados del watcher y se repitió la suite completa.
- Un selector E2E debía distinguir el mensaje del chat de su vista previa en la lista lateral. Se corrigió el selector, conservando la comprobación de persistencia.
- Se verificó que los fallos al guardar onboarding sean visibles en el diálogo, y no detrás de la capa modal.

## Verificaciones pendientes

No se recibió, utilizó ni solicitó una API Key real. No se verificaron respuestas autenticadas, cuotas reales, coste cero, disponibilidad regional del modelo o Google Search Grounding. Esta última función está desactivada, no simulada.

Faltan la revisión independiente de seguridad y la comprobación manual con un teléfono/tablet real: teclado, gestos de retroceso, insets/recortes, escalado del sistema, accesibilidad con lector y restauración tras cierre forzado. La app contiene el soporte correspondiente, pero estos resultados no se deducen de screenshots de navegador.

Los informes conservados en `artifacts/reports` pertenecen a esta ejecución. Los logs de compilación y las capturas usan datos ficticios y no contienen claves reales.
