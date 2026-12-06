# Validación de Alpha 01

Resumen de las comprobaciones registradas para la compilación `720f717`. Las suites tienen alcances distintos. [Informe de Fase 2](../development/YAICHAT_V2_FASE_2.md#evidencia-de-validación)

| Entorno | Resultado |
| --- | --- |
| Web | TypeScript, ESLint, Vite, 53 pruebas unitarias y 16 en Chromium aprobadas. Se usaron mocks para los recorridos de proveedores y claves. |
| Java y almacenamiento | 16 pruebas JVM, 3 pruebas de esquema SQLite en escritorio y 6 comprobaciones del importador Java con JDBC aprobadas. |
| Compilación Android | APK debug y APK de instrumentación generadas. Android Lint informó 0 errores y 1 aviso de recurso de Capacitor. Firma v2 e integridad del esquema empaquetado comprobadas. |
| Emulador Android 35 | Instalación exitosa de la Alpha y del APK de pruebas. El arranque de la interfaz quedó sin verificar. Las 8 pruebas instrumentadas se compilaron, pero el proceso terminó antes de reportar resultados. |
| Dispositivo físico | Pruebas del usuario en curso. Aún no hay resultados de esa validación en el repositorio. |

Quedan pendientes las pruebas de Keystore, SQLCipher, selector de fotos y puente en Android, las integraciones autenticadas autorizadas, la migración con datos reales y la revisión independiente. [Pruebas del esquema](../../tests/storage/test_schema.py) · [Pruebas instrumentadas](../../android/app/src/androidTest/) · [Resultados históricos V1](../legacy/genshin-chat-v1/TESTING.md)
