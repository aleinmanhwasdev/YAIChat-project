# Diagnóstico Gemini · 0.0.1-diagnostico.5-debug

Fecha: 12 de noviembre de 2026. Rama privada: `testing/gemini-diagnostics`.

## Diagnóstico preliminar

**La causa de todas las generaciones fallidas todavía no está demostrada.** El propietario observó tres respuestas HTTP 503 en Google AI Studio, un timeout y un error genérico en la tablet. Un 503 es compatible con indisponibilidad o saturación externa, pero no permite atribuirle todos los fallos ni descartar problemas locales. Una respuesta desde la web de AI Studio tampoco acredita el acceso de la clave personal mediante REST.

Se confirmó una limitación de la implementación anterior: «Comprobar conexión» ejecutaba solamente `GET /models/gemini-3.8-flash`. El mensaje de éxito podía interpretarse como una generación comprobada. El GET verifica metadatos y que se anuncia `generateContent`; **no prueba un POST, la cuota de generación ni la disponibilidad del procesamiento**.

También se confirmó una clasificación insuficiente: HTTP 503, JSON inválido y otros fallos terminaban en `SERVICE`; HTTP 504 y el timeout local de Android terminaban en `TIMEOUT`. Las respuestas sin candidatos o sin texto se presentaban como bloqueadas. La APK nueva separa estos resultados y conserva metadatos técnicos seguros.

No se realizaron solicitudes reales a Gemini desde la nube, ni se utilizó o solicitó una clave personal. Los resultados HTTP de las pruebas locales son fixtures, no resultados de Google.

## Base conservada e inspección

La rama parte del commit `e293ac034b7d51ef6d2d3d085b89662d96c599c5` de `testing/pre-release`, posterior a las correcciones de seguridad. Se conservaron `main` en `207ed3dcad2e7655f97a9a80a777e3109798d8bd`, los APK anteriores, sus informes y las copias locales. Se creó un ZIP de los archivos rastreados anteriores y un manifiesto de hashes dentro de `artifacts/gemini-diagnostics-r5/`, excluidos de Git.

Inspeccionados: `GeminiClient.java`, `GeminiProtocol.java`, `CredentialVault.java`, `CredentialFormat.java`, `GenshinNativePlugin.java`, `MainActivity.java`, `PrivateJsonStore.java`, proveedor TypeScript, contexto, servicio de conversaciones, personalidades, Ajustes, manifest, recursos y configuración Android/Capacitor.

Cambios principales:

- `GeminiClient.java`: etapas de conexión/envío/lectura/HTTP/JSON/respuesta, HTTP real o ausente, duración monótona, errores cerrados y distinción entre almacén de credenciales y red. Se mantienen destino, TLS de plataforma, tiempos, clave opaca intacta en cabecera, ausencia de redirecciones y de reintentos de aplicación.
- `GeminiProtocol.java`: errores HTTP específicos, distinción entre texto vacío, bloqueo y estructura inválida; compatibilidad con el POST mínimo sin `systemInstruction` y presupuesto de salida reducido. Se siguen omitiendo partes `thought`.
- `DiagnosticSession.java` y `GeminiDiagnostics.java`: presupuesto nativo persistente, reloj monótono, orden, exclusión de solicitudes concurrentes, recuperación de intentos interrumpidos y almacenamiento atómico de metadatos en `noBackupFilesDir`.
- `GenshinNativePlugin.java` y `src/services/native.ts`: métodos de estado, inicio, pruebas, finalización y copia local. Durante una sesión activa, Java también bloquea GET habituales y generaciones de chats para evitar solicitudes adicionales.
- `src/components/GeminiDiagnostics.tsx`, `Settings.tsx` e `index.css`: panel discreto, contador, cuenta atrás, resultados, copia y explicación correcta del GET habitual. Los textos de diagnóstico no afirman que las muestras ficticias se guarden como conversaciones.
- `src/services/errors.ts` y `src/domain/models.ts`: nuevos códigos conservando los antiguos para historiales existentes.
- `android/app/build.gradle`, recursos de nombre debug y prueba de actividad: instalación `.diagnostic`, versión y nombre propios. Namespace nativo y appId base conservados.
- Pruebas y documentación: fixtures de transporte, presupuesto y persistencia; reintentos manuales con nuevos errores; interfaz de diagnóstico; README y checksum de entrega.

Sin cambios en personalidades, paletas, imágenes, logos, iconos, splash, onboarding, formatos JSON, contexto entre conversaciones, cifrado Keystore, almacenamiento de chats, políticas WebView o reglas de respaldo. `MainActivity` conserva la retirada de `FLAG_SECURE`; las capturas siguen permitidas por nuestra actividad.

## Contraste con fuentes oficiales

Se consultaron fuentes públicas oficiales de Google, sin credenciales de Gemini:

- [README de googleapis/js-genai](https://github.com/googleapis/js-genai/blob/91efe93e4aedee4b086d0b9dc825f96753f50252/README.md): quickstart con `gemini-3.8-flash` y API Developer estable `v1`.
- [README de googleapis/python-genai](https://github.com/googleapis/python-genai/blob/6d61831bb16e2d583990ca3df7b18a3f093a78eb/README.md): ejemplos `generate_content` con el mismo modelo y configuración de instrucciones y `max_output_tokens`.
- [Conversión oficial a REST](https://github.com/googleapis/python-genai/blob/6d61831bb16e2d583990ca3df7b18a3f093a78eb/google/genai/models.py): `systemInstruction` en el cuerpo principal, `contents`, `generationConfig.maxOutputTokens` y ruta `:generateContent`.
- [Cliente HTTP oficial](https://github.com/googleapis/python-genai/blob/6d61831bb16e2d583990ca3df7b18a3f093a78eb/google/genai/_api_client.py): destino `https://generativelanguage.googleapis.com/` y cabecera `x-goog-api-key`.
- [Tipos oficiales de ThinkingConfig](https://github.com/googleapis/python-genai/blob/6d61831bb16e2d583990ca3df7b18a3f093a78eb/google/genai/types.py): parámetros y valores predeterminados dependientes del modelo.

Estos ejemplos y esquemas respaldan el identificador y la estructura utilizados; **no certifican el acceso de esta clave, región/proyecto ni la disponibilidad actual del servicio**. El acceso a la guía de modelos de `ai.google.dev` redirige a `aistudio.google.com`, rechazado por el proxy de la sesión. No se pudo consultar su tabla completa ni verificar condiciones específicas del modelo/cuenta. Las copias de referencia y hashes se conservan localmente en `artifacts/gemini-diagnostics-r5/official-*`.

Se conserva el modelo y `v1`, sin selección alternativa. El límite habitual de **8192 tokens** es un máximo, no una obligación de producir esa cantidad. Puede permitir salidas más largas; el razonamiento predeterminado también puede afectar latencia y presupuesto. La app no estaba enviando `thinkingConfig`, por lo que no había un presupuesto explícito de razonamiento incorrecto demostrado. No se añade uno sin confirmar valores específicos del modelo.

Para ambos POST de diagnóstico se usa solo `maxOutputTokens: 1024`, campo respaldado por los ejemplos oficiales y menor que el límite habitual. No se añaden opciones de razonamiento, herramientas, búsqueda, Grounding ni fallback. Este límite no garantiza texto final: si el presupuesto se agota en razonamiento, `MAX_TOKENS` con salida vacía se distingue de un bloqueo. Una incompatibilidad real debe reflejar su HTTP, por ejemplo 400; no se presume éxito hasta probarlo en la tablet.

## Códigos y tiempos

| Resultado recibido | Código seguro |
| --- | --- |
| HTTP 400 | `REQUEST_INVALID`; `INVALID_KEY` si un motivo cerrado indica clave inválida/caducada |
| HTTP 401 / 403 | `INVALID_KEY` / `PERMISSION_DENIED`; motivo cerrado de credencial puede precisar el segundo |
| HTTP 404 / 410 | `MODEL_UNAVAILABLE` |
| HTTP 408 | `HTTP_TIMEOUT` |
| HTTP 429 | `QUOTA` |
| HTTP 500 | `SERVICE_INTERNAL` |
| HTTP 503 | `SERVICE_UNAVAILABLE` |
| HTTP 504 | `SERVER_TIMEOUT` — timeout del servidor, separado de Android |
| Timeout estableciendo conexión | `CONNECT_TIMEOUT`, etapa `CONNECT` |
| Timeout enviando | `WRITE_TIMEOUT`, etapa `WRITE` |
| Timeout esperando cabeceras/cuerpo | `READ_TIMEOUT`, etapa `READ` |
| DNS / TLS / otra interrupción de red | `DNS_ERROR` / `TLS_ERROR` / `NETWORK_ERROR` |
| JSON ilegible / estructura o finalización no admitida | `JSON_INVALID` / `RESPONSE_INVALID` |
| Respuesta sin texto / bloqueo explícito | `EMPTY_RESPONSE` / `BLOCKED` |
| Almacén seguro inaccesible | `STORAGE`, etapa `AUTH`, sin conexión HTTP |

Los límites se conservan en **15000 ms de conexión** y **60000 ms de lectura**. El segundo limita una espera de lectura, no es un plazo global de toda la operación ni cancela el procesamiento remoto. Un timeout no garantiza ausencia de consumo. La espera de red durante TLS puede ocurrir dentro de la etapa de conexión.

Se registra `httpStatus: null` si no se recibió un estado HTTP; nunca se inventa un 504. Un timeout leyendo el cuerpo después de recibir HTTP 200 conserva ese 200 y marca `READ_TIMEOUT`, sin presentarlo como generación correcta. GET 200 sin capacidad `generateContent` se marca `MODEL_UNAVAILABLE`, sin sustituir el modelo.

En chats, el mensaje de 503 indica indisponibilidad/saturación temporal y conservación del mensaje. El servicio existente guarda el mensaje antes del envío, marca el fallo, y solo reintenta por acción manual conservando su identificador. No se cambió ese flujo.

## Contrato del panel y privacidad

Abrir Ajustes, iniciar/finalizar sesión, leer resultados y copiar el informe son operaciones locales. **Cada uno de los tres HTTP requiere su botón**:

1. GET del modelo configurado.
2. POST mínimo, sin personalidad: «Responde únicamente con la palabra OK».
3. POST con las instrucciones estáticas de Varesa y «Hola, Varesa. ¿Cómo estás?», sin perfil ni historial.

Java permite una ejecución por tipo, en ese orden, con un máximo de tres intentos reservados y una espera mínima de **60 segundos después de completar cada prueba**. Un fallo consume el intento incluso si no llegó a salir HTTP; esto es conservador respecto al máximo de solicitudes reales. Rechazos por orden, espera, concurrencia o límite no abren conexiones. No hay reintentos automáticos de aplicación ni redirecciones HTTP.

La reserva se escribe antes de la solicitud. Cerrar Ajustes o recrear el proceso no reinicia la sesión ni repite solicitudes; un intento interrumpido queda consumido como `INTERRUPTED`. Tras reinicio del dispositivo, reloj de arranque desconocido o intento interrumpido se espera conservadoramente otro minuto. Una nueva sesión solo comienza por acción explícita después de finalizar la anterior y mantiene el enfriamiento entre sesiones.

Mientras la sesión siga activa, también se rechazan las llamadas habituales de red. Finalízala para volver a las conversaciones. Si cierras Ajustes durante una prueba, al volver se consulta solo el estado local, sin repetir el HTTP. El informe anterior permanece hasta iniciar otra sesión; cópialo antes.

El informe contiene únicamente versión de app, modelo/API fijos, tipo de prueba, estado HTTP si consta, duración, etapa, código cerrado, finalización y contador. El POST mínimo puede incluir un booleano que indica si recibió exactamente `OK`; no incluye el texto recibido. Las respuestas se descartan del diagnóstico después de obtener estos metadatos.

No se guardan claves, cabeceras, nombres, historiales, instrucciones de personalidad, prompts ni respuestas en el estado diagnóstico. No hay logs de cuerpos del proveedor ni objetos Throwable enviados al puente. Los campos persistidos se reconstruyen mediante listas permitidas antes de mostrarse o copiarse. La copia usa el portapapeles local de Android solo tras pulsar el botón; no sube datos a GitHub ni a otro servidor. El sistema puede aplicar sus propios ajustes de portapapeles.

## Verificación local y límites

Resultados de la entrega: **72 pruebas TypeScript**, **16 pruebas de navegador**, **16 pruebas Java/JVM**, y **137 aserciones del arnés Java con HTTPS/almacén Android simulados**. Typecheck, ESLint, compilación web, sincronización Capacitor, ensamblado debug y Android lint completados. Lint conserva un aviso `UnusedResources` del XML generado por Capacitor; no hay errores de lint.

Cobertura relevante: GET satisfactorio seguido de POST 503; HTTP 504 separado de los timeouts locales; HTTP/código/etapa coherentes, incluido 200 con timeout del cuerpo; DNS/TLS; JSON inválido; vacío/bloqueo/razonamiento sin texto; credencial ficticia intacta solo en cabecera; ausencia de claves/payloads en informe; tres intentos, espera de 59999/60000 ms, interrupción/reinicio, fallo de almacenamiento antes y después de HTTP, bloqueo de concurrencia y presupuesto persistente. Los tests de conversaciones comprueban persistencia, respuesta ausente ante fallo, reintento manual e identificador del mensaje sin duplicados con los códigos nuevos.

La cuenta atrás de interfaz se corrigió tras una primera prueba fallida con reloj simulado. Un recorrido de navegador de 840 px tuvo un timeout de navegación en una ejecución intermedia; se conservaron sus logs y se repitió la suite con las fuentes estabilizadas. Los resultados anteriores y posteriores se conservan por separado localmente.

**Pendientes:** las siete pruebas instrumentadas Android existentes se compilaron pero no se ejecutaron: no hay dispositivos ADB ni `/dev/kvm`. Siguen pendientes instalación y uso real de la APK, Keystore/puente en Android, capturas y reanudación reales, copia al portapapeles en tablet, persistencia ante cierre real, red/TLS del dispositivo y las tres pruebas autenticadas. El resultado local no acredita el funcionamiento completo de Gemini ni resuelve las limitaciones previas de la auditoría.

La APK debug está firmada automáticamente para pruebas con certificado Android Debug. No es una firma release personal ni una aprobación de distribución definitiva. No se creó una Release ni un despliegue. Consulte [identidad, SHA-256 y pasos de tablet](../testing/gemini-diagnostics/README.md).
