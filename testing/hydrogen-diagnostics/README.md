# Genshin Chat Hydrogen Diagnóstico

APK experimental de pruebas, basada en `46ce1ff2308e9099e7b9be489f5a9050b2098a46`. Permite comparar tres solicitudes manuales de Gemini Developer API sin historial personal. No es la integración definitiva del modelo en la aplicación principal.

- [Descargar GenshinChat-Hydrogen-Diagnostic.apk](GenshinChat-Hydrogen-Diagnostic.apk?raw=true), con tu cuenta autorizada de GitHub.
- [SHA256SUMS](SHA256SUMS), [validación de esta entrega](VALIDATION.json) e [informe técnico](../../docs/HYDROGEN_DIAGNOSTICS.md).

| Identidad | Valor |
| --- | --- |
| Nombre | Genshin Chat Hydrogen Diagnóstico |
| Versión | `0.0.1-hydrogen-diagnostico.6-debug` |
| versionCode | `6` |
| Paquete Android | `dev.genshinchat.personal.hydrogen` |
| Namespace Java | `dev.genshinchat.personal` |
| Firma | Android Debug; APK v2 verificada |
| Tamaño | 8.695.295 bytes |
| SHA-256 | `656438d7c01d98a56cc8fd9ac8ecc6a6cac9a825ed5d235f822c75ea634811bb` |
| Compatibilidad declarada | Android API 24+, WebView mínimo 111; no equivale a una prueba en tu tablet |

## Instalar junto a las versiones anteriores

1. Descarga el APK completo desde el enlace privado. No guardes una página HTML como si fuera un APK.
2. Comprueba el SHA-256 si dispones de una herramienta de hashes. En PowerShell: `Get-FileHash .\GenshinChat-Hydrogen-Diagnostic.apk -Algorithm SHA256`.
3. Instálalo siguiendo el procedimiento normal de tu tablet. Abre **Genshin Chat Hydrogen Diagnóstico** y completa su onboarding.
4. Conserva las instalaciones `.personal`, `.testing` y `.diagnostic`. No hay que desinstalarlas ni borrar sus datos. La instalación Hydrogen tiene su propio sandbox y no importa conversaciones ni credenciales.

Esta APK es debug y permite capturas; no compartas una clave mostrada en pantalla. No se incluye un keystore privado en Git. La firma debug de una recompilación puede ser diferente: no fuerces una desinstalación para resolver un conflicto de actualización.

## Ejecutar las pruebas una sola vez por sesión

1. Guarda la clave directamente en **Ajustes** de esta instalación, cuando decidas realizar la prueba. No la envíes al agente, GitHub o un informe.
2. En **Diagnóstico de conexión Gemini**, comprueba que aparecen `gemini-4-hydrogen`, API `v1` y razonamiento `LOW`. Pulsa **Iniciar sesión de diagnóstico**: esta acción es local.
3. Pulsa **1. Consultar modelo (GET)**. HTTP 200 con `METADATA_OK` verifica metadatos y capacidad anunciada; todavía no demuestra generación.
4. Espera a que termine y transcurran **60 segundos**. Pulsa **2. Generación mínima (POST)**, sin personalidad ni historial.
5. **Solo si aparece `TEXT_OK`**, espera otros 60 segundos y pulsa **3. Generación Varesa (POST)**. Usa la personalidad estática original y un saludo fijo, sin perfil ni historial personal. No hace falta que la respuesta mínima sea literalmente `OK`: basta con que el cliente reciba texto válido.
6. Pulsa **Copiar informe anonimizado** y **Finalizar sesión**. Si el POST mínimo falla o no contiene texto válido, Varesa queda bloqueada: copia el informe con **2/3 intentos** y finaliza. No reinicies sesiones para insistir antes de revisar el resultado.

Utiliza únicamente este panel para la comparación. No se ha validado la conversación multiturno de Hydrogen ni se ha añadido un selector de modelos. Las apps originales conservan su funcionamiento y sus datos.

Ambos POST mantienen `maxOutputTokens: 1024`, razonamiento `LOW`, conexión 15000 ms y lectura 60000 ms. No hay fallback, reintentos automáticos de aplicación, streaming, continuación automática, herramientas ni Grounding. El presupuesto incluye razonamiento: `MAX_TOKENS` sin texto puede ocurrir incluso con LOW y bloquea la tercera prueba.

## Qué compartir

Comparte únicamente **Copiar informe anonimizado**. Contiene versión, modelo/API/LOW, intentos, HTTP si llegó, duración, etapa, código y finalización. No contiene clave, cabeceras, nombres, prompts, personalidad ni texto generado. El informe se copia al portapapeles local por acción explícita; no se envía automáticamente.

Un `READ_TIMEOUT` sin respuesta HTTP es un timeout local, no HTTP 503 ni 504. La espera de lectura no es un plazo global y no cancela necesariamente el procesamiento remoto o el consumo de cuota.

## Validación y condiciones

Comprobados en cloud: tipos, lint, **73 pruebas TypeScript, 17 de navegador, 19 Java/JVM y 166 aserciones con transporte/almacén simulados**. Compilados el APK debug y la instrumentación; inspeccionados firma, paquete, permisos, respaldo/TLS, 28 assets web y patrones conocidos de secretos. Android lint: cero errores y un aviso de recurso Capacitor no utilizado.

Las **siete pruebas instrumentadas se compilaron pero no se ejecutaron** por falta de dispositivo/emulador operativo. Quedan pendientes instalación, Keystore/puente/portapapeles reales, red/TLS y generaciones autenticadas desde la tablet. No se usaron claves reales ni se llamó a Gemini desde cloud.

Google documenta Hydrogen en nivel gratuito con cuotas; también existe nivel de pago. La documentación no garantiza el acceso, cuota, latencia ni coste de tu proyecto. Revisa sus condiciones antes de enviar. No se ha activado facturación ni un servicio externo.

Reproducción con Node 24.22.1, pnpm 11.25.0, JDK 21 y SDK 36:

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm android:sync
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleDebugAndroidTest --max-workers=2
```

Con las herramientas cloud ya preparadas, el helper `python scripts/android_cloud.py` configura JDK, SDK, proxy y CA exclusivamente para la compilación. La salida es `android/app/build/outputs/apk/debug/app-debug.apk`. Para inspeccionarla: `python tests/security/inspect_hydrogen.py <APK> <directorio-de-informes>`.
