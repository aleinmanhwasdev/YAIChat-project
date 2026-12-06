# Propuesta de automatización para futuras APK

GitHub Actions es viable para compilar y comprobar una APK desde un commit identificado, generar su SHA-256 y entregar un artefacto privado. La publicación requiere una etapa aprobada y una variante autorizada para distribución. Alpha 01 corresponde a la compilación original y conserva su canal de entrega. Esta propuesta no contiene workflows activos.

## Etapas y permisos

| Etapa | Requisitos | Acceso |
| --- | --- | --- |
| Validación y compilación | Runner Linux, Node y pnpm fijados por el repositorio, JDK 21, SDK 36, Build Tools 35.0.0 y Gradle wrapper 8.14.3. Instalación con lockfile congelado, typecheck, lint, Vitest, Chromium, JVM, lint Android y comprobación de esquema e importador. | `contents: read`. Usar fixtures y permisos de solo lectura para validaciones de cambios. [Herramientas y comandos de Fase 2](YAICHAT_V2_FASE_2.md#instalación-experimental) |
| Validación Android | Emulador acelerado o equipo de prueba autorizado con arranque verificado. Conservar reportes de instrumentación separados de los resultados de compilación. | Runner autorizado y aislado con datos sintéticos. Sin credenciales de proveedores en los jobs de integración continua. |
| Artefactos privados | Registrar commit, variante, tamaño, ID, versión, huella del certificado y SHA-256 del APK final. Subir APK y manifiesto de hashes como artefactos de la ejecución con retención definida. | Acceso de lectura al repositorio para descargar, sujeto a reglas de la organización y retención. Los artefactos de ejecución pueden caducar y se descargan empaquetados. |
| Firma y pre-release | Recuperar exactamente la APK comprobada o firmar una variante aprobada y verificar el binario final. Editar el borrador autorizado y comprobar tag, adjunto y hash tras la carga. | Job independiente y aprobado, con `contents: write` para gestionar la release con `GITHUB_TOKEN`, según las reglas del repositorio. Los demás jobs mantienen `contents: read`. |

Fija acciones de terceros a SHA completos y revisa actualizaciones. Ejecuta la firma y la publicación únicamente desde refs aprobadas. Los jobs que ejecutan cambios de pull requests no reciben credenciales de firma o publicación. El acceso al endpoint de carga debe comprobarse en el runner antes de depender de él. El `HTTP 401` observado pertenece a la integración de Cloud para Alpha 01. [Permisos de `GITHUB_TOKEN`](https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication) · [Artefactos de workflows](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts)

## Firma y continuidad de datos

Android exige un identificador de paquete compatible y un firmante aceptado para instalar una actualización, además de un `versionCode` adecuado. Las claves debug pueden cambiar entre runners. Para una entrega que permita actualizaciones, acuerda una firma dedicada y registra la huella del certificado público. Valida una instalación seguida de una actualización sobre datos sintéticos y comprueba la conservación de datos. Un cambio de identificador crea otra aplicación y otro sandbox. La Alpha actual utiliza el identificador experimental y una firma debug.

Como primera opción, el propietario puede firmar fuera de CI con custodia restringida y respaldo cifrado de la clave. Si autoriza la firma en CI, usa un entorno protegido con aprobaciones y secretos separados para el almacén y sus contraseñas. Limita su exposición al job autorizado, elimina archivos temporales y evita claves, materiales de firma y contraseñas en Git, caches, artefactos o logs. Un almacén codificado en Base64 sigue siendo material secreto. Documenta procedimientos de recuperación y eventual rotación antes de distribuir una versión actualizable. [Firma de Android](https://developer.android.com/studio/publish/app-signing)

## Capacidad y costos

Antes de activar la automatización, revisa el plan del repositorio, minutos incluidos, uso estimado, almacenamiento de artefactos y caches y disponibilidad de protecciones para entornos privados. La consulta de la política de Actions de este repositorio devolvió `HTTP 403: Resource not accessible by integration`. La configuración efectiva queda por comprobar con un administrador. Compilación, Chromium, Gradle y emulación consumen tiempo de runner. La aceleración puede requerir otro tipo de runner o infraestructura propia. Limita retención y concurrencia y mide el costo de una ejecución real antes de fijar presupuesto. Un runner propio añade mantenimiento, aislamiento y operación del equipo.

Quedan por aprobar el tipo de runner, el presupuesto, la política de retención, los responsables de aprobar publicaciones y la custodia de la firma. Las condiciones y precios dependen del plan y de la configuración de la organización. [Facturación de GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
