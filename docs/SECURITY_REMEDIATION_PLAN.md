# Entrega al agente de correcciones — Fase posterior a la auditoría

Estado: **propuestas pendientes de autorización; ninguna corrección aplicada**.

Informe principal: [SECURITY_AUDIT.md](../SECURITY_AUDIT.md). Evidencias: [validation.json](../artifacts/security-audit/validation.json). Versión revisada: `0.0.1-personalidades.2`, código Android 2.

## Condiciones para continuar

- Esperar las instrucciones del usuario que autoricen las correcciones. Este documento describe trabajo futuro; no autoriza publicación, despliegues ni uso de credenciales personales.
- Conservar ambos APK, los ZIP de fuentes, los resultados de auditoría y los archivos del usuario. La aplicación está en un repositorio sin commit de referencia y sus archivos aparecen como no rastreados; no ejecutar limpiezas basadas en ese estado.
- Usar [source-baseline.json](../artifacts/security-audit/source-baseline.json) y el ZIP de fuentes de personalidades como referencias. El cierre de la auditoría comprobó que los 107 archivos existentes seguían intactos.
- Mantener el diseño, personalidades, modelo de chats y aislamiento. No reconstruir la app ni actualizar todas las dependencias por conveniencia.
- No ejecutar `setup_cloud.py` por rutina. El entorno ya dispone de herramientas; inspeccionar sus operaciones si alguna instalación llegara a ser necesaria.

## 1. GC-02: completar exclusiones de datos

Archivo: `android/app/src/main/res/xml/data_extraction_rules.xml`.

Propuesta: conservar `root` y añadir exclusiones explícitas de `file`, `database`, `sharedpref`, sus equivalentes `device_*` y `external`, con `path="."`, en los bloques de nube y transferencia. Confirmar sintaxis y dominios admitidos por el SDK. Conservar `allowBackup=false`, `fullBackupContent=false` y almacenamiento de credenciales en `noBackupFilesDir`.

Criterios de cierre:

- El XML extraído del APK contiene las exclusiones esperadas; no basta con revisar el archivo fuente.
- Datos ficticios sembrados en los dominios usados no reaparecen tras respaldo/restauración o transferencia en dispositivos de prueba.
- El arranque sin credencial es correcto y no intenta recuperar una clave en texto plano.
- Registrar versión de Android, fabricante y transporte probados. La prueba de un fabricante no acredita a todos.

## 2. GC-03 y GC-04: actualizar herramientas de forma selectiva

Archivos: `package.json` y `pnpm-lock.yaml`.

Vite actual: 8.0.5. Consultar otra vez los avisos antes de elegir versión. Los avisos guardados indican 8.1.6 como corregida en esa rama; otras ramas tienen sus propios parches (por ejemplo 8.2.4 y 8.3.3 en el aviso de rutas). Evitar asumir que cualquier versión mayor es segura.

Minimatch actual afectado: 10.2.6, transitivo del linter. La base consultada señala 11.0.1 como corregida. Preferir actualizar paquetes padres compatibles. Si se propone un override entre versiones mayores, justificarlo y probarlo expresamente.

Criterios de cierre:

- `pnpm audit --json` no conserva los avisos aplicables y se revisan los nuevos avisos que pudiera devolver. Guardar salida y fecha; no ocultarlos con excepciones globales.
- Verificar que todas las rutas transitivas usan versiones corregidas; ejecutar typecheck, lint, pruebas y build.
- Valorar que `dev` escuche solo loopback por defecto, manteniendo una opción explícita para vistas remotas si se necesita.
- Distinguir riesgo Windows/WSL del Linux utilizado y del APK. El aviso alto bloquea publicación hasta corregirlo y verificarlo; no se ha demostrado ese exploit en Android.

## 3. GC-01: preparar un artefacto sin depuración

Archivos/componentes: Gradle de Android, configuración de Capacitor y proceso de firma.

Propuesta: preparar y comprobar la variante release con `debuggable=false`, sin logs ni DevTools y con las políticas de red/respaldo corregidas. No añadir contraseñas o claves de firma a archivos versionados, argumentos visibles ni al informe. La auditoría no autoriza utilizar una identidad de firma personal.

Criterios de cierre:

- `aapt dump xmltree` del nuevo APK confirma ausencia de depuración y permisos inesperados.
- `apksigner verify --verbose --print-certs` valida el artefacto y documenta únicamente información pública de firma.
- Confirmar en dispositivo que las vías habituales de depuración de una app debug no están disponibles.
- Documentar si la firma cambia. Android no permite actualizar normalmente una app firmada con otra clave: no indicar al usuario que desinstale sin advertir que puede perder chats y credenciales.
- Minificación no es un sustituto de estos controles; probar cuidadosamente si se activa con Capacitor/reflexión.

## 4. Completar verificaciones nativas y dependencias Android

Ya existen cuatro pruebas instrumentadas compiladas:

- `CredentialVaultTest`: cifrado sin texto plano e IV distinto.
- `CredentialLifecycleAuditTest`: reemplazo, manipulación GCM, borrado y conservación de chats con alias aislado.
- `PrivateStorageTest`: escritura/lectura y traversal.
- `BridgeIntegrationTest`: puente y archivos dentro del WebView empaquetado.

Ejecutarlas cuando haya un dispositivo autorizado y disponible. No confundir `assembleDebugAndroidTest` con ejecución de pruebas. No desactivar autenticación ADB ni protecciones de Android para lograr un resultado.

Añadir/verificar recorridos con datos ficticios: reinicio, almacenamiento lleno, error de credenciales, timeout/cuota, ausencia de claves en logcat, navegación externa, funcionamiento offline y solicitudes simultáneas. Para TLS, usar certificados/servidores de prueba en una variante de test; nunca introducir validadores permisivos en producción. El harness JVM existente no valida un handshake TLS Android real.

Completar escaneo de las 50 coordenadas en [maven-runtime-inventory.json](../artifacts/security-audit/maven-runtime-inventory.json) y herramientas de construcción con una base accesible. OSV devolvió CONNECT 403; no se obtuvo un resultado limpio. No subir APK, código, historiales ni secretos a analizadores externos.

## 5. GC-05 y mejoras acotadas

Evaluar controles compatibles de Capacitor para restringir métodos/plugins no usados y rutas `/_capacitor_file_` y `/_capacitor_content_`. `CapacitorHttp.enabled=false` no es por sí solo una prohibición de invocaciones explícitas al plugin. No aplicar parches manuales permanentes a `node_modules`.

Probar la restricción desde un documento local de test y desde orígenes externos, incluyendo la alternativa antigua de `JavascriptInterface`. Mantener operativos el puente propio, los archivos permitidos y los enlaces externos legítimos. No se encontró XSS; este trabajo es de endurecimiento.

Otras mejoras independientes para proponer según alcance autorizado:

- Quitar las excepciones WebSocket de desarrollo del CSP empaquetado.
- Permitir restablecer el vault cuando `keyStatus` falla por corrupción; conservar historiales.
- Explicar que eliminar la clave no revoca Google ni cancela solicitudes que ya capturaron la credencial.
- Establecer una versión mínima de WebView comprobada y una experiencia clara para versiones incompatibles.
- Fijar SHA-256 de herramientas y revisar verificación de dependencias Gradle; limitar variables de entorno heredadas por procesos de instalación.

## Resultados que deben preservarse, sin repetirlos por rutina

La auditoría completó 51 pruebas Vitest, 2 pruebas nuevas de navegador, 8 pruebas Java, 49 aserciones del harness y 3 verificaciones de extracción. Typecheck y ESLint aprobaron. Android Lint: 0 errores y 1 aviso de recurso Capacitor aparentemente no usado.

Repetir las comprobaciones afectadas por cada corrección; ampliar solo por un cambio, fallo o riesgo concreto. Mantener las pruebas Android y el escaneo Maven como pendientes hasta disponer de resultados reales. Al cerrar cada hallazgo, registrar cambios, comandos, evidencia, alcance y riesgos residuales, y revisar el nuevo APK, no solamente el código fuente.

No cerrar GC-01/GC-02 solo porque compile; no cerrar GC-03/GC-04 solo porque cambie el número de versión; no convertir mocks en evidencia de Keystore real. La publicación y el uso de la API Key personal requieren una decisión posterior basada en esa verificación.
