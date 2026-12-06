# Seguridad y privacidad de Alpha 01

| Área | Controles y alcance documentado |
| --- | --- |
| Datos en reposo | Base local cifrada con SQLCipher. Llave de base y credenciales independientes protegidas con Android Keystore. Las fotos se validan y recodifican antes de guardarse como miniaturas. |
| Red y contexto | Adaptadores HTTPS nativos para los tres proveedores. Las solicitudes de generación incluyen el texto y el contexto seleccionados para el proveedor elegido. Los catálogos y la generación prescinden de las fotos. |
| Superficie Android | La configuración excluye dominios de respaldo y transferencia y restringe navegación y recursos WebView. Las comprobaciones de esos controles en un dispositivo siguen pendientes. |
| Credenciales | La clave se mantiene en el almacén nativo después de guardarla. Durante la entrada se maneja transitoriamente en la interfaz y el puente. Las pruebas de integración usaron simulaciones. |
| Distribución | La APK Alpha 01 tiene firma de depuración. Se entrega para validación con datos de prueba. La variante estable y su firma requieren una revisión independiente. |

[Arquitectura](../architecture/YAICHAT_V2_ARQUITECTURA.md) · [Pruebas y límites](../testing/README.md) · [Configuración de respaldo](../../android/app/src/main/res/xml/data_extraction_rules.xml) · [Configuración de red](../../android/app/src/main/res/xml/network_security_config.xml)

## Antecedentes y preparación de auditoría

La auditoría original examinó Genshin Chat `0.0.1-personalidades.2` y el informe de remediación evaluó `0.0.1-seguridad.3` con un alcance distinto. Ambos informes conservan sus hallazgos, pendientes y veredictos. La auditoría de YAIChat V2 está prevista para el Release Candidate. [Auditoría V1](../legacy/genshin-chat-v1/SECURITY_AUDIT.md) · [Plan de corrección](../legacy/genshin-chat-v1/SECURITY_REMEDIATION_PLAN.md) · [Resultados](../legacy/genshin-chat-v1/SECURITY_REMEDIATION_RESULTS.md) · [Roadmap](../../ROADMAP.md)

Para la revisión de V2, vincula commit, binario, firma, hash y resultados por plataforma. Registra pruebas de Keystore, SQLCipher, arranque, respaldo, transferencia, migración y red. Los informes compartidos deben usar datos sintéticos y excluir claves, chats y logs privados. [Registro de pruebas](../development/MAINTENANCE.md#informes-y-pruebas)
