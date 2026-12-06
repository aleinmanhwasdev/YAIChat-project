# Genshin Chat — Resultados de correcciones de seguridad, fase 3

Fecha: 12 de noviembre de 2026. Versión resultante: **0.0.1-seguridad.3**, `versionCode=3`, paquete `dev.genshinchat.personal`.

Referencias originales, conservadas sin cambios: [auditoría](SECURITY_AUDIT.md), [plan de Astra](SECURITY_REMEDIATION_PLAN.md) y resultados de fase 2 (`../artifacts/security-audit/validation.json`).

## A. Resumen de correcciones y conservación

Se corrigieron localmente las reglas de respaldo y la configuración de compilación, se resolvieron los ocho avisos npm y se redujeron algunas capacidades del WebView. La versión release generada **no permite depuración, está sin firmar y no es instalable**. No se generó una clave de firma definitiva ni se usó la firma debug para ese artefacto.

La fase no autoriza ni acredita todavía el uso de una API Key personal. Quedan por verificar las protecciones nativas en Android y el comportamiento de transferencia/restauración. GC-05 conserva una mitigación parcial.

Antes de los cambios se comprobaron los documentos, ambos APK anteriores, ZIP de fuentes, paquete de evidencias y recursos Figma. Se respaldaron 117 archivos de fuente/documentación y 67 artefactos previos en before-source-and-audit.zip (`../artifacts/security-remediation-r3/before-source-and-audit.zip`); sus hashes están en before-manifest.json (`../artifacts/security-remediation-r3/before-manifest.json`). El repositorio sigue sin commit de referencia, con archivos no rastreados. No se ejecutaron limpiezas ni restablecimientos destructivos.

Se preservaron personajes, paletas, ilustraciones, fuentes, personalidades, nombres, modos y separación de chats. No se modificaron el protocolo Gemini, modelo, cifrado del vault, persistencia JSON ni construcción de contexto. Los cambios visibles se limitan a avisos de seguridad, recuperación de credenciales y una página de compatibilidad.

No se sobrescribieron el informe de Astra ni sus evidencias. No se ejecutó `setup_cloud.py`, no se publicó ningún archivo y no se utilizaron claves reales.

## B. Estado de GC-01 a GC-05

| ID | Estado | Corrección y evidencia | Riesgo residual |
| --- | --- | --- | --- |
| GC-01 | **Corregido y verificado** en la configuración del artefacto | Variante release explícitamente no depurable y sin firma; manifest y configuración Capacitor extraídos del APK | Pendientes firma autorizada, instalación y comprobación de JDWP/run-as en un dispositivo; no es un APK listo para instalar |
| GC-02 | **Corregido, pendiente de prueba en dispositivo** | 9 exclusiones por transporte, 18 en total, comprobadas tanto en fuente como en el XML realmente referenciado por el manifest del APK | Transferencia/restauración de fabricantes y versiones concretas no ejecutada |
| GC-03 | **Corregido y verificado** dentro del alcance de dependencias | Vite 8.0.5 → 8.1.6; avisos actuales consultados; todas las rutas resueltas revisadas y auditoría npm sin avisos | No se ejecutó un exploit Windows/WSL; futuras vulnerabilidades requieren nuevas revisiones |
| GC-04 | **Corregido y verificado** dentro de los consumidores comprobados | Minimatch 10.2.6 → 11.0.1 mediante overrides limitados a tres padres; auditoría, compatibilidad y linter aprobados | Override entre versiones mayores; retirar cuando los padres incorporen oficialmente la corrección y repetir comprobaciones al actualizarlos |
| GC-05 | **Mitigado parcialmente** | Bloqueo de cuatro prefijos virtuales del WebView; CSP de producción sin excepciones WebSocket; pruebas de política y compilación del adaptador | Los métodos explícitos de los plugins internos CapacitorHttp/WebView siguen registrados; verificación del adaptador en Android pendiente |

### GC-01: release sin depuración ni firma automática

Archivo modificado: `android/app/build.gradle`. Se incrementaron versión/código y se fijaron `debuggable false` y `signingConfig null` en `release`. No se activó minificación como sustituto de seguridad. La configuración de Capacitor conserva `loggingBehavior: none`, `webContentsDebuggingEnabled: false` y `allowMixedContent: false`.

Pruebas: build release, Android Lint, pruebas Java release, `aapt` del manifest real, `apksigner` y `zipalign`. El manifest no contiene `android:debuggable`, cuyo valor predeterminado es falso. `apksigner` devuelve `DOES NOT VERIFY / Missing META-INF/MANIFEST.MF`, coherente con el artefacto deliberadamente sin firmar. No se declara aprobada una firma inexistente.

Evidencia: manifest (`../artifacts/security-remediation-r3/release-manifest.txt`), configuración Capacitor (`../artifacts/security-remediation-r3/release-capacitor.json`), firma (`../artifacts/security-remediation-r3/release-signature.txt`), inspección (`../artifacts/security-remediation-r3/release-inspection.json`).

### GC-02: exclusiones explícitas

Archivo modificado: `android/app/src/main/res/xml/data_extraction_rules.xml`. Cada bloque `cloud-backup` y `device-transfer` excluye `root`, `file`, `database`, `sharedpref`, `device_root`, `device_file`, `device_database`, `device_sharedpref` y `external`, con `path="."`. Se contrastaron esos nombres con el analizador AOSP consultado por la auditoría y el SDK aceptó el recurso.

Se mantienen `allowBackup=false`, `fullBackupContent=false` y `noBackupFilesDir` para credenciales. La inspección verifica las referencias del manifest a las reglas correctas, no solamente la existencia de un XML con ese nombre. AGP acorta las rutas de recursos en release: el inspector las resuelve desde la tabla de recursos antes de extraerlas.

Pruebas: compilación/lint e inspección de los 18 `exclude` y sus rutas. XML empaquetado (`../artifacts/security-remediation-r3/release-backup-rules.txt`). **No se ejecutó respaldo, restauración ni transferencia real**, por lo que no se da por verificado el comportamiento de todos los fabricantes.

### GC-03 y GC-04: dependencias de desarrollo

Archivos modificados: `package.json`, `pnpm-lock.yaml`; archivo añadido: `pnpm-workspace.yaml`. No se actualizaron bibliotecas de ejecución de la app ni dependencias Android.

`pnpm dev` y `pnpm preview` escuchan ahora en `127.0.0.1`. Se añadieron `dev:cloud` y `preview:cloud` con escucha en todas las interfaces para vistas remotas que la requieran explícitamente; usarlas solo en el entorno confiable correspondiente. La vista local y Playwright funcionan con el valor predeterminado.

La sección C detalla versiones, motivo de los overrides y comprobaciones. Las fuentes originales de los avisos y resultados antes/después se guardaron en el directorio de fase 3.

### GC-05: reducción acotada de superficie

Archivos añadidos: `WebResourcePolicy.java`, `RestrictedWebViewClient.java`; modificado: `MainActivity.java`, todos bajo `android/app/src/main/java/dev/genshinchat/personal/`.

Se utiliza el punto de extensión público `Bridge.setWebViewClient` y una subclase de `BridgeWebViewClient`. Se devuelven respuestas 403 para los prefijos `/_capacitor_file_`, `/_capacitor_content_`, `/_capacitor_http_interceptor_` y `/_capacitor_https_interceptor_`, antes de que el servidor virtual de Capacitor los procese. Se bloquea también su navegación. El resto conserva el manejo de assets y enlaces externos de Capacitor. La política recibe la ruta decodificada por `Uri.getPath()`.

No se modificó `node_modules`, no se sustituyeron plugins por clases con el mismo identificador y no se eliminaron métodos internos mediante reflexión. Capacitor 8.6.0 registra los plugins internos automáticamente; no se encontró en su configuración declarada un interruptor que elimine todos esos métodos. `CapacitorHttp.enabled=false` controla el parche web y no es un bloqueo de invocaciones explícitas. Su retirada completa queda para una propuesta específica que valore compatibilidad y pruebas Android. Esta fase **no afirma** que el JavaScript de confianza haya perdido todas las capacidades nativas no utilizadas.

Archivos CSP modificados: `index.html`, `vite.config.ts`. El HTML base y el empaquetado usan `connect-src 'self'`; el plugin Vite añade WebSockets locales únicamente cuando sirve desarrollo. No hay `ws://` ni `wss://` en el HTML del APK.

Pruebas: dos tests JVM de política aprobados; aplicación y assets web probados; adaptador Android compilado. Se añadió `WebViewRouteAuditTest`, que probará rutas normales/codificadas con respuesta 403 y un asset permitido con 200, sin archivos privados reales ni destinos remotos. **Está compilado, pero no ejecutado**.

### Mejoras complementarias

- `src/screens/Settings.tsx`: si no puede leerse el estado de la credencial, aparece «Restablecer clave local» y se puede invocar el borrado existente sin borrar chats. La prueba de navegador usa un almacén ficticio corrupto y verifica la conservación exacta de perfil y conversaciones. Se explica que borrar localmente no revoca en Google ni cancela necesariamente una petición ya iniciada. El cifrado y los métodos del vault no cambiaron.
- `capacitor.config.ts`, `vite.config.ts`, `public/unsupported.html`: se fija WebView mínimo 111, salida web `chrome111` y una página local sin JavaScript que solicita actualizar WebView/Chrome. También se evita el acceso a un bridge nulo cuando Capacitor presenta su fallback por ausencia de WebView. La página se probó sin JavaScript; la selección automática en Android y dispositivos Huawei permanece pendiente. Este mínimo expresa compatibilidad técnica, no garantiza que una versión antigua tenga parches de seguridad vigentes.
- `scripts/android_cloud.py`, `scripts/setup_cloud.py`: se filtran variables de credenciales conocidas que no necesitan las herramientas públicas de compilación. La misma selección se aplica a `keytool` y a comandos del instalador. Se preservan proxy, CA y variables de protección de la plataforma. Es una lista de exclusión concreta, **no** un detector de cualquier secreto con nombre arbitrario; se recomienda mantener el entorno sin credenciales personales. Dos tests con valores ficticios verifican el filtrado y la conservación de la configuración de red. El helper funcionó al compilar; el instalador no se ejecutó.

## C. Dependencias, fuentes y cobertura

| Componente | Antes | Después | Comprobación |
| --- | --- | --- | --- |
| Vite | 8.0.5 | **8.1.6**, fijada | GitHub Advisory Database, `pnpm audit`, árbol resuelto, build y navegador |
| Minimatch de ESLint, config-array y typescript-estree | 10.2.6 | **11.0.1**, overrides acotados | Aviso vigente, árbol resuelto, 81 aserciones de compatibilidad y ejecución real de ESLint/TypeScript |
| ESLint / config-array | 10.14.0 / 0.23.5 | Sin cambio | Eran las versiones latest consultadas; aún requieren Minimatch 10 |
| typescript-eslint / typescript-estree | 8.72.2 | Sin cambio | Última versión consultada; aún requiere Minimatch 10 |
| React, Capacitor, Markdown y demás bibliotecas de ejecución | Versiones del lockfile auditado | Sin cambio | Lockfile y regresión |
| Maven de ejecución / AGP / Gradle | 50 coordenadas / 8.13.0 / 8.14.3 | Sin cambio | Inventario release comparado con el revisado |

Los padres actualizados no ofrecían una solución que evitara el rango vulnerable de Minimatch. Se decidió una sustitución explícita, no una actualización indiscriminada: solamente `eslint>minimatch`, `@eslint/config-array>minimatch` y `@typescript-eslint/typescript-estree>minimatch` apuntan a 11.0.1. Sus APIs consumidas (`minimatch`, `Minimatch`, `match`, `set`) y opciones habituales se comprobaron con globstar, dotfiles, negación, extglob, clases, brace expansion, nocase y rutas Windows simuladas. ESLint y TypeScript ejecutaron además sus consumidores reales. No se ejecutó una carga de denegación de servicio ni una sesión Windows nativa.

Los cambios transitivos de compilación, como Rolldown/OXC, proceden de la versión Vite elegida y se registran en el lockfile. No se incorporó un servicio externo ni una dependencia de ejecución para resolver estos avisos.

Resultado npm: **antes 8 avisos — 1 alto, 6 moderados, 1 bajo; después 0**. No se añadieron excepciones ni avisos ignorados. El árbol resuelve Vite 8.1.6 y los consumidores afectados a Minimatch 11.0.1; no quedan Vite 8.0.5 ni Minimatch 10 en el lockfile. Una instalación con `--frozen-lockfile --ignore-scripts` terminó correctamente.

Fuentes vigentes consultadas el 12/11/2026:

- [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm), aviso alto de Windows, y [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22), rutas de Vite: incluyen 8.1.6 como parche de la rama relevante.
- [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249): rango Minimatch `>=7.0.0 <11.0.1`; versión corregida 11.0.1.
- Registro npm para metadatos de las versiones y la auditoría completa tras instalar. Estos resultados no acreditan ausencia de vulnerabilidades futuras o no publicadas.

### Dependencias Android/Maven

Se consultó GitHub Advisory Database mediante búsquedas `ecosystem:maven affects:<grupo:artefacto>` para las **50 coordenadas de ejecución y AGP**. Se enviaron exclusivamente nombres de paquetes públicos; no se subieron APK, código, chats ni secretos. El inventario release generado por Gradle coincide con las 50 coordenadas de la fase anterior.

Se obtuvieron respuestas válidas para las 51 búsquedas: 50 sin resultados y una —Kotlin stdlib— con dos avisos. Se revisaron manualmente los rangos:

| Aviso | Rango afectado | Versión instalada | Resultado |
| --- | --- | --- | --- |
| [GHSA-cqj8-47ch-rvvq](https://github.com/advisories/GHSA-cqj8-47ch-rvvq) | Kotlin stdlib ≤1.4.20; parche 1.4.21 | 2.0.21 | Fuera del rango afectado |
| [GHSA-2qp4-g3q3-f92w](https://github.com/advisories/GHSA-2qp4-g3q3-f92w) | Kotlin stdlib ≤1.5.32; parche 1.6.0 | 2.0.21 | Fuera del rango afectado |

No se identificaron avisos aplicables a las versiones examinadas en **esa base y esas búsquedas**. Esto completa una revisión puntual con una fuente accesible, pero no es un análisis exhaustivo de todas las bases o del código transitivo. OSV volvió a responder CONNECT HTTP 403; no se eludió el bloqueo. Queda recomendada una segunda revisión con OSV/NVD u otra base disponible antes de la aprobación definitiva.

Evidencia: resultados y evaluación (`../artifacts/security-remediation-r3/maven-ghsa-results.json`), inventario release (`../artifacts/security-remediation-r3/maven-release-runtime-inventory.json`), páginas guardadas en `artifacts/security-remediation-r3/maven-ghsa/` y respuesta de red OSV. La cobertura no incluye todos los CVE de JDK, sistema Android ni todas las herramientas del sistema operativo.

## D. Pruebas ejecutadas y resultados

| Comando | Resultado de esta fase | Alcance |
| --- | --- | --- |
| `pnpm audit --json` | 0 avisos tras corregir | Registro npm, árbol de producción y desarrollo |
| `pnpm typecheck` | Aprobado | TypeScript |
| `pnpm lint` | Aprobado | ESLint con los consumidores reales de Minimatch |
| `pnpm test` | **51 aprobadas** | Chats, aislamiento, personalidades, errores, repositorio y Markdown |
| `node tests/security/minimatch_compat.mjs` | **81 aserciones aprobadas** | APIs/opciones en los tres consumidores; Windows simulado, no SO Windows real |
| `python tests/security/test_build_environment.py` | **2 tests aprobados** | Variables ficticias; conservación de proxy/CA/guardas |
| `pnpm exec playwright test --reporter=list --output=artifacts/security-remediation-r3/playwright-results` | **14 aprobadas** | 10 flujos originales, 2 de auditoría y 2 de esta fase; anchos 360/390/600/840 px |
| `pnpm build`; `pnpm exec cap sync android` | Aprobados | Bundle Vite y copia de recursos Android |
| `python scripts/android_cloud.py :app:assembleRelease :app:lintRelease :app:testReleaseUnitTest :app:assembleDebugAndroidTest` | **BUILD SUCCESSFUL**; **10 tests Java aprobados**, lint 0 errores/1 aviso | Release no depurable y pruebas instrumentadas compiladas |
| `python tests/security/run_native_harness.py` | **49 aserciones aprobadas** | Cliente/protocolo/rutas originales con HTTPS, vault y AtomicFile simulados; no Keystore real |
| `python tests/security/inspect_release.py <APK> <directorio>` | Aprobado | ZIP, manifest, permisos, XML referenciados, configuración, 28 recursos web idénticos a dist, CSP, patrones de secretos, firma y alineación |
| `pnpm install --frozen-lockfile --ignore-scripts ...` | Aprobado | Consistencia entre manifiesto, overrides y lockfile |
| Gradle `:app:dependencies --configuration releaseRuntimeClasspath` | Aprobado | 50 coordenadas, iguales al inventario revisado |
| `adb devices -l` / comprobación KVM | Ningún dispositivo; KVM ausente | **No se ejecutaron tests Android instrumentados** |

La inspección inicial requirió ajustar la herramienta a dos detalles del empaquetado release: rutas XML optimizadas y dos archivos Cordova vacíos generados por Capacitor. No se cambiaron recursos de la app para hacer pasar esas comprobaciones. El inspector exige que esos dos archivos estén vacíos y que los demás assets coincidan con `dist`.

El aviso de lint restante es el recurso Capacitor `res/xml/config.xml` aparentemente no utilizado. No es un error de seguridad y no se suprimió globalmente. Gradle también informa de APIs de plugins obsoletas para una futura migración a Gradle 9; no se migró de versión en esta fase.

Las 3 comprobaciones de extracción de archivos de la auditoría **no se repitieron**: no cambió la extracción ni se ejecutó el instalador. Se conservan como evidencia histórica, separadas de las pruebas nuevas.

Logs y resultados estructurados: directorio de fase 3 (`../artifacts/security-remediation-r3/`). Las pruebas de credenciales del navegador y del harness siguen siendo simulaciones; no se cuentan como ejecución de Android Keystore.

## E. APK, firma e instalación

- Ruta: genshin-chat-0.0.1-seguridad.3-release-unsigned.apk (`../artifacts/security-remediation-r3/genshin-chat-0.0.1-seguridad.3-release-unsigned.apk`).
- Tamaño: **7.716.150 bytes**.
- SHA-256: `c61ab1e1dd83298b1325932bddbf2a5cae62486913f851ec8ea7b353dbba3f21`.
- Tipo: **release**, sin depuración nativa ni del WebView; firma: **ninguna**.
- Estado: **no instalable** hasta firmarse correctamente. No es una distribución aprobada ni un reemplazo instalable del APK debug previo.
- Permisos: INTERNET y el permiso propio de nivel signature de AndroidX; no se añadieron permisos sensibles.

Los dos APK previos permanecen intactos. Tampoco se reemplazó el ZIP auditado. Se entrega un ZIP de fuentes nuevo (`../artifacts/security-remediation-r3/genshin-chat-0.0.1-seguridad.3-source.zip`) para esta revisión en el mismo directorio de fase 3.

### Decisión de firma pendiente

Para convertir el artefacto en instalable, el usuario deberá decidir si utilizará una clave de distribución que ya controle o si autorizará crear una nueva y conservarla a largo plazo. No es necesario proporcionar contraseñas ni la clave privada en el chat. Este informe ofrece el procedimiento futuro; no se ejecutó durante esta fase.

Una clave de distribución distinta de la firma debug anterior **no permite actualizar normalmente esa instalación conservando sus datos**. No desinstalar la app anterior ni borrar sus datos por rutina: los chats locales se perderían y la credencial del Keystore no es exportable por diseño. Antes de una transición real debe acordarse cómo conservar los historiales y qué instalación se utilizará para las pruebas.

Ejemplo para que el propietario genere su clave en su propio Windows, **después de autorizar esa decisión**, en PowerShell con JDK instalado:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\GenshinChat-signing"
keytool -genkeypair -keystore "$env:USERPROFILE\GenshinChat-signing\genshinchat-release.p12" -storetype PKCS12 -alias genshinchat -keyalg RSA -keysize 3072 -validity 10000
```

La herramienta solicita la contraseña interactivamente. Elegir una contraseña fuerte, conservarla en un gestor y respaldar el archivo cifrado fuera del repositorio y de esta sesión. Usar datos de titular apropiados: el certificado de firma es público, aunque la clave privada no lo sea. No pasar contraseñas en argumentos ni escribirlas en Gradle.

Con Android SDK Build Tools instalado y el APK descargado, un ejemplo futuro de firma local es:

```powershell
$buildTools = "$env:LOCALAPPDATA\Android\Sdk\build-tools\36.0.0"
& "$buildTools\apksigner.bat" sign --ks "$env:USERPROFILE\GenshinChat-signing\genshinchat-release.p12" --ks-key-alias genshinchat --out "genshin-chat-0.0.1-seguridad.3-release-signed.apk" "genshin-chat-0.0.1-seguridad.3-release-unsigned.apk"
& "$buildTools\apksigner.bat" verify --verbose --print-certs "genshin-chat-0.0.1-seguridad.3-release-signed.apk"
```

No modificar el APK después de firmarlo. El artefacto unsigned ya superó la comprobación de alineación. Revisar otra vez firma, manifest y hash del archivo firmado antes de instalarlo. La autorización de firma/instalación y la aprobación de seguridad siguen siendo pasos posteriores.

## F. Compatibilidad comprobada

Se compiló con JDK 21, SDK/target 36 y minSdk 24. La configuración requiere Android System WebView 111 o posterior. Los flujos web se ejecutaron en Chromium Linux, con tamaños de teléfono/tablet de 360, 390, 600 y 840 px, incluidos nombres, creación/renombrado/borrado de chats, persistencia y Markdown. La página de compatibilidad se probó con JavaScript deshabilitado y sin peticiones remotas.

**No se ejecutó el APK en un teléfono, tablet ni emulador en esta fase.** No se certifican Android 7, Huawei ni combinaciones OEM concretas por haber compilado. Mantener Android y WebView con parches vigentes; `minSdk` y el mínimo técnico del navegador no son una garantía de mantenimiento de seguridad.

## G. Pruebas nativas pendientes e instrucciones de ejecución posterior

Hay **5 tests instrumentados compilados y pendientes**: los cuatro originales (`CredentialVaultTest`, `CredentialLifecycleAuditTest`, `PrivateStorageTest`, `BridgeIntegrationTest`) y el nuevo `WebViewRouteAuditTest`.

ADB volvió a mostrar una lista vacía y no hay `/dev/kvm`. No se reiniciaron indefinidamente los emuladores por software que ya fallaron antes, ni se desactivó autenticación ADB o protecciones Android. Se guardó el estado en los resultados de esta fase.

Para una sesión posterior autorizada, usar preferiblemente un emulador limpio o dispositivo de prueba confiable, sin datos/credenciales personales. Autorizar normalmente su conexión ADB y confirmar que `adb devices -l` lo muestra como `device`.

En Windows con Node/pnpm, JDK 21 y Android SDK configurados, desde el proyecto:

```powershell
pnpm install --frozen-lockfile
pnpm android:sync
Set-Location android
.\gradlew.bat :app:assembleDebug :app:assembleDebugAndroidTest :app:connectedDebugAndroidTest
```

El último comando **instala y ejecuta** la variante debug de pruebas. No usarlo sobre una instalación personal sin revisar firmas y datos. La firma debug es apropiada para esta variante de instrumentación; no sustituye la firma de distribución del release entregado. En la nube, con un dispositivo de pruebas realmente disponible, el equivalente es `python scripts/android_cloud.py :app:assembleDebug :app:assembleDebugAndroidTest :app:connectedDebugAndroidTest`.

Resultados esperados: cinco tests ejecutados, cero fallos/omisiones y XML/HTML de instrumentación conservados. Los cuatro originales prueban cifrado, IV, reemplazo, manipulación GCM, borrado, persistencia y puente con datos ficticios; el quinto comprueba el bloqueo de rutas, incluida una ruta codificada. Investigar cualquier fallo: no modificar protecciones para convertirlo en éxito.

Además, deben comprobarse arranque sin cierres, modo offline e historiales, recuperación del vault corrupto, navegación externa, red/TLS con fixtures locales y ausencia de secretos ficticios en logcat. Capturar únicamente logs del proceso en un dispositivo de pruebas; no cargar logs personales a servicios externos. Ejecutar respaldo/restauración y transferencia con marcadores ficticios en los dominios usados, registrando versión de Android y fabricante.

La variante release firmada deberá tener su propio recorrido de humo: la instrumentación debug no demuestra por sí sola el comportamiento de release ni la ausencia de acceso JDWP/run-as.

## H. Riesgos residuales y estado para uso personal

No se recomienda todavía introducir una clave real. Los principales pendientes son ejecución Android real, pruebas de transferencia/restauración, firma/instalación autorizadas y revisión final de la mitigación parcial GC-05. La consulta Maven cubrió la base accesible, pero OSV sigue bloqueado y pueden existir avisos no indexados allí.

La API Key existe transitoriamente en el campo JavaScript al introducirla y en memoria nativa al usarla. Eliminarla localmente no revoca en Google ni cancela una petición ya iniciada. Los dispositivos comprometidos, con root o sin parches conservan riesgos. Los chats dependen del sandbox/sistema y no tienen cifrado adicional propio. El filtro de variables de construcción no reconoce secretos arbitrarios y no sustituye un entorno sin credenciales personales.

No se agregaron proveedores, búsquedas, memoria compartida, telemetría ni llamadas reales a Gemini. Los cambios no constituyen una aprobación automática porque hayan pasado las pruebas funcionales.

## I. Preparación para verificación final independiente

El auditor deberá revisar el diff frente a la copia local, confirmar la integridad de los originales y contrastar los estados de la tabla B con los resultados reales. En particular:

1. Revalidar el APK firmado que vaya a instalarse: versión, permisos, no depuración, políticas TLS/respaldo, CSP, firma y hash. El unsigned de esta entrega no puede usarse como evidencia de una firma futura.
2. Ejecutar las cinco pruebas instrumentadas y los recorridos adicionales, incluyendo Keystore real, logcat, enlaces externos y aislamiento de archivos/contexto.
3. Probar transferencia/restauración; documentar OEM/versiones y no generalizar desde una única combinación.
4. Revisar que los overrides solo afectan a los consumidores indicados y repetir auditoría/compatibilidad ante cualquier nueva actualización. Confirmar en Windows los aspectos de desarrollo que Linux solo simula.
5. Evaluar los métodos Capacitor que siguen disponibles y decidir si la mitigación parcial es suficiente para el modelo de uso o requiere una propuesta posterior.
6. Repetir consulta de avisos con fuentes actualizadas, ampliar cobertura cuando sea posible y registrar cualquier excepción justificada por alcance, sin ocultar avisos.

Estado de entrega: **correcciones locales verificadas en el alcance indicado, con verificación nativa y decisión de firma pendientes; sin autorización de publicación ni de uso de API Key personal**.
