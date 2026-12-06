# YAIChat V2 · Informe técnico de Fase 2

**Alpha 01 · Your AI Chat · Your AI. Your space.**

> Registro de la implementación y validación iniciales. La distribución posterior se documenta en el [centro de APK](../releases/README.md).

La rama local `feat/yaichat-v2-foundation` parte de `207ed3dcad2e7655f97a9a80a777e3109798d8bd`. Las referencias locales y remotas de V1 se conservaron. Los cambios de esta fase están en la rama de desarrollo.

## Instalación experimental

En la entrega inicial, el APK `YAIChat-V2-Alpha-01.apk` se entregó fuera del repositorio. Pesa 16.710.419 bytes y su SHA-256 es `327b9c2d8baa1e847e6fa68ecda882ded252dc42d82a1733a4ec646946040320`. Etiqueta **YAIChat**, versión `2.0.0-alpha.01`, código `1`, paquete `dev.genshinchat.personal.yai.alpha`. Requiere Android API 24 como mínimo y WebView 111 o posterior. Se firma con la clave debug de compilación, independiente de cualquier decisión de firma de producción. La variante release está deshabilitada en esta rama para evitar que se empaquete V2 con el identificador de V1.

En un dispositivo de pruebas autorizado, comprueba que esté disponible con `adb devices` y ejecuta `adb install YAIChat-V2-Alpha-01.apk`. Abre **YAIChat** desde el lanzador. Android instala la Alpha como aplicación distinta de Genshin Chat. Los datos empiezan vacíos, salvo los tres personajes originales. Inicia el perfil, crea un personaje desde Inicio, añade un recuerdo y abre conversaciones separadas. Ajustes muestra la gestión independiente de claves y modelos. Las integraciones reales requieren una clave personal y aprobación específica para probarla.

Para reproducir la compilación, usa Node 24.22.1, pnpm 11.25.0, JDK 21, SDK/API 36, Gradle wrapper 8.14.3 y Build Tools 35.0.0. Ejecuta los comandos desde la raíz, salvo el wrapper, que se ejecuta bajo `android/`.

```sh
pnpm install --frozen-lockfile
pnpm android:sync
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:assembleDebugAndroidTest :app:lintDebug --max-workers=2
```

La aplicación compilada queda en `android/app/build/outputs/apk/debug/app-debug.apk`. En Cloud, el helper `python scripts/android_cloud.py` admite las mismas tareas y configura JDK, SDK y confianza del proxy de compilación. El requisito de TLS en la aplicación queda separado del proxy de Gradle.

Licencias de los componentes SQLCipher que acompañan esta entrega. [SQLCipher 4.21.0](../../licenses/SQLCipher-4.21.0-LICENSE.txt) · [SQLCipher para Android 4.21.0](../../licenses/SQLCipher-Android-4.21.0-LICENSE.txt)

## Funcionalidad implementada

- Identidad experimental YAIChat. Varesa, Yae Miko y Raiden Shogun conservan sus personalidades, modos y conversaciones independientes.
- Adaptadores con endpoints oficiales para Gemini, Grok y GPT, con verificación por catálogo, generación de texto, streaming y cancelación de la generación. Credenciales independientes y selección local validada contra catálogo.
- Persistencia SQLCipher, perfil y ajustes, transacciones y claves foráneas. CRUD de personajes y recuerdos manuales. Selector oficial de fotos y miniaturas locales cifradas. Importador transaccional de una copia preparada de V1, disponible como componente nativo de pruebas.
- Contexto común y limitado, con personalidad, definición y recuerdos separados del historial. La memoria asistida queda para otra fase.

[Arquitectura multiproveedor y relaciones](../architecture/YAICHAT_V2_ARQUITECTURA.md) · [Esquema relacional SQL](../../android/app/src/main/assets/yaichat/schema-1.sql)

## Evidencia de validación

| Comprobación | Resultado de esta fase |
| --- | --- |
| TypeScript, ESLint y compilación Vite | Aprobados. |
| Vitest y Chromium | 53 pruebas unitarias y 16 de navegador aprobadas. Los recorridos de claves y de proveedor usan mocks. |
| JVM Android y utilidades de V1 | 16 pruebas JVM aprobadas, incluidas 6 de contratos de proveedor y cancelación. El harness histórico aprobó 49 aserciones simuladas. |
| Esquema, importador y entorno | 3 pruebas con el DDL real en SQLite de escritorio, 6 comprobaciones del importador Java real con conexión JDBC temporal y 2 tests con secretos ficticios. El host no prueba Android Keystore ni SQLCipher en Android. |
| Android Lint | 0 errores y 1 aviso de recurso `config.xml` de Capacitor sin uso estático aparente. |
| Ensamblado | Gradle generó APK debug y APK de instrumentación. Firma APK v2, alineación ZIP de 16 KiB y alineación de segmentos ELF verificados para las cuatro ABI. El esquema dentro del APK coincide con la fuente. |
| Android API 35, emulador x86_64 | Se instaló la Alpha y el APK de pruebas. Las 8 pruebas instrumentadas se compilaron, pero el proceso de instrumentación terminó antes de reportar casos. |
| Integraciones externas | Ninguna llamada autenticada a proveedores. Las respuestas, IDs visibles y errores de las pruebas provienen de fixtures. |

El primer intento de Java necesitó declarar AndroidX SQLite en el classpath de compilación y adaptar la firma del manejador de corrupción de SQLCipher. También se corrigió el inicializador de un fixture al usar la firma `JSONException` de Android. Una ejecución de lint coincidió con una nueva sincronización de Capacitor y perdió su archivo `lint-model-metadata.properties`. La compilación secuencial siguiente completó lint. Las comprobaciones finales de compilación se ejecutaron con las soluciones aplicadas.

El entorno no dispone de KVM. El primer arranque por software no completó la inicialización. Una instalación anticipada devolvió `NullPointerException` en `StorageManagerService.allocateBytes` porque `PackageManagerInternal` aún faltaba. Tras completar el arranque con TCG y conservar la autenticación ADB, ambas instalaciones devolvieron `Success`. Las dos ejecuciones instrumentadas devolvieron `INSTRUMENTATION_RESULT: shortMsg=Process crashed.`, sin resultados de casos. ActivityManager registró `failed to complete startup` en ambos intentos y terminó el proceso por ANR. También se observaron timeouts de arranque en servicios del sistema y fallos de Bluetooth. Recompilar los paquetes instalados con ART no resolvió el bloqueo. El arranque manual de la interfaz tampoco quedó confirmado. La ejecución completa de Keystore, SQLCipher, Photo Picker y puente sigue pendiente en un dispositivo de prueba o emulador con aceleración. Para repetir la suite en un destino autorizado, ejecutar `./gradlew :app:connectedDebugAndroidTest` desde `android/`.

## Pendientes, riesgos y aprobaciones

- La migración real necesita autorización para diseñar un exportador en una instalación V1 con firma compatible. La Alpha no inspecciona el sandbox de V1 y no ofrece todavía exportación/importación de datos personales.
- La variante debug es material experimental y no está auditada. Siguen pendientes revisión independiente, comportamiento de transferencia entre fabricantes, cifrado bajo fallos de escritura e instalación y arranque en los dispositivos objetivo. El alcance de GC-05 de V1 conserva el registro de plugins internos de Capacitor, pese a las restricciones de navegación y recursos.
- Las credenciales se introducen en la interfaz y transitan de forma temporal por el puente. Las claves guardadas no salen del almacén nativo. Queda por decidir una captura enteramente nativa y la política de recuperación si se pierde el Keystore.
- Falta confirmar disponibilidad con una cuenta real, cuotas, costes, particularidades de región, límites de contexto y condiciones de tratamiento de datos. Se debe aprobar por separado una prueba autenticada con datos sintéticos. Los modelos de catálogo que carecen de evidencia de compatibilidad se mantienen fuera del selector.
- El editor y el tema visual son provisionales. Quedan para aprobación el rediseño, la memoria asistida, la protección de exportaciones, el identificador de producción y el alcance de licencias y firma en una eventual distribución.
