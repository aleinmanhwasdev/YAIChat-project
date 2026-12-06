# Auditoría de seguridad y privacidad — Genshin Chat

Fecha: 12 de noviembre de 2026. Fase 2. Revisión de `0.0.1-personalidades.2`, `versionCode=2`, paquete `dev.genshinchat.personal`.

## A. Resumen ejecutivo

**Veredicto: APTO CON CORRECCIONES PENDIENTES.** No recomiendo introducir todavía una clave personal en el APK entregado. La arquitectura ofrece defensas razonables, pero el artefacto sigue siendo de depuración, las exclusiones de transferencia de datos son incompletas y falta ejecutar las verificaciones fundamentales de Android Keystore y del puente en un dispositivo. Hay además avisos de seguridad en dependencias de desarrollo, incluido uno alto condicionado a Windows.

No se confirmó una vulnerabilidad crítica ni una vulnerabilidad alta explotable en el funcionamiento normal del APK. Esto no equivale a demostrar su ausencia: la revisión de vulnerabilidades Maven y la ejecución Android quedaron limitadas. El aviso alto de desarrollo se conserva con su gravedad original y sus condiciones; no se presenta como ejecución remota en Android.

**La publicación debe permanecer bloqueada hasta resolver el aviso alto de herramientas y volver a verificarlo**, además de preparar y revisar una compilación sin depuración. La instalación personal con credenciales reales queda pendiente de las correcciones y las pruebas indicadas en I.

Aspectos favorables comprobados:

- La clave no aparece en los patrones buscados en el código y el APK. El flujo normal no la escribe en JSON ni en almacenamiento web.
- El almacén implementa AES-256-GCM con una clave de Android Keystore y guarda el cifrado en `noBackupFilesDir`. Esta conclusión procede del código; el cifrado real aún no se ha ejecutado en esta auditoría.
- El cliente Gemini usa una URL HTTPS fija, cabecera `x-goog-api-key`, validadores TLS predeterminados, redirecciones desactivadas y errores reducidos a códigos seguros.
- Las pruebas de Markdown malicioso no ejecutaron scripts ni cargaron imágenes remotas. Las rutas JSON manipuladas y un enlace simbólico de escape fueron rechazados por los controles probados.
- El contexto se construye por conversación. Las configuraciones de personalidad son estáticas y están separadas del historial.

Se conservaron el código de producción, el diseño, las dependencias y los APK originales. Solo se añadieron pruebas y documentación; no se aplicaron correcciones funcionales ni actualizaciones. No se publicó ningún archivo ni se usaron credenciales reales.

## B. Alcance de la auditoría

Se revisaron directamente:

- `src/services/{native,provider,context,chat,errors}.ts`, `src/storage/`, validadores en `src/domain/models.ts`, `src/App.tsx`, pantallas de chat/ajustes y renderizado Markdown.
- Las tres personalidades y sus pruebas de construcción de solicitudes y aislamiento.
- Los seis componentes Java propios: `CredentialVault`, `GeminiClient`, `GeminiProtocol`, `GenshinNativePlugin`, `PrivateJsonStore` y `MainActivity`.
- Manifest, recursos de seguridad/red/respaldo, Capacitor, CSP, Gradle, wrapper, dependencias resueltas y los dos scripts Python.
- Implementación instalada de Capacitor 8.6.0: origen del puente, alternativa antigua de `JavascriptInterface`, navegación, servidor local, registro de plugins, HTTP nativo y logging.
- Manifest y configuraciones **extraídos del APK**, firma, recursos web, archivos empaquetados y búsquedas de patrones de secretos.

Artefacto examinado: APK original de esta revisión (`artifacts/personalidades-r2/genshin-chat-0.0.1-personalidades.2-debug.apk`).

SHA-256: `598ddfaeea8ca8589160411845ec17cec92cc69bb456ceab8766be72275c20e5`.

Los 107 archivos del código inicial se inventariaron con SHA-256 en source-baseline.json (`artifacts/security-audit/source-baseline.json`); coinciden con el ZIP de fuentes de la revisión. No había un commit local que sirviera de identificador inmutable. Los recursos web del APK coinciden byte por byte con los correspondientes archivos de `dist`. Esto no constituye una reconstrucción binaria reproducible ni una revisión exhaustiva de cada instrucción DEX.

Método: revisión nueva basada en amenazas y evidencia, tomando como referencia las áreas relevantes de OWASP MASVS — STORAGE, CRYPTO, NETWORK, PLATFORM, CODE y PRIVACY. No es una certificación MASVS ni una auditoría de un tercero distinto. Se consideraron respuestas del modelo no confiables, manipulación de archivos, exposición local por depuración, dispositivos con un WebView antiguo y cadena de suministro. Root, un sistema comprometido o JavaScript ya comprometido se identifican como precondiciones, no como exploits descubiertos.

## C. Pruebas ejecutadas

| Prueba o comando | Resultado observado | Límite de la evidencia |
| --- | --- | --- |
| `pnpm test` | **51 pruebas aprobadas**, 6 archivos; incluye 5 nuevas de seguridad | Node, validadores, aislamiento, Markdown y mocks; no ejecuta Android |
| `pnpm typecheck`; `pnpm lint` | Aprobados | Comprobaciones estáticas |
| `pnpm exec playwright test security-audit.spec.ts --reporter=list` | **2 aprobadas** | Chromium de escritorio; la prueba de credenciales sustituye exclusivamente el módulo de transporte nativo |
| `python tests/security/run_native_harness.py` | **49 aserciones aprobadas** | Compila los `GeminiClient`, `GeminiProtocol` y `PrivateJsonStore` originales con HTTPS, vault y AtomicFile ficticios |
| `python tests/security/check_archive_extraction.py` | **3 comprobaciones aprobadas** | TAR/ZIP maliciosos creados localmente; no ejecuta el instalador |
| `python scripts/android_cloud.py :app:testDebugUnitTest --rerun` | **8 pruebas Java aprobadas**, ejecutadas de nuevo, no solo recuperadas de caché | Protocolo JVM, no instrumentación Android |
| `python scripts/android_cloud.py :app:lintDebug` | 0 errores; 1 aviso sobre el recurso Capacitor `config.xml` | Análisis estático; tareas previas reutilizaron caché cuando correspondía |
| `python scripts/android_cloud.py :app:assembleDebugAndroidTest` | Compilación aprobada | **4 pruebas instrumentadas pendientes de ejecutar**, incluida la nueva `CredentialLifecycleAuditTest` |
| `pnpm audit --json` | 8 avisos: 1 alto, 6 moderados, 1 bajo | Todos en herramientas de desarrollo; consulta nombres/versiones públicos al registro npm |
| `pnpm audit --prod --json` | 0 avisos en dependencias de producción según esa base | No cubre dependencias Maven, WebView ni vulnerabilidades desconocidas |
| Gradle `:app:dependencies --configuration debugRuntimeClasspath` | Inventario de 50 coordenadas Maven resueltas | No equivale a un escaneo completo de CVE |
| `aapt dump badging`, `aapt dump xmltree`, `apksigner verify --verbose --print-certs` | APK válido, firma v2, certificado Android Debug, permisos/configuración examinados | No se instaló ni ejecutó el APK |
| Búsqueda de patrones de secretos | 0 coincidencias de claves Google con formato conocido, claves privadas PEM/OpenSSH y access keys AWS en el alcance examinado | Una búsqueda por patrones no puede demostrar ausencia absoluta de secretos |
| Consulta de checksum oficial del wrapper Gradle 8.14.3 | Coincide con el JAR local: `7d3a4ac4de1c32b59bc6a4eb8ecb8e612ccd0cf1ae1e99f66902da64df296172` | No autentica todas las dependencias Gradle |
| `adb devices -l` y comprobación de `/dev/kvm` | Sin dispositivos; KVM no disponible | Pruebas nativas dinámicas pendientes |

Los informes anteriores fueron referencias, no resultados nuevos. Las 10 pruebas de navegador de la fase anterior no se contabilizan como reejecutadas aquí. El primer intento del nuevo harness JVM falló por un error del propio mock de protocolos URL durante la inicialización criptográfica de Java; se corrigió exclusivamente el harness y luego se completaron sus 49 aserciones.

Evidencias: directorio de resultados (`artifacts/security-audit/`), [pruebas unitarias nuevas](../../../tests/unit/security-audit.test.ts), [pruebas de navegador](../../../tests/e2e/security-audit.spec.ts), [harness JVM](../../../tests/security/native/dev/genshinchat/personal/SecurityHarness.java), [prueba Android pendiente](../../../android/app/src/androidTest/java/dev/genshinchat/personal/CredentialLifecycleAuditTest.java).

Las pruebas del transporte simulado verificaron cabeceras, URL, ausencia de clave en el cuerpo, timeouts, errores 301/302/307/308/400/401/403/404/408/429/500/504, no seguimiento de redirecciones, no reintento automático, lectura limitada y bloqueo de nuevas peticiones después del borrado. También documentan que borrar durante una solicitud ya iniciada no cancela su copia de la clave.

## D. Hallazgos

| ID | Severidad | Naturaleza y alcance | Evidencia principal | Acción |
| --- | --- | --- | --- | --- |
| GC-01 | Media | Configuración insegura para uso personal con secretos: APK depurable | Manifest binario `android:debuggable=true`; firmante Android Debug | Preparar una variante sin depuración y verificar el APK final |
| GC-02 | Media | Exclusiones de transferencia incompletas; exposición condicionada al transporte/OEM | Solo `exclude domain="root" path="."`; Android recorre otros dominios separadamente | Excluir explícitamente todos los dominios relevantes y probar transferencia/restauración |
| GC-03 | Alta en desarrollo; no alcanzable en Android por esta vía | Vite 8.0.5 afectado por avisos; el alto exige Windows | `pnpm audit`, siete GHSA de Vite y fuentes oficiales | Actualización selectiva a una rama corregida, pruebas y nueva auditoría |
| GC-04 | Media en el aviso; alcance actual limitado | Minimatch 10.2.6, DoS condicionado a patrones controlados por atacante | GHSA-g3hv-75wg-m249; rutas transitivas de ESLint/typescript-eslint | Resolver mediante dependencias compatibles corregidas |
| GC-05 | Baja | Defensa mejorable: capacidades nativas innecesarias accesibles al JavaScript de confianza | Registro de CapacitorHttp/WebView; rutas virtuales de archivos | Reducir superficie nativa; no tratar CSP como control de llamadas nativas |

### GC-01 — APK depurable

**Componente:** `android/app/build.gradle`, APK entregado y manifest extraído (`artifacts/security-audit/apk-manifest.txt`).

**Descripción y evidencia:** el manifest empaquetado contiene `android:debuggable=(type 0x12)0xffffffff`. `apksigner` identifica `CN=Android Debug`. `webContentsDebuggingEnabled=false` desactiva DevTools del WebView, pero no revierte el indicador Android del proceso.

**Condiciones de explotación:** acceso ADB autorizado, depurador u otra capacidad privilegiada/local. No se ha demostrado extracción remota desde otra app ordinaria. La contraseña convencional del almacén de firma debug no permite por sí sola derivar su clave privada del certificado público.

**Impacto probable:** acceso a archivos privados mediante herramientas de depuración, inspección del proceso y uso de las capacidades de la app. Keystore no hace invulnerable un proceso depurable: aunque la clave AES no se exporte, el proceso puede solicitar descifrado y manejar el secreto en memoria.

**Recomendación:** generar posteriormente una compilación release con `debuggable=false`, DevTools/logs desactivados, firma de distribución custodiada fuera del repositorio y revisión de permisos/recursos. Minificación es opcional y no sustituye estos controles. No se creó ni firmó una distribución durante la auditoría.

**Verificación de corrección:** inspeccionar el nuevo APK con `aapt`/`apksigner`; confirmar que no es depurable, que conserva la política de red y que `run-as`/JDWP no permiten depuración de la app como en debug. Probar instalación y actualización con datos ficticios. Un certificado release distinto del debug requiere planificar la transición: no se debe prometer una actualización directa conservando datos sin revisar las firmas.

### GC-02 — Exclusión `root` insuficiente para la transferencia

**Componente:** `android/app/src/main/res/xml/data_extraction_rules.xml`; reglas del APK (`artifacts/security-audit/apk-backup-rules.txt`).

**Descripción y evidencia:** tanto `cloud-backup` como `device-transfer` contienen únicamente `<exclude domain="root" path="." />`. La implementación AOSP de `BackupAgent` recorre `root`, `file`, `database`, `sharedpref` y los dominios de almacenamiento protegido del dispositivo por separado. `manifestExcludesContainFilePath` compara las rutas canónicas por igualdad: excluir la raíz no excluye automáticamente la entrada separada de `files`.

Fuentes inspeccionadas: [BackupAgent de AOSP](https://github.com/aosp-mirror/platform_frameworks_base/blob/master/core/java/android/app/backup/BackupAgent.java), métodos `onFullBackup`, `applyXmlFiltersAndDoFullBackupForDomain` y `manifestExcludesContainFilePath`; [FullBackup](https://github.com/aosp-mirror/platform_frameworks_base/blob/master/core/java/android/app/backup/FullBackup.java). Se guardaron copias locales y un análisis de las reglas (`artifacts/security-audit/backup-rule-analysis.json`). Es evidencia estática de la omisión, no una transferencia ejecutada.

**Condiciones de explotación/exposición:** transporte de transferencia entre dispositivos que aplique `dataExtractionRules` y no respete `allowBackup=false` de la misma forma que el respaldo en nube. La diferencia depende del fabricante y versión. No se confirmó una copia efectiva en un dispositivo.

**Impacto probable:** el perfil, índice e historiales en `files/GenshinChat` podrían migrarse pese a la expectativa de mantenerlos únicamente en el dispositivo original. El fichero de credenciales usa `getNoBackupFilesDir()` y tiene una protección independiente; este hallazgo no demuestra extracción de la API Key.

**Recomendación:** excluir explícitamente `file`, `database`, `sharedpref`, `root` y, por consistencia, `device_file`, `device_database`, `device_sharedpref`, `device_root` y `external`, en ambos bloques. Mantener `allowBackup=false` y `fullBackupContent=false`. Confirmar las reglas admitidas por las versiones objetivo.

**Verificación de corrección:** inspeccionar el XML final del APK y realizar respaldo/restauración y transferencia con marcadores ficticios en los dominios usados. Confirmar que no reaparecen perfil, chats ni cifrado de claves. Verificar ausencia de errores al arrancar sin credencial tras restaurar.

### GC-03 — Vite vulnerable en el entorno de desarrollo

**Componente:** `package.json`, `pnpm-lock.yaml`, script `dev` (`vite --host 0.0.0.0`) y Vite transitivo usado por herramientas.

**Descripción y evidencia:** Vite resuelto es 8.0.5; el registro npm lo incluye en siete avisos. Se descargaron y leyeron las páginas de GitHub Advisory Database. El aviso alto es [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm), bypass de comprobación de ruta de `launch-editor` en Windows que, combinado con expansión de variables, puede conducir a inyección de comandos.

**Condiciones e impacto:** el alto necesita Windows y control del argumento de archivo que alcanza el middleware. El entorno auditado es Linux y el APK contiene recursos estáticos, no el servidor Vite. No se ejecutó un exploit Windows ni se observó compromiso del entorno. En el escenario afectado, el impacto puede incluir comandos con permisos del desarrollador y acceso a sus archivos/credenciales. El servidor configurado escucha todas las interfaces; la accesibilidad externa depende además de la red de la plataforma.

| GHSA | Gravedad de la fuente | Condición relevante | Evaluación aquí |
| --- | --- | --- | --- |
| [587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm) | Alta | Bypass de ruta en Windows, combinación con expansión de `%` | No aplicable al SO Linux actual; sí al proyecto si se desarrolla en Windows |
| [698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv) | Media | Windows y argumentos/variables o archivos controlados por atacante | No demostrado en este entorno |
| [v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) | Media | Windows, UNC y autenticación NTLM | No aplica al runtime Android ni al Linux actual |
| [r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw) | Media | Interpretación de argumentos por ciertos editores; Vite afectado bajo WSL según aviso | No se identificaron esas condiciones |
| [fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) | Media | Servidor expuesto, rutas alternativas NTFS/Windows | No aplica al SO actual |
| [rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22) | Media | Linux, servidor expuesto e importación cuya ruta relativa coincide con una absoluta del host | La versión y `--host` coinciden; no se identificó la importación necesaria en la app |
| [9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw) | Baja | Middleware personalizado con `transformIndexHtml` e inline modules | No se utiliza esa configuración |

**Recomendación concreta:** actualizar selectivamente Vite a una versión corregida y compatible; **8.1.6** es una versión corregida de la rama relevante indicada por los avisos consultados. Si se elige otra rama, consultar sus parches: el aviso de rutas también enumera 8.2.4 y 8.3.3. No asumir que cualquier versión numéricamente superior carece de estos problemas. Regenerar y revisar el lockfile, limitar el servidor a loopback cuando no se necesite acceso remoto y no abrirlo a redes no confiables.

**Verificación de corrección:** repetir `pnpm audit`, inspeccionar todas las rutas resueltas a Vite, ejecutar build/typecheck/pruebas y probar los escenarios aplicables en el SO de desarrollo real. **Publicación bloqueada hasta corregir y verificar el aviso alto**; no se aplica una actualización automática en esta fase.

### GC-04 — Minimatch: consumo excesivo con patrones especiales

**Componente:** Minimatch 10.2.6, transitivo de ESLint y typescript-eslint; resultado completo npm (`artifacts/security-audit/pnpm-audit.json`).

**Descripción/evidencia:** [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) describe amplificación de patrones con `optimizationLevel >= 2`. La versión instalada está en el rango afectado; la base consultada indica corrección en 11.0.1.

**Condiciones de explotación:** un atacante debe controlar patrones glob que alcancen ese procesamiento. No se encontró un flujo desde mensajes de chat a los patrones del linter. No se ejecutó una prueba de agotamiento de recursos.

**Impacto probable:** disponibilidad del proceso de desarrollo/CI; no del APK por esta dependencia. La severidad media se mantiene como la del aviso, con alcanzabilidad no demostrada en la configuración actual.

**Recomendación:** actualizar los paquetes padres a versiones compatibles que resuelvan la dependencia corregida; revisar compatibilidad antes de imponer un override entre versiones mayores. No actualizar indiscriminadamente todas las dependencias.

**Verificación:** comprobar el árbol resuelto y ausencia del aviso, ejecutar lint/typecheck y verificar que los patrones de configuración conservan su comportamiento.

### GC-05 — Superficie nativa mayor que la requerida por la aplicación

**Componente:** Capacitor 8.6.0: `Bridge.registerAllPlugins`, `plugin/CapacitorHttp.java`, `plugin/WebView.java`, `WebViewLocalServer` y `AndroidProtocolHandler`; configuración de la app.

**Descripción y evidencia:** Capacitor registra automáticamente `CapacitorHttp` y `WebView`. `CapacitorHttp.enabled=false` controla el parche de fetch/XHR; los métodos nativos `request/get/post/...` no comprueban ese indicador. El plugin WebView expone cambio de ruta base. Además, las rutas virtuales `/_capacitor_file_` y `/_capacitor_content_` se resuelven mediante manejadores Java: `setAllowFileAccess(false)` no desactiva por sí solo ese mecanismo.

**Condiciones de explotación:** JavaScript ejecutándose con los privilegios del documento de la app. **No se encontró un XSS que permita llegar a esa condición**, ni una llamada ordinaria de la app a esos métodos. La existencia de estas APIs no prueba filtración de claves ni acceso directo por otro sitio web. El puente propio tampoco tiene un método que devuelva la API Key.

**Impacto potencial:** si se comprometiera ese JavaScript, aumentaría su capacidad para leer datos accesibles por el proceso, cambiar rutas o hacer conexiones fuera del cliente Gemini. La CSP limita solicitudes web, no necesariamente las de plugins Java. Tampoco existe una frontera de privilegios entre personajes dentro del mismo WebView.

**Recomendación:** evaluar una lista permitida de métodos/plugins, deshabilitar las capacidades no usadas mediante mecanismos compatibles de Capacitor y bloquear rutas virtuales que la app no necesita. Eliminar también las excepciones WebSocket de desarrollo del CSP de distribución. No modificar `node_modules` manualmente como solución duradera.

**Verificación:** en un APK de prueba, invocar explícitamente los métodos no autorizados desde el documento local y comprobar rechazo; probar orígenes externos/iframes y WebViews con/sin `WEB_MESSAGE_LISTENER`. Debe mantenerse el acceso a JSON permitido y a Gemini. Esta verificación Android queda pendiente; la severidad baja corresponde a endurecimiento, no a un exploit confirmado.

## E. Evaluación de la API Key

**Entrada y tránsito.** La clave se introduce en un campo React, por lo que existe transitoriamente en JavaScript/DOM y cruza el puente en `saveKey`. No sería correcto afirmar que nunca toca JavaScript. `Settings.action` limpia el campo al finalizar, incluso en error, y el plugin elimina `key` de los datos de `PluginCall`. Los `String` inmutables de Java/JavaScript no permiten garantizar borrado inmediato de todas sus copias en memoria.

**Almacenamiento.** `CredentialVault` utiliza `AndroidKeyStore`, clave AES de 256 bits, `AES/GCM/NoPadding`, IV generado por el cifrador y autenticación de 128 bits. Guarda versión, longitud del IV, IV y cifrado; valida el formato al leer. Los arrays temporales de texto claro se sobrescriben. El uso de `AtomicFile` protege la escritura frente a fallos intermedios. No hay fallback a texto plano. La no exportabilidad depende de Android Keystore; el respaldo por hardware/StrongBox **no está garantizado** ni se comprueba en la implementación. No se requiere autenticación biométrica para cada uso.

**Uso.** El secreto se recupera nativamente y se añade solo a `x-goog-api-key` para el cliente propio. No hay getter de clave en el puente, query parameter ni interpolación en el prompt. Las peticiones usan el modelo fijo configurado; no se verificó su disponibilidad, precio o cuota con una cuenta real. Los mensajes de error del proveedor no cruzan el puente: se usan códigos cerrados. El cuerpo de error 400 solo se inspecciona para detectar `API_KEY_INVALID`, con límite de tamaño.

**Prueba de ciclo de vida.** La interfaz real pasó guardar/reemplazar/eliminar usando un vault simulado; limpió el campo, actualizó el estado, desactivó la comprobación de conexión y preservó exactamente los archivos de conversaciones/perfil. El cliente Java real, con vault ficticio, utilizó la nueva clave tras reemplazarla y no abrió otra conexión tras borrarla. Estos resultados **no prueban** el cifrado ni el borrado en Keystore real.

La prueba Android añadida verifica, cuando pueda ejecutarse, reemplazo con una clave diferente, rechazo de cifrado GCM manipulado, ausencia tras borrado y conservación del chat. Usa alias y directorio temporales propios; no toca el alias de producción. Junto con las tres pruebas instrumentadas anteriores está compilada pero **pendiente**.

**Borrado y riesgos residuales.** Borrar localmente no revoca la clave en Google ni cancela una solicitud que ya la haya recuperado. Esto último se reprodujo en el harness. Las nuevas solicitudes sí fallan con `NO_KEY`. Para una revocación real hay que deshabilitar/regenerar la clave en la cuenta del proveedor. Un usuario con el dispositivo desbloqueado, malware privilegiado, root o acceso al proceso puede usar sus capacidades. Se recomienda una clave dedicada con restricciones de API compatibles, cuotas reducidas y supervisión de consumo; no se ha probado aquí que una restricción de aplicaciones Android sea aceptada por este endpoint REST.

**Respaldo/restauración.** El cifrado está en `noBackupFilesDir` y la clave AES en Keystore. Si falta el alias o se altera el cifrado, la lectura falla sin recuperar texto plano. La UI muestra error de almacén; como inicialmente considera `present=false`, puede no habilitar «Eliminar» ante corrupción: conviene permitir restablecer explícitamente el almacén en ese estado. La recuperación real tras reinstalación/migración queda pendiente. GC-02 afecta sobre todo a los datos JSON, no demuestra respaldo de la credencial.

## F. Privacidad, archivos y conexiones

Los JSON se almacenan bajo `getFilesDir()/GenshinChat`, dentro del sandbox de la aplicación. No se utiliza almacenamiento compartido ni un proveedor exportado para los chats. Los archivos no tienen cifrado adicional a nivel de aplicación: su confidencialidad depende del sandbox, del sistema/dispositivo y de evitar depuración/root. No se comprobaron permisos POSIX/SELinux en un dispositivo.

Las rutas nativas permiten solo `profile.json`, `settings.json`, `index.json` y archivos UUIDv4 bajo los tres directorios de personajes. Se validan tanto el patrón como la ruta canónica. Las pruebas ejecutaron ese código con entradas `../`, absolutas, codificadas, NUL y un enlace simbólico de escape. Los listados no autorizan por sí solos una lectura arbitraria. No se observó una vía ordinaria de path traversal. La atomicidad real de Android ante corte de energía no se ha probado con el sustituto de `AtomicFile` del harness.

El ejecutor de disco nativo es serial y el repositorio también serializa modificaciones. El chat es autoritativo; el índice es derivado y su fallo no provoca reenvío. Los JSON corruptos se conservan y se rechaza su apertura. Un mensaje pendiente tras reinicio pasa a fallido, sin reenvío automático. La respuesta recibida cuyo guardado falla puede seguir solo en memoria: no hay garantía de supervivencia si después se mata el proceso. Esto se comunica en la UI; la atomicidad de un archivo no constituye una transacción de varios archivos.

Los tests existentes, reejecutados en las 51 pruebas, verifican chats del mismo personaje, alternancia entre personajes y apertura de un chat nuevo después de otro de 200 mensajes. El proveedor utiliza solo `buildContext(chat)`, sin carga de otros historiales ni resumen global. El perfil compartido aporta el nombre de conversación, deliberadamente; no una memoria emocional. El límite de contexto es 24.000 caracteres, con turnos completos recientes. Las personalidades permanentes se envían en `systemInstruction`, separadas de `contents`.

Conexiones esperadas y límites:

| Flujo | Destino/datos | Observación |
| --- | --- | --- |
| Generar respuesta | `https://generativelanguage.googleapis.com/v1/models/gemini-3.8-flash:generateContent` | Google recibe mensaje, contexto reciente, nombre de conversación y configuración de personalidad/modo |
| Comprobar conexión | GET al mismo recurso de modelo, sin `:generateContent` | Envía credencial, no genera texto ni envía historial |
| Enlace pulsado por el usuario | URL HTTP(S) permitida por Markdown, normalmente navegador externo según Capacitor | Puede revelar la URL y sus parámetros al sitio; no es una consulta automática. No hay garantía contra phishing |
| Herramientas de desarrollo | Adoptium/GitHub, Google SDK, npm, Gradle/Maven según operación | Solo preparación/compilación; no necesarias al utilizar el APK |

No se identificaron analítica, publicidad, sincronización, servicios propios ni publicación automática. Fuentes e imágenes de interfaz están empaquetadas localmente. La prueba de contenido malicioso registró cero peticiones remotas. Los recursos locales permiten que la interfaz y el historial funcionen sin servicios externos por diseño; falta el recorrido offline en Android real. Google Search Grounding no está implementado/activado: las solicitudes no contienen herramientas ni fuentes ficticias.

La ausencia de telemetría identificada en este alcance no es una prueba de ausencia de todo tráfico posible del sistema Android o del navegador externo. Los mensajes enviados a Gemini dejan de ser exclusivamente locales y quedan sujetos a las condiciones de Google y del proyecto del usuario.

## G. Seguridad Android, WebView y cadena de suministro

**Manifest real.** `minSdk=24` (Android 7), `targetSdk=36`. Permiso de sistema: INTERNET. Además aparece el permiso propio de nivel `signature` `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, incorporado por AndroidX. No aparecen cámara, micrófono, ubicación, contactos, SMS, llamadas ni permisos de almacenamiento externo.

`MainActivity` está exportada para el launcher; no se encontraron manejadores propios que ejecuten comandos recibidos por intent. `androidx.startup.InitializationProvider` no está exportado. `ProfileInstallReceiver` sí está exportado pero exige `android.permission.DUMP`; no es un receptor abierto a aplicaciones ordinarias sin ese permiso.

**WebView.** Contenido local bajo `https://localhost`, sin `server.url` remoto ni `allowNavigation` externo. `allowMixedContent=false`, file/content access del WebView desactivados, FLAG_SECURE y logs Capacitor desactivados. Se verificó en el código de Capacitor que `Logger` respeta la configuración. No se ejecutó una captura de logcat con datos ficticios: la ausencia de logs con claves es una conclusión estática en ese nivel.

En WebViews compatibles el listener del puente restringe el origen y el marco principal. En versiones antiguas, o ante error de registro, Capacitor recurre a `addJavascriptInterface`, que tiene menos restricciones de origen; por eso importa evitar documentos externos y frames. `frame-src 'none'`, Markdown sin HTML y navegación limitada reducen esa superficie. Los enlaces HTTP(S) se renderizan con `noopener noreferrer`; scripts, SVG/HTML incrustados, `javascript:`, `data:`, `file:` y `content:` no se convierten en enlaces ejecutables. Las imágenes del modelo se convierten en texto. El código Markdown es texto escapado, no ejecutable.

**TLS.** El APK confía en certificados del sistema y prohíbe tráfico claro. No hay trust-all, `HostnameVerifier` permisivo ni CA de la nube incluida en su configuración. No hay pinning; con validación TLS normal no es por sí mismo una vulnerabilidad. Las pruebas del cliente confirmaron que no sustituye los validadores predeterminados; no realizaron un handshake TLS Android real, MITM ni validación dinámica de certificados inválidos. Los errores TLS/IO se traducen a `OFFLINE`, sin desactivar validación.

**Android antiguo.** `minSdk=24` indica instalación permitida, no seguridad ni compatibilidad completa de todos los WebViews de Android 7. Capacitor tiene un mínimo predeterminado muy antiguo y, sin página de error, un WebView no soportado no produce aquí un bloqueo explícito fiable para el usuario. La app usa APIs modernas como `crypto.randomUUID`, `structuredClone` y `.at`. Se recomienda definir/comprobar una versión de WebView compatible y usar un dispositivo con parches vigentes; queda pendiente una matriz real de Android/WebView/teléfono/tablet. No se recomienda introducir secretos en un Android 7 sin mantenimiento solo porque acepte el APK.

**Dependencias.** Versiones principales resueltas: React 19.2.4, Capacitor Android/Core 8.6.0, App 8.1.2, react-markdown 10.1.0, remark-gfm 4.0.1; Vite 8.0.5, Vitest 4.1.12, ESLint 10.14.0. Android: AGP 8.13.0, Gradle 8.14.3, AndroidX Core 1.17.0, WebKit 1.14.0, AppCompat 1.7.1, Cordova framework 14.0.1, Kotlin stdlib 2.0.21. El JSON `org.json:json:20260814` se usa en tests JVM, no como dependencia propia de producción.

El inventario completo está en maven-runtime-inventory.json (`artifacts/security-audit/maven-runtime-inventory.json`). La consulta OSV fue **bloqueada por la política de red, HTTP CONNECT 403**; no se eludió. Una búsqueda puntual en GitHub Advisory Database para `org.apache.cordova:framework` no devolvió resultados; eso no acredita que las 50 coordenadas estén libres de vulnerabilidades. La revisión de CVE de Android/Maven queda incompleta y debe ampliarse con una base accesible. No se subió el APK ni código privado a ningún analizador.

**Scripts del entorno.** `setup_cloud.py` fue inspeccionado y **no se ejecutó**. Descarga Temurin desde la publicación oficial de Adoptium en GitHub y herramientas Android desde `dl.google.com`, por HTTPS. Verifica SHA-256 del JDK contra el checksum descargado del mismo proveedor; el SDK usa el SHA-1 fijo publicado para ese artefacto. Son comprobaciones de integridad, no una cadena independiente de autenticidad: conviene fijar también SHA-256 del SDK y del JDK en configuración revisada. Las herramientas ya existentes se aceptan por presencia de archivos, sin revalidación completa.

El TAR usa `filter='data'`; ZIP utiliza normalización de rutas de Python. Tres pruebas con archivos ficticios rechazaron traversal/enlace absoluto TAR y mantuvieron las entradas ZIP dentro del destino. No se evaluaron bombas de descompresión; el riesgo está limitado por las descargas fijas y comprobaciones, pero no existe una cuota explícita de extracción.

`pnpm install --frozen-lockfile` fija las resoluciones y el lockfile contiene integridad SHA-512. La instalación/compilación sigue ejecutando herramientas de terceros según sus políticas de scripts; no debe recibir secretos innecesarios. Gradle usa repositorios Google/Maven Central y wrapper con SHA-256, pero no hay verificación criptográfica propia de todos los artefactos Maven ni bloqueo completo de dependencias. Es una mejora de cadena de suministro, no evidencia de una descarga alterada.

`android_cloud.environment()` copia **todo** `os.environ` y lo hereda a procesos hijos. No hace un filtrado de secretos. Lee las rutas de certificados de `CODEX_PROXY_CERT`, `NODE_EXTRA_CA_CERTS` o `SSL_CERT_FILE` y la configuración `HTTPS_PROXY`; no necesita una clave Gemini. El estado actual del entorno no declaró secretos ni identidades externas configurados. No se volcaron valores de variables ni archivos personales para la revisión.

La CA de sesión se importa en un truststore local para JVM de compilación. Esto amplía su confianza y permite la inspección TLS prevista por la plataforma; **no** desactiva la validación TLS ni modifica el almacén del dispositivo Android. `changeit` es la contraseña convencional de ese truststore de certificados, no una credencial de API. La elección de la CA por variables presupone confianza en la configuración del entorno.

Las modificaciones previstas por los scripts están en `/workspace/toolchains`, cachés de `/workspace`, dependencias y archivos generados del repositorio; `android_cloud.py` crea `android/local.properties` si falta. Las herramientas invocadas pueden mantener sus propios cachés. Se ejecutó el helper ya inspeccionado para dependencias, tests, lint y compilación de instrumentación. No se ejecutó `setup_cloud.py`, ni comandos Git remotos, Releases, publicación o despliegue. **Ninguno de los dos scripts es necesario para instalar o utilizar el APK.**

## H. Limitaciones y pruebas pendientes

1. **Keystore y almacenamiento Android reales:** cuatro tests instrumentados compilados, cero ejecutados en esta fase. Pendientes IV/cifrado efectivo, manipulación, eliminación, permisos, reinicio, fallo de disco y restauración. El hardware de seguridad del dispositivo no se ha caracterizado.
2. **APK en ejecución:** ADB no lista dispositivos y no hay `/dev/kvm`. La fase anterior documentó arranques por software sin autorización/readiness ADB; no se repitieron esos arranques prolongados ni se desactivaron protecciones para obtener un resultado artificial. No se confirma aquí ausencia de cierres al recorrer la app Android.
3. **Puente/WebView:** se revisó la implementación, pero las pruebas de origen, navegación, rutas especiales y comportamiento de WebViews antiguos deben ejecutarse en Android. Chromium de escritorio no certifica ese comportamiento.
4. **Gemini real:** no hubo API Key, generación facturable ni verificación de restricciones de cuenta/modelo/cuota. El transporte fue simulado. No es un bloqueo para las pruebas locales realizadas.
5. **TLS real y logs:** pendientes pruebas con servidor/certificados ficticios en Android y revisión de logcat. No se declara superada una prueba MITM.
6. **Respaldo OEM:** GC-02 está sustentado por configuración y código AOSP; falta comprobar su resultado en fabricantes/versiones concretos.
7. **Bases de vulnerabilidades:** npm accesible; OSV bloqueado; inventario Maven no completamente contrastado. Tampoco se analizó todo el código de cada biblioteca ni el sistema operativo.
8. **Secretos y artefacto:** búsqueda por formatos conocidos y revisión de flujos, no prueba matemática de ausencia de secretos; no se descompiló y auditó todo DEX. No se evaluaron servicios de Google ni infraestructura pública.

Estas limitaciones impiden dar por cumplidos todos los criterios de aprobación del usuario, aunque las pruebas ejecutadas hayan pasado.

## I. Recomendaciones priorizadas

Se preparó un [plan de correcciones para el siguiente agente](SECURITY_REMEDIATION_PLAN.md), con archivos afectados, orden de trabajo, criterios de cierre y precauciones de firma/datos. Es documentación de trabajo futuro; no se aplicaron sus propuestas.

**Antes de recomendar el APK con una clave personal:**

1. Corregir GC-02 y preparar una variante sin depuración que resuelva GC-01. Revisar el artefacto resultante, su firma y la estrategia para conservar datos si cambia el certificado.
2. Ejecutar los cuatro tests instrumentados con datos ficticios en un emulador/dispositivo confiable; añadir los recorridos de UI, red offline, errores, ausencia de secretos en logcat y borrado/reinicio. No usar la clave personal como instrumento de validación.
3. Completar la evaluación de dependencias Maven/Android con una base de avisos accesible. Resolver cualquier hallazgo alto/crítico relevante antes de continuar.

**Antes de publicar o reutilizar el entorno de desarrollo:**

4. Resolver GC-03 y GC-04 mediante cambios selectivos, revisar el lockfile y repetir auditoría, build y pruebas. El aviso alto mantiene bloqueada la publicación hasta su corrección/verificación.
5. Cuando se autorice GitHub privado, revisar el contenido exacto que se enviará: excluir claves/keystores, `.env`, cachés, datos reales, APK y archivos del entorno según la política acordada. En esta fase no se realizó esa publicación.

**Endurecimiento recomendado:**

- Reducir capacidades del puente (GC-05), limpiar CSP de desarrollo y comprobar navegación/local URLs en Android.
- Permitir borrado/restablecimiento del vault incluso cuando su lectura falla; explicar que borrar no cancela solicitudes ya iniciadas ni revoca en Google.
- Definir versiones Android/WebView soportadas por pruebas, sin equiparar `minSdk` con un dispositivo seguro.
- Fijar hashes SHA-256 de herramientas, verificar artefactos Maven y limitar las variables heredadas por procesos de instalación. Mantener el entorno de compilación sin credenciales personales.
- Considerar bloqueo biométrico y cifrado adicional de chats solo si el modelo de uso lo requiere; no son sustitutos del sandbox ni protegen un proceso comprometido.

## J. Veredicto final

**APTO CON CORRECCIONES PENDIENTES.** La revisión encontró una base razonable y defensas que funcionaron en las pruebas locales. No encontró evidencia de API Keys incrustadas, exfiltración automática, XSS por las respuestas examinadas o mezcla de historiales en las solicitudes probadas.

Sin embargo, **todavía no se recomienda instalar este APK de depuración para guardar la API Key personal**. Primero deben resolverse la configuración del artefacto y de transferencia, completarse la revisión de dependencias pendiente y verificarse las protecciones nativas en Android. Los avisos de desarrollo requieren corrección separada y el de gravedad alta bloquea la publicación hasta nueva verificación.

No se declara la aplicación «100 % segura». Las pruebas aprobadas, las condiciones de los hallazgos y las verificaciones pendientes se mantienen separadas. No se modificó funcionalidad ni diseño, no se ejecutó el instalador y no se publicaron archivos ni se utilizaron claves personales.
