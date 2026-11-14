# Hydrogen: compatibilidad y diagnóstico independiente, revisión 6

Fecha: 14 de noviembre de 2026. Base: `testing/gemini-diagnostics`, commit `46ce1ff2308e9099e7b9be489f5a9050b2098a46`. Trabajo limitado a la rama nueva `testing/hydrogen-diagnostics`; las ramas y APK anteriores se conservan.

## Entorno y evidencia oficial

Se comprobó una instancia distinta de la preparación anterior, `running/connected`, basada en la versión publicada con `ai.google.dev` y `aistudio.google.com` aplicados y red todavía restringida. Terminal, Git, lectura del remoto privado y checkout limpio funcionaron. La rama local Hydrogen se restauró en el commit correcto. No se volvieron a guardar cambios de red ni se publicó otra configuración del entorno.

Las peticiones documentales fueron HTTPS GET sin credenciales de Gemini. `ai.google.dev/gemini-api/docs/models` y `/thinking` devolvieron 301 hacia `aistudio.google.com/docs/...`, seguidos de HTTP 200. No se eludió el proxy. Las fuentes, URLs y SHA-256 de las descargas están en [OFFICIAL_SOURCES.json](../testing/hydrogen-diagnostics/OFFICIAL_SOURCES.json); las copias documentales y logs locales quedan en el directorio ignorado `artifacts/hydrogen-diagnostics-r6/`.

| Pregunta | Evidencia y decisión |
| --- | --- |
| Identificador exacto | La [ficha oficial](https://aistudio.google.com/docs/models/gemini-4-hydrogen) identifica `gemini-4-hydrogen` como estable, actualizado en noviembre de 2026. |
| Developer API y AI Studio | [Novedades y migración](https://aistudio.google.com/docs/whats-new-gemini-4-hydrogen) lo documenta en AI Studio y Gemini API, niveles gratuito/de pago, tanto GenerateContent como Interactions. No se migró a Vertex/Enterprise ni a Interactions. |
| Versión REST | [Versiones de API](https://aistudio.google.com/api-reference/api-versions) afirma que todos los modelos están disponibles en `v1` y `v1beta`; Models, instrucciones de sistema y razonamiento están soportados en `v1`. Se conserva `v1`, aunque varios ejemplos oficiales usan `v1beta`. |
| Endpoint y autenticación | [Referencia GenerateContent](https://aistudio.google.com/api-reference/generate-content) y [ejemplos de razonamiento para GenerateContent](https://aistudio.google.com/docs/thinking?generate-content=true): `POST https://generativelanguage.googleapis.com/v1/models/gemini-4-hydrogen:generateContent`, autenticación `x-goog-api-key`; GET del recurso de modelo sin el sufijo. No se ejecutaron estas llamadas desde cloud. |
| Campos | La referencia mantiene `contents`, `systemInstruction.parts` y `generationConfig`. El POST mínimo omite `systemInstruction`; Varesa lo incluye separado del único turno fijo. |
| LOW | La [guía GenerateContent](https://aistudio.google.com/docs/thinking?generate-content=true) lista low/medium/high/xhigh para Hydrogen. La referencia enumera el valor REST `LOW` dentro de `generationConfig.thinkingConfig.thinkingLevel`. No se envía `thinkingBudget`, `includeThoughts`, temperature, topP ni topK. |
| Respuesta/finalización | Se conserva la lectura de `candidates[0].content.parts`, excluyendo partes `thought` y firmas. STOP y MAX_TOKENS con texto son utilizables; vacío, bloqueo y estructura inválida siguen separados. Se amplió la lista cerrada de finalizaciones documentadas, incluida CONTINUATION y errores de firma/herramientas, sin seguir automáticamente una continuación. Valores desconocidos se reducen a OTHER. |
| Tokens | La ficha declara una ventana compartida de 1.048.576 tokens y salida síncrona máxima de 65.536; decodificación larga requiere otro flujo. El límite positivo `maxOutputTokens: 1024` se conserva por instrucción del propietario y está por debajo del máximo. No es la recomendación de Google para tareas generales: razonamiento y texto comparten presupuesto y pueden producir MAX_TOKENS sin texto. No se incrementa automáticamente. |
| Solicitudes/cuotas | [Rate limits](https://aistudio.google.com/docs/rate-limits): RPM/TPM/RPD dependen del proyecto y nivel, no de cada clave; la capacidad no está garantizada. No se inventa una cifra de cuota universal para Hydrogen. Tres intentos y 60 segundos son controles locales adicionales, no una garantía de aceptación remota. |
| Condiciones | [Precios](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen): texto en nivel gratuito sin cargo y sujeto a límites; estándar de pago $1,50/M tokens de entrada y $7,50/M de salida incluyendo razonamiento. La tabla distingue uso de datos para mejorar productos en gratuito/pago. [Regiones](https://aistudio.google.com/docs/available-regions), requisitos de cuenta/edad y términos también aplican. No se garantiza disponibilidad ni coste para el proyecto del propietario. |

Las fuentes se consultaron realmente en esta fase, no se reconstruyeron desde conversaciones. La documentación confirma viabilidad técnica; no demuestra que la clave, proyecto, región o conexión de la tablet obtengan una generación satisfactoria.

## Diferencias con Gemini 3.8 Flash y alcance

Hydrogen comparte entrada/razonamiento/salida en una ventana de 1M, frente a los presupuestos separados anteriores. Su razonamiento predeterminado es high, frente a medium en 3.8 Flash; admite LOW y XHIGH y rechaza minimal. La migración oficial desaconseja los límites bajos generales, no admite caché explícita y elimina el efecto de parámetros de muestreo personalizados. Esas funciones no se añadieron a esta APK.

El diagnóstico usa dos solicitudes de un solo turno, independientes y sin historial. Una integración multiturno futura debe revisar la conservación de firmas de pensamiento y estado indicada por Google; no se implementó un selector ni una migración de historiales. En esta versión experimental debe usarse únicamente el panel diagnóstico para comparar los modelos. La constante interna fija Hydrogen en esta APK; no existe fallback a Flash. Las instalaciones y ramas originales no cambian.

## Cambios de esta revisión

- `GeminiClient`: identificador Hydrogen; mismo HTTPS fijo, cabecera nativa, TLS de plataforma, límites de conexión/lectura 15000/60000 ms, límite de respuesta y ausencia de redirecciones/reintentos de aplicación.
- `GeminiProtocol`: LOW documentado, salida diagnóstica 1024 y lista cerrada ampliada de finalizaciones. La firma y los pensamientos no se copian al resultado, al informe ni al almacenamiento de diagnósticos.
- `DiagnosticSession`: Varesa requiere el resultado TEXT_OK del POST mínimo registrado por la sesión nativa, nunca una bandera de la interfaz. La coincidencia literal con OK es informativa, no obligatoria. Un rechazo no reserva otro intento ni abre HTTPS. Tras error, vacío, timeout o interrupción se mantienen 2/3 intentos y se omite Varesa. Se conserva orden, exclusión, enfriamiento, reserva atómica y recuperación conservadora al reiniciar; si falla el guardado final, el resultado puede quedar solo en memoria y se avisa en el informe.
- Panel: muestra modelo/API/LOW y explica el bloqueo. La condición se aplica también en Java; habilitar un botón mediante JavaScript no evita la comprobación nativa.
- Gradle: paquete `dev.genshinchat.personal.hydrogen` en defaultConfig, también aislado si alguien compilase otra variante. Namespace y clases nativas se conservan. Versión 6 y etiqueta debug propias. Release sigue explícitamente sin firma y sin depuración; no se generó para esta entrega.
- Pruebas: nuevo payload/respuesta Hydrogen, finalizaciones sin continuación automática, puerta nativa de Varesa tras recuperación y casos de UI positivos/negativos. Las rutas de mocks toleran parámetros de versión de Vite para evitar el fallo de interceptación observado al cambiar de rama con un servidor abierto.

Sin cambios en Keystore, AES-GCM, validación de credenciales, JSON privado, formatos de conversaciones, personalidades, contexto, imágenes, iconos, paletas, respaldos o confianza TLS del APK. No se instalaron SDKs nuevos ni se cambiaron dependencias/lockfile. Los métodos internos de Capacitor conservan la mitigación parcial GC-05 documentada en [seguridad](SECURITY_REMEDIATION_RESULTS.md).

## Resultados actuales

| Comprobación | Resultado de esta revisión |
| --- | --- |
| TypeScript y ESLint | Aprobados |
| Vitest | 73 aprobadas en 7 archivos |
| Playwright/Chromium | 17 aprobadas; 0 fallos/omisiones |
| Harness Java con transporte/vault/AtomicFile ficticios | 166 aserciones aprobadas; sin HTTP real ni cifrado Android real |
| Build web y sincronización Capacitor | Aprobados |
| assembleDebug, testDebugUnitTest, lintDebug, assembleDebugAndroidTest | BUILD SUCCESSFUL; 19 pruebas JVM aprobadas, 0 fallos/errores/omisiones |
| Android lint | 0 errores, 1 aviso UnusedResources del XML Capacitor; no suprimido |
| Inspección de APK | Firma debug v2 válida, alineación correcta, paquete/versión/label esperados, 18 exclusiones de respaldo, TLS solo sistema, CSP sin WebSockets, permisos esperados, 28 assets iguales a dist y sin material de firma ni patrones conocidos de claves |

Los tests del transporte prueban HTTP 503/504 separados de CONNECT/READ_TIMEOUT, DNS/TLS, 200 con fallo de lectura del cuerpo, JSON inválido, respuesta vacía, razonamiento sin texto, cuerpo/error excluidos del informe y cabecera intacta. Los casos nuevos impiden Varesa después de 503, timeout, vacío, thought-only/MAX_TOKENS, JSON inválido e interrupción, incluso al recrear la sesión; un TEXT_OK que no sea exactamente OK sí permite el tercer intento después de 60 segundos.

No se encontró un fallo de prueba en esta revisión. Hay avisos de APIs Gradle obsoletas para una migración futura a Gradle 9. No se actualizó Gradle para ocultarlos.

La inspección se puede repetir mediante `python tests/security/inspect_hydrogen.py <APK> <directorio>`. Los resultados públicos resumidos y la identidad del APK están en [VALIDATION.json](../testing/hydrogen-diagnostics/VALIDATION.json).

## Pendientes y tablet

Las siete pruebas instrumentadas se compilaron, pero no se ejecutaron: no hay emulador instalado ni KVM, y no se validó un dispositivo autorizado. Siguen pendientes instalación y convivencia, Keystore/puente/portapapeles reales, reanudación, logs, TLS de la tablet y respaldo/transferencia. Esta compilación es debug y no representa una distribución final aprobada.

Las generaciones autenticadas solo las hará el propietario desde su tablet. No se solicitó, usó o guardó una clave real en cloud ni se activó facturación o una función de pago. Una respuesta real todavía puede fallar por permisos, cuota, disponibilidad, incompatibilidad efectiva o red, y una solicitud interrumpida puede consumir cuota.

Antecedentes del propietario con 3.8 Flash: GET 200 / 399 ms; POST mínimo 503 / 35879 ms; Varesa READ_TIMEOUT / 60866 ms sin HTTP. No son resultados nuevos de Hydrogen. Un timeout local no se transforma en HTTP 503/504. La nueva condición impediría ese tercer envío después de un mínimo 503.

La [guía de tablet](../testing/hydrogen-diagnostics/README.md) indica cómo instalar sin desinstalar las versiones existentes, ejecutar GET y POST mínimo, ejecutar Varesa únicamente si corresponde y compartir solo el informe técnico sin contenidos.
