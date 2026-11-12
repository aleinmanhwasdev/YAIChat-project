# Entrega de la Fase 1 · Genshin Chat 0.0.1

Fecha: 12 de noviembre de 2026. Todo permanece local; no se hizo push, PR, Release, despliegue ni publicación de artefactos en servicios externos.

## A. Implementación

Se transformó el ZIP de Figma en un proyecto Android compilable. La interfaz conserva marca, ilustraciones, tarjetas, colores y motivos pastel. Se separó el App monolítico en pantallas, componentes, dominio, repositorio y servicios. Se eliminaron datos precargados y respuestas simuladas del código de producción.

Están implementados onboarding persistente con dos nombres, perfil y avatares, tres personajes y paletas, los dos modos de conversación, múltiples chats por personaje, renombrado y eliminación con confirmación, JSON privado, credencial segura nativa, llamadas reales a Gemini, Markdown, generación, errores y reintento. La vista web sirve para desarrollo y no permite manejar claves.

La búsqueda web es la limitación funcional explícita: permanece desactivada porque no se pudo confirmar disponibilidad y condiciones de Grounding del modelo actual. La app informa de ello y no inventa búsquedas ni fuentes.

## B. Arquitectura

React 19 + TypeScript + Vite + Tailwind CSS 4 + Capacitor 8.6.0. Android usa un plugin Java propio pequeño, sin SDK remoto, backend, cuentas o bases de datos. `AiProvider` permite incorporar otro adaptador posteriormente sin exponer un selector.

Las llamadas HTTPS nativas y Android Keystore evitan recuperar la clave guardada en JavaScript. La clave introducida sí atraviesa brevemente el campo/puente y la memoria del proceso; no se promete que un APK sea inexpugnable. Las limitaciones y decisiones están descritas en [SECURITY_NOTES.md](../SECURITY_NOTES.md) y [ARCHITECTURE.md](../ARCHITECTURE.md).

## C. Estructura

`src/screens` contiene las pantallas; `components` los controles compartidos; `domain` las paletas, tipos y esquemas; `storage` el acceso a JSON; `services` las personalidades, contexto, envío, errores y adaptador. El código Java reside en `android/app/src/main/java/dev/genshinchat/personal`. Las pruebas están separadas en `tests`, `src/test` y `src/androidTest` de Android.

## D. Pruebas

Resultados confirmados: TypeScript y ESLint correctos; 27 pruebas unitarias de TypeScript, 10 recorridos en Chromium y 7 pruebas Java correctos. Build web, APK de depuración y APK de instrumentación compilados. Android Lint: cero errores y un aviso de `config.xml` de compatibilidad Capacitor/Cordova, cuyo uso puede ser dinámico. Firma APK v2 verificada. Se comprobó que el HTML empaquetado coincide con el build actual y que las seis imágenes están incluidas.

Los recorridos responsive cubren 360/390/600/840 px, fuentes ampliadas y orientación horizontal. Los mensajes tienen 16 px y se verificó el área de envío de al menos 48 × 48 px. También se probaron fallos de almacenamiento en onboarding, recuperación, aislamiento de chats, contexto y errores del proveedor con mocks exclusivos de pruebas.

El entorno no tiene KVM ni las extensiones de virtualización necesarias. Se instaló e inició un emulador x86_64 mediante software. Los intentos alcanzaron estados `offline` y `unauthorized` en ADB; se reinició el servidor de pruebas reutilizando su identidad local y se intentó de nuevo. **No se obtuvo una ejecución confirmada de las tres pruebas de dispositivo**. Su compilación no cuenta como haberlas pasado. Hay tests preparados para archivos privados, Keystore y puente real; deben ejecutarse en un emulador con soporte adecuado o en un dispositivo de pruebas.

No se usó una clave real de Gemini; por tanto, las pruebas no acreditan una petición autenticada exitosa, la cuota o el coste del modelo. [TESTING.md](../TESTING.md) contiene los comandos, diagnósticos y distinciones completas.

## E. APK

Ruta original exacta:

```text
/workspace/genshin-chat-project-0.0.1/android/app/build/outputs/apk/debug/app-debug.apk
```

Copia para entrega local:

```text
/workspace/genshin-chat-project-0.0.1/artifacts/genshin-chat-0.0.1-debug.apk
```

Tamaño: 8.957.082 bytes. Package ID `dev.genshinchat.personal`, versión `0.0.1`, versionCode 1, Android mínimo API 24 y target API 36. Compilación firmada de depuración, sin aprobación de distribución. El SHA-256 de cada artefacto se registra en `artifacts/SHA256SUMS`.

Instalación personal desde un ordenador: `adb install -r artifacts/genshin-chat-0.0.1-debug.apk`. También puedes copiar el archivo al teléfono e instalarlo desde una fuente autorizada. No se subió a un servicio de compilación o distribución externo.

## F. Configuración personal

Completa los dos nombres al abrir la app; los tres historiales estarán vacíos. En Ajustes introduce tu clave personal directamente en el APK, guárdala y comprueba la conexión. Después elige personaje, crea un chat y selecciona su modo. No hay selector de proveedores o modelos.

Antes de enviar, revisa las cuotas, la facturación y el uso de datos de tu proyecto en Google AI Studio. La API no equivale a la aplicación web gratuita y no se garantiza acceso gratuito. La app no activa facturación ni cambia de modelo silenciosamente. Eliminar la clave conserva las conversaciones y evita nuevas solicitudes con ella.

## G. Limitaciones y pendientes

1. Validar una petición real a Gemini con la clave del propietario, introducida exclusivamente en el APK; confirmar acceso regional, cuota y condiciones del modelo `gemini-3.8-flash`, seleccionado desde la referencia oficial actual del SDK.
2. Grounding desactivado, sin resultados actuales ni citas inventadas. El proxy cloud bloqueó `ai.google.dev`; hay una propuesta de dominios de documentación pendiente de aplicación en el entorno.
3. Ejecutar las tres pruebas instrumentadas y comprobar manualmente en teléfono/tablet: teclado, botón Atrás, recortes, escala del sistema, lector de pantalla y cierre forzado.
4. Los historiales son JSON privados sin cifrado adicional del contenido. Keystore no elimina los riesgos de root o de un dispositivo comprometido. El APK debug es material de pruebas.
5. No hay exportación, sincronización o backup propio. Desinstalar/borrar datos elimina los historiales. Un fallo de guardado final requiere «Volver a guardar» antes de cerrar la app. El índice derivado puede necesitar actualización tras una interrupción.

## H. Preparación para la Fase 2

Se entrega código modular, lockfile, APK, fuentes y atribuciones, documentación de decisiones y pruebas, y límites explícitos para la revisión independiente. Es una base implementada y compilada para esa revisión, **no una afirmación de que toda verificación de dispositivo/proveedor ya pasó ni de que la auditoría fue realizada**.

Antes de autorizar publicación deben resolverse los hallazgos de la auditoría y las validaciones pendientes. No se configuró CI remoto, no se creó un repositorio nuevo y no se sincronizó el checkout con GitHub.

También se guardaron los campos `install_script` y `start_skill` del borrador del entorno para reproducir el desarrollo; no se aplicó ni publicó ese borrador. Consulta [ENVIRONMENT.md](ENVIRONMENT.md).
