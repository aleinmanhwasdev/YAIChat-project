# Hoja de ruta de YAIChat V2

Los estados reflejan la evidencia disponible. La tabla registra hitos y criterios de cierre, sin fechas comprometidas.

| Hito | Estado | Avance y condición de cierre |
| --- | --- | --- |
| Fase 1 · Investigación y diagnóstico | Completado | Diagnóstico de V1, viabilidad de Gemini, Grok y GPT y propuestas iniciales de persistencia, migración y seguridad. [Informe de Fase 1](docs/development/YAICHAT_V2_FASE_1.md) |
| Fase 2 · Arquitectura y fundamentos | Implementado | Adaptadores, almacenamiento, personajes e importador V1 implementados en `720f717`. Los pendientes de dispositivo están registrados en Alpha 01. [Informe de Fase 2](docs/development/YAICHAT_V2_FASE_2.md) |
| Alpha 01 · Validación en Android | En progreso | APK original entregada y pruebas del usuario en curso. Emulador con instalación exitosa. Quedan por verificar arranque, instrumentación y recorridos nativos en un destino de prueba. [Resultados](docs/testing/README.md) |
| Alpha 01 · Publicación del adjunto mediante la integración de Cloud | Bloqueado | El servidor de carga rechazó la autenticación con HTTP 401. La APK está disponible en Git y el borrador admite completar la publicación manualmente. [Centro de APK](docs/releases/README.md) |
| Alpha 02 · Interfaz y evolución del creador de personajes | Planificado | Definir y aprobar la interfaz y los flujos del creador antes de implementar cambios. |
| Alpha 03 · Memoria asistida y optimización de contexto | Planificado | Definir cuándo se sugiere un recuerdo, qué se comparte con un proveedor y cómo se autoriza el envío. Medir contexto y latencia. |
| Beta · Integración y estabilización | Pendiente | Validar recorridos completos en Android, uso autorizado con datos sintéticos, migración y actualización conservando datos. |
| Release Candidate · Auditoría independiente | Pendiente | Auditar el código, la configuración, las dependencias y el binario firmado de una revisión identificada. Registrar hallazgos y verificaciones de cierre. |
| YAIChat V2.0 · Versión estable | Pendiente | Publicar `2.0.0` después de cerrar las condiciones de auditoría, validación en Android, firma y derechos de distribución. |

La firma, el identificador de producción, la política de distribución y la automatización requieren decisiones del propietario antes de aplicar cambios. [Convenciones de mantenimiento](docs/development/MAINTENANCE.md) · [Propuesta de automatización](docs/development/GITHUB_ACTIONS.md)
