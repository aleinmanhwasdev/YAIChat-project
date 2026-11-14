# Documentación y evidencias

La revisión vigente es **0.0.1-seguridad.3**, `versionCode=3`. El documento principal para su estado de seguridad es [SECURITY_REMEDIATION_RESULTS.md](SECURITY_REMEDIATION_RESULTS.md). La compilación release de referencia está sin firmar y no es instalable. Cinco tests instrumentados de Android y otras verificaciones nativas siguen pendientes.

## Informes preservados

- [SECURITY_AUDIT.md](../SECURITY_AUDIT.md): revisión de fase 2 de `0.0.1-personalidades.2`.
- [SECURITY_REMEDIATION_PLAN.md](SECURITY_REMEDIATION_PLAN.md): propuesta histórica para las correcciones posteriores.
- [SECURITY_REMEDIATION_RESULTS.md](SECURITY_REMEDIATION_RESULTS.md): cambios, comprobaciones y pendientes de fase 3.
- [TESTING.md](../TESTING.md), [SECURITY_NOTES.md](../SECURITY_NOTES.md) y [ENTREGA.md](ENTREGA.md): documentación de fases anteriores. Sus números de versión, restricciones de publicación y resultados deben leerse en su contexto temporal; no sustituyen el estado actual.

La nueva autorización del propietario permite alojar código y el APK de referencia en su repositorio privado. No convierte resultados pendientes en aprobados ni autoriza una firma definitiva, instalación con claves personales, despliegues o distribución pública.

## Artefactos y enlaces locales

Los informes originales se conservan sin alterar resultados. Incluyen referencias a `artifacts/`, rutas `/workspace/...`, ZIP de respaldo, archivos de diagnóstico y capturas del entorno donde se desarrolló la app. Esas referencias describen **evidencias locales que no se incorporan a Git**; por ello algunos enlaces históricos no se abrirán desde GitHub ni desde un clon nuevo.

Se excluyen respaldos completos, logs brutos, datos de dispositivo, cachés y archivos generados. Las pruebas automatizadas y los comandos relevantes sí están disponibles en el código y en los informes. No se afirma que todo resultado histórico se haya repetido durante el alojamiento.

El APK de referencia se identifica mediante su nombre, versión y SHA-256 publicados en el README y las notas de su pre-release. Los recursos de la Release requieren acceso autorizado al repositorio privado. El código también puede descargarse o clonarse desde el repositorio.

## Otros documentos

- [ARCHITECTURE.md](../ARCHITECTURE.md): persistencia y contexto.
- [PERSONALIDADES.md](PERSONALIDADES.md): configuraciones permanentes y separación por chat.
- [PROVIDER.md](PROVIDER.md): Gemini y límites de verificación.
- [ENVIRONMENT.md](ENVIRONMENT.md): información específica del entorno cloud original; no es un requisito para compilar en el equipo del propietario.
- [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md): atribuciones y licencias de recursos.

## Diagnóstico Gemini (rama experimental)

[Informe de diagnóstico](GEMINI_DIAGNOSTICS.md) y [APK independiente, pruebas y límites](../testing/gemini-diagnostics/README.md). Estos resultados locales no sustituyen las verificaciones nativas pendientes ni acreditan una generación REST real.

## Diagnóstico Hydrogen (rama experimental independiente)

[Compatibilidad y resultados](HYDROGEN_DIAGNOSTICS.md) y [APK, identidad, SHA-256 y guía de tablet](../testing/hydrogen-diagnostics/README.md). No se ha comprobado una generación autenticada ni las pruebas instrumentadas Android.
