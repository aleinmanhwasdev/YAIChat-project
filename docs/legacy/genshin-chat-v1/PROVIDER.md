# Gemini: selección, protocolo y límites

Consulta durante el desarrollo: 12 de noviembre de 2026.

## Evidencia oficial utilizada

- [Google Gen AI SDK oficial, googleapis/js-genai](https://github.com/googleapis/js-genai): se leyó el README oficial mediante `raw.githubusercontent.com`. Su quickstart actual utiliza `gemini-3.8-flash` y documenta `v1` como versión predeterminada de Gemini Developer API, el host `generativelanguage.googleapis.com` y la diferencia frente a Vertex AI. También advierte del riesgo de claves en clientes.
- [Modelos de Gemini Developer API](https://ai.google.dev/gemini-api/docs/models).
- [Precios de Gemini Developer API](https://ai.google.dev/gemini-api/docs/pricing).
- [Google Search Grounding](https://ai.google.dev/gemini-api/docs/google-search).

La política de red de la sesión rechazó el acceso directo a `ai.google.dev` con HTTP 403 del proxy. Se guardó una propuesta de dominios de documentación, pero guardarla no la aplica. Por ello **no se pudo confirmar la tabla actual de nivel gratuito y precios ni el acceso de una clave real**. La referencia oficial del SDK se pudo leer, y el código no depende de datos ficticios para responder.

## Decisión de integración

`GeminiClient.MODEL` fija `gemini-3.8-flash`, siguiendo el quickstart oficial consultado. No hay selector ni fallback. Si el modelo no existe o no está disponible para la clave/región, la app lo informa y conserva el mensaje. No se migra a Pro, Vertex AI, otro proveedor ni otro modelo de pago.

Se usa REST nativo con `HttpsURLConnection`, en lugar de incorporar el SDK JS al WebView. Esto permite mantener la clave guardada y las llamadas fuera del entorno JavaScript, sin instalar un backend remoto ni otro proveedor. El adaptador `AiProvider` mantiene desacoplada la interfaz. La biblioteca oficial se estudió como referencia de la API; no se instala un SDK innecesario.

```text
GET  https://generativelanguage.googleapis.com/v1/models/gemini-3.8-flash
POST https://generativelanguage.googleapis.com/v1/models/gemini-3.8-flash:generateContent
x-goog-api-key: <leído únicamente del almacén nativo>
```

La consulta de conexión verifica respuesta del modelo y método `generateContent`, sin generar texto. No puede determinar cuota restante ni si está activa la facturación. La generación incluye `systemInstruction`, `contents` con roles `user`/`model` y un límite de 8.192 tokens de salida. Se omiten partes marcadas como razonamiento interno. Se indica truncamiento si el proveedor responde `MAX_TOKENS`.

No se consultó el servicio con una clave real ni se afirma que una petición autenticada haya pasado. Los tests verifican contratos, respuestas, errores y envío con un proveedor de prueba; no prueban acceso comercial o disponibilidad del modelo.

## Costes y búsqueda web

La interfaz avisa que una API personal puede tener cuotas y facturación diferentes de la app gratuita Gemini. No se puede garantizar coste cero por usar un nombre de modelo Flash. El propietario debe revisar el nivel gratuito, región, cuotas, tratamiento de datos y facturación de su proyecto antes de enviar.

Google Search Grounding es una función opcional: se mantiene desactivada tanto en el protocolo nativo como en las instrucciones del Modo General. No se incluye `tools.google_search`, no hay conmutador que permita activarla y no se inventan fuentes ni consultas realizadas. La app conserva tipos de fuentes para una futura integración, pero actualmente no genera citas de grounding.

Para habilitarla en una fase futura habrá que confirmar modelo/API, nivel de acceso, costes por búsquedas y obligaciones de presentación de sugerencias de búsqueda y citas. La compatibilidad por sí sola no autoriza un gasto opcional. Esa verificación debe preceder a cambiar código y a ofrecer la función al usuario.
