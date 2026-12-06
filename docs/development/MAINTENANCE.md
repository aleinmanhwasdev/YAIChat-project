# Convenciones de mantenimiento

## Ramas y commits

| Tipo | Convención | Uso |
| --- | --- | --- |
| Desarrollo | `feat/<alcance>` y `fix/<alcance>` | Funcionalidades y correcciones acotadas. |
| Documentación | `docs/<alcance>` o `chore/<alcance>` | Documentación y tareas de mantenimiento. |
| Validación | `testing/<alcance>` | Diagnósticos y pruebas independientes. |
| Distribución | `delivery/<versión>` | Binarios autorizados y su lista de hashes cuando se acuerde distribuir mediante Git. |

Usa nombres consistentes y commits descriptivos, por ejemplo `docs: document Alpha 01 validation`. Separa cambios funcionales, actualizaciones documentales y binarios. Conserva las ramas históricas y sus referencias. Verifica el origen y el alcance del diff antes de publicar.

## Versiones y distribución

- Usa SemVer `MAJOR.MINOR.PATCH` y sufijos `-alpha.N`, `-beta.N` o `-rc.N` para versiones futuras aprobadas. El valor registrado en un APK histórico se conserva tal cual, como `2.0.0-alpha.01` de la Alpha 01.
- Usa tags `yaichat-vMAJOR.MINOR.PATCH` con el sufijo correspondiente. El tag apunta al commit de compilación. Registra por separado el `versionName`, el `versionCode`, el ID Android y el certificado público de firma. Para una actualización del mismo paquete, incrementa `versionCode` y verifica la compatibilidad de firma.
- Marca las alphas, betas y candidatas como pre-releases. Antes de publicar verifica el tag, el APK, el hash, el tamaño y las notas. Documenta la etapa, los resultados de pruebas y las limitaciones sin convertir trabajo pendiente en resultados positivos.
- Actualiza el índice de distribución y el changelog con la fuente verificable. Un borrador, un artefacto temporal de CI y una release publicada tienen estados distintos. Si un binario se aloja en una rama de entrega, enlaza su commit sin incorporarlo a ramas de desarrollo. [Índice de APK](../releases/README.md) · [Changelog](../../CHANGELOG.md)

## Informes y pruebas

Para cada informe registra versión, commit, fecha de ejecución, variante, entorno, comandos o suite, resultado y evidencia. Indica si un caso pasó, falló, quedó sin ejecutar o se bloqueó. Distingue compilación, instalación y ejecución, así como pruebas simuladas de pruebas en dispositivo o con servicios reales. Usa datos sintéticos para evidencias compartidas.

Conserva informes históricos en su contexto. Si cambian los resultados, crea un informe nuevo y enlázalo al anterior. Si cambian las rutas, actualiza enlaces y conserva los originales en sus commits. Deja constancia de las evidencias locales que no están incluidas. Elimina de los adjuntos de prueba las credenciales, los chats personales, los identificadores de dispositivo y los logs brutos antes de compartirlos.

## Decisiones pendientes

- Alcance de Alpha 02 y aprobación de los flujos del creador y la interfaz.
- Identidad Android de producción, custodia de la firma y transición desde V1 y desde la Alpha.
- Política de exportación y migración de datos, memoria asistida y uso autorizado de proveedores reales.
- Permisos, responsables, presupuesto y retención para la futura automatización, además de derechos y condiciones de distribución. [Propuesta de automatización](GITHUB_ACTIONS.md) · [Roadmap](../../ROADMAP.md)
