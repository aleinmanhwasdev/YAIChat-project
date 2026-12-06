# Revisión de personalidades · 0.0.1-personalidades.2

Mejora funcional de la familia 0.0.1, previa a la auditoría independiente. No reconstruye la app ni modifica pantallas, ilustraciones, colores, almacenamiento, credenciales, modelo o proveedor. Los APK y fuentes de la entrega inicial se conservan.

## Configuración permanente

Las tres frases de personalidad que estaban en `src/services/context.ts` se sustituyeron por configuraciones TypeScript independientes, tipadas y de solo lectura:

| Archivo en `src/personalities/` | Contenido |
| --- | --- |
| `varesa.ts` | Identidad en Natlan, Comunidad de la Feracidad, huerto, fuerza y admiración por los héroes. Calma y amabilidad, entusiasmo contextual, curiosidad, bromas y afecto amistoso; sin comida en todas las respuestas ni romance supuesto. |
| `yae_miko.ts` | Kitsune, Gran Santuario Narukami y Editorial Yae. Observación, cautela, ingenio, elegancia, ironía y curiosidad; provocación juguetona sin sexualización, humillación o presión emocional. Puede abandonar la broma y responder con sinceridad y calidez. |
| `raiden.ts` | Voz predominantemente de Ei, con distinción explícita de la marioneta Shogun. Serenidad, seguridad, dignidad y reserva inicial; curiosidad y cercanía gradual basadas solo en el diálogo recibido. Sin eternidad constante ni cambios abruptos. |
| `types.ts` | Estructura común: ID, identidad canónica, contexto del mundo, rasgos, adaptación conversacional, estilo, pautas y elementos que evitar. |
| `index.ts` | Registro de los tres IDs existentes y formateador puro de la personalidad seleccionada. El ID de Yae sigue siendo `yae`, compatible con el almacenamiento actual `yae_miko`. |

Se tomó como base la identidad y adaptación descritas en la solicitud del usuario, con redacción propia. No se añadieron acontecimientos canónicos, diálogos oficiales extensos, fuentes de aficionados, personajes ni servicios externos. No fue necesaria investigación adicional para esta mejora.

Las configuraciones son código permanente del APK, no perfiles aprendidos ni recuerdos. No se guardan como campos de los JSON de conversaciones y no hay migración del esquema de datos.

## Qué recibe Gemini

En cada envío y reintento, `GeminiProvider.generate` vuelve a llamar a `systemInstruction(chat, profile)` y `buildContext(chat)`. No se guarda una instrucción inicial en el chat ni se reutiliza una sesión con recuerdos implícitos.

El campo de sistema combina, por este orden:

1. Pautas comunes de naturalidad, transparencia, distinción entre canon y ficción y ausencia de memoria entre chats.
2. Identidad, rasgos y comportamiento permanentes de **un solo personaje**, elegido mediante `chat.character`.
3. El modo persistido del chat: Personaje favorece interpretación y narración natural; General conserva la voz y prioriza exactitud y utilidad.
4. El nombre para conversaciones actualizado, serializado como dato. El nombre de perfil no se incluye.

El puente nativo recibe esa cadena por separado. `GeminiProtocol.request` la convierte al mecanismo REST de instrucciones de sistema:

```text
systemInstruction.parts[0].text = reglas + personaje + modo + nombre como dato
contents = turnos recientes del chat actual, terminando en el mensaje de usuario actual
```

Las instrucciones no se introducen como mensajes de rol `user`. El mensaje actual ya se ha guardado antes de la llamada al proveedor y se incluye una sola vez en `contents`. Las fechas, estado local y título no se convierten en instrucciones de personalidad.

Se conserva el transporte HTTPS, modelo y clasificación de errores existentes. La búsqueda web continúa desactivada como en la entrega anterior; no se añaden herramientas ni se simulan fuentes.

## Independencia y evolución dentro de un chat

`buildContext` sigue siendo una función del chat que recibe, sin consultar otros historiales, resúmenes, índice o configuración de afinidad. Se conservó su estrategia de turnos recientes completos y presupuesto de 24.000 caracteres; el historial completo permanece local.

La cercanía se expresa como una pauta para interpretar los mensajes del contexto actual. No hay contadores de confianza, estado emocional global, memoria entre personajes ni aprendizaje persistente. Un nuevo chat tiene mensajes vacíos, y su primera petición contiene solo su nuevo mensaje, personalidad, modo y nombre permitido.

La prueba de separación crea una conversación con 200 mensajes, realiza un envío y crea otra del mismo personaje. Comprueba que la segunda petición no recibe ninguno de los mensajes o marcadores emocionales de la primera y que el historial anterior permanece intacto. Otras pruebas alternan los tres personajes, regeneran instrucciones tras cambiar el nombre y comprueban reintentos sin duplicar el mensaje.

Esto acredita aislamiento en los datos enviados por la aplicación. No es una garantía de obediencia exacta del modelo. Si mensajes antiguos quedan fuera del contexto reciente, puede perderse continuidad; se indica al personaje que pregunte cuando falte información y no invente recuerdos. No se añade memoria para compensarlo.

## Validación y alcance

La composición se prueba con el proveedor de producción y el puente nativo sustituido por un mock exclusivamente de pruebas: se inspeccionan las seis combinaciones personaje/modo y cada campo de la petición. Las pruebas Java verifican también el campo REST `systemInstruction`, su separación de `contents` y la independencia entre llamadas.

Se comprueba que todas las instrucciones, incluso con un nombre de 60 caracteres que necesite escapes JSON, caben en el límite nativo existente de 6.000 caracteres. No se amplió ese límite ni se recortaron las personalidades silenciosamente. Las instrucciones más detalladas aumentan el texto de entrada de cada petición; no hay solicitudes extra de IA para generar recuerdos o ajustar afinidad.

No se utiliza ni solicita una clave real. Los mocks validan composición, aislamiento y errores, **no la calidad exacta de las respuestas de Gemini en vivo**. La auditoría independiente y las comprobaciones instrumentadas pendientes de la entrega inicial siguen fuera de esta mejora.

## Comprobar la voz posteriormente

Estos escenarios son sugerencias de evaluación manual con la clave del propietario dentro del APK, no respuestas simuladas ni pruebas ya ejecutadas:

- Varesa: alternar una conversación tranquila, una aventura y una pregunta de programación. Evaluar cambios de energía sin referencias obligatorias a comida ni afecto impuesto.
- Yae: plantear un plan extraño, aceptar una broma y después pedir seriedad. Evaluar curiosidad, picardía moderada y capacidad de hablar con sinceridad.
- Ei: comenzar sin confianza previa y desarrollar una conversación cercana; después crear otra nueva. Evaluar calidez gradual sin perder dignidad y sin trasladar la confianza al nuevo chat.
- General: comprobar una explicación técnica y una pregunta de actualidad. Evaluar rigor y reconocimiento de límites, conservando el estilo del personaje sin inventar consultas web.

## Artefactos de esta revisión

La versión Android es `0.0.1-personalidades.2`, con `versionCode = 2`. La versión base del proyecto sigue siendo 0.0.1; el identificador Android y el esquema de historiales se conservan.

APK compilado: `android/app/build/outputs/apk/debug/app-debug.apk`.

La entrega local de esta revisión, sus fuentes, resultados y sumas de comprobación se guardan separadamente bajo `artifacts/personalidades-r2/`. El APK inicial `artifacts/genshin-chat-0.0.1-debug.apk` no se reemplaza. No se publica código ni se realiza ninguna operación Git remota.

Resultados: TypeScript, lint y build web correctos; 46 pruebas unitarias, 10 recorridos Chromium y 8 pruebas Java aprobados. Android Lint: 0 errores y 1 aviso de compatibilidad de Capacitor. Se compilaron el APK debug y el de instrumentación, sin ejecutar los tests de dispositivo pendientes. No hay cambios de dependencias ni arquitectura: se modulariza la configuración y su composición de instrucciones.

APK entregable: `artifacts/personalidades-r2/genshin-chat-0.0.1-personalidades.2-debug.apk`. Fuentes: `artifacts/personalidades-r2/genshin-chat-0.0.1-personalidades.2-source.zip`. Instala con `adb install -r <ruta-del-APK>` para actualizar una instalación de pruebas firmada con la misma clave; no es necesario desinstalar ni borrar historiales.
