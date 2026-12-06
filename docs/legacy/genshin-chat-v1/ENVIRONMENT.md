# Entorno de desarrollo

Checkout local: `/workspace/genshin-chat-project-0.0.1`. No se creó un worktree ni se hicieron operaciones remotas de Git durante la implementación.

Se prepararon dependencias con pnpm, JDK 21 completo, Android SDK 36, Build Tools 35/36, Gradle 8.14.3, Chromium, y herramientas de emulador. El script de instalación se repitió con lockfile congelado. Los procesos no forman parte de una restauración del filesystem.

`install_script` y `start_skill` fueron guardados en el borrador de configuración del entorno. Incluyen la ruta del checkout, preparación reproducible, arranque de Vite, controles de disponibilidad, comandos Android, separación entre archivos retenidos y procesos, y la prohibición de crear worktrees o publicar código sin petición expresa.

Para activar ese borrador en futuras tareas, el producto requiere revisar y guardar los cambios en la configuración del entorno y después publicar **el entorno**. Ninguna de esas acciones se ha ejecutado aquí. Este guardado no constituye un push, una publicación del APK ni la auditoría pendiente. No se afirma que ya se haya validado una restauración en una tarea nueva.

También quedó propuesta la incorporación de `ai.google.dev`, `developer.android.com` y `capacitorjs.com` a la red restringida para consultar documentación oficial. Guardar el borrador no aplica la política a esta instancia. El acceso a `ai.google.dev` seguía rechazado por el proxy al comprobarlo; no se han reemplazado los presets de gestores de paquetes existentes.

No hay requisitos de API Key en variables del entorno: la clave personal solo se introduce por el propietario dentro del APK. El acceso a Gemini del teléfono depende de la conexión del teléfono, no de la lista de dominios cloud del compilador.
