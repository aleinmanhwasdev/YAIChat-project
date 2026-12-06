# Inventario inicial y organización del repositorio

Inventario del 6 de diciembre de 2026. La base de esta misión es el commit `720f717` de `feat/yaichat-v2-foundation`. Se revisaron las referencias de Git, GitHub Releases, los documentos rastreados, la configuración de compilación y las referencias de la copia de trabajo.

## Ramas y referencias

| Referencia antes de los cambios | Commit | Contenido |
| --- | --- | --- |
| `main` | `207ed3d` | Genshin Chat `0.0.1-seguridad.3`, con informes de auditoría y remediación V1. |
| `feat/yaichat-v2-foundation` | `720f717` | Fundamentos de YAIChat V2, esquema 1 e informes de arquitectura y Fase 2. |
| `delivery/yaichat-alpha-01` | `676665b` | APK original de Alpha 01 y lista SHA-256 en dos archivos añadidos desde `720f717`. |
| `testing/pre-release` | `e293ac0` | Rama histórica V1 con ajustes de formatos de credenciales y APK de prueba independiente. [Informe](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/e293ac034b7d51ef6d2d3d085b89662d96c599c5/docs/TESTING_PRE_RELEASE_RESULTS.md) · [Entrega](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/e293ac034b7d51ef6d2d3d085b89662d96c599c5/testing/pre-release) |
| `testing/gemini-diagnostics` | `46ce1ff` | Rama histórica V1 de diagnóstico de Gemini y su APK independiente. [Informe](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/46ce1ff2308e9099e7b9be489f5a9050b2098a46/docs/GEMINI_DIAGNOSTICS.md) · [Entrega](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/46ce1ff2308e9099e7b9be489f5a9050b2098a46/testing/gemini-diagnostics) |
| `testing/hydrogen-diagnostics` | `d891224` | Rama histórica V1 de diagnóstico Hydrogen y su APK independiente. [Informe](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/blob/d891224c8fffd2eabbabe411430c17100a822c5b/docs/HYDROGEN_DIAGNOSTICS.md) · [Entrega](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/d891224c8fffd2eabbabe411430c17100a822c5b/testing/hydrogen-diagnostics) |
| `work` | `207ed3d` | Rama local de trabajo. La referencia local `origin/main` apuntaba al mismo commit. |

Git reportó una etiqueta remota, `v0.0.1-seguridad.3-unsigned`, en `207ed3d`. GitHub reportó dos releases sin adjuntos. La pre-release histórica de V1 ya está publicada y el borrador Alpha 01 conserva el tag previsto `yaichat-v2.0.0-alpha.1`. Ese tag aún no existe en Git al momento del inventario. [Fichas de distribución](../releases/README.md)

## Archivos y clasificación

| Área | Inventario inicial | Disposición |
| --- | --- | --- |
| Presentación | El `README.md` de raíz conservaba la presentación V1 con un enlace a Fase 2. `docs/README.md` seguía llamando vigente a V1. | Se archivaron ambos como históricos y se crearon entradas vigentes de YAIChat. |
| Arquitectura | `ARCHITECTURE.md`, `docs/PERSONALIDADES.md` y `docs/PROVIDER.md` describían V1 y Gemini. `docs/YAICHAT_V2_ARQUITECTURA.md` describía V2 y los tres proveedores. | Arquitectura V2 en `architecture/`, guías originales en el archivo V1 y un enlace de compatibilidad para la referencia a `docs/PROVIDER.md` desde Java. |
| Desarrollo | `docs/ENTREGA.md` y `docs/ENVIRONMENT.md` correspondían al trabajo V1. `docs/YAICHAT_V2_FASE_2.md` describía la implementación de la Alpha y su entrega inicial fuera de Git. | V1 se archivó. El informe V2 se movió a `development/` con enlace a la distribución posterior. Se recuperó el informe original de Fase 1 de la copia de trabajo y se enlazó su código de referencia en `207ed3d`. |
| Auditoría y seguridad | `SECURITY_NOTES.md`, `SECURITY_AUDIT.md`, `docs/SECURITY_REMEDIATION_PLAN.md` y `docs/SECURITY_REMEDIATION_RESULTS.md`. | Archivo V1 con alcance, resultados y veredictos originales. La guía vigente de V2 distingue controles observados y pruebas pendientes. |
| Pruebas | `TESTING.md`, apartados de evidencia de los informes V1 y V2, suites en `tests/` y pruebas nativas en Android. | Se archivó el registro V1 y se añadió un resumen V2 enlazado a Fase 2. Las suites quedaron en sus rutas. |
| Esquema | `android/app/src/main/assets/yaichat/schema-1.sql` es un recurso empaquetado. V1 documentaba persistencia privada en JSON. | El DDL se enlaza desde `database/`. El DDL y los archivos de compilación conservan sus rutas. |
| Avisos y licencias | `THIRD_PARTY_NOTICES.md` y `licenses/`, con fuentes de V1 y licencias de SQLCipher de V2. | Se conservaron y se enlazaron desde la presentación. |
| Configuración | `package.json`, lockfile, `pnpm-workspace.yaml`, Node y mise, TypeScript, Vite, Capacitor, Playwright, Vitest, Gradle y los XML Android de seguridad. Se revisaron también las reglas de exclusión y atributos Git. | Se conserva la configuración base, los scripts, los recursos y las dependencias. La base revisada carecía de workflows versionados. |

La guía V1 y el antiguo README repetían el estado de la pre-release y remitían a informes más detallados. Son entradas históricas, junto a los informes que sustentan sus afirmaciones. Se actualizaron enlaces relativos afectados por los traslados. Las rutas a evidencias locales que no están en Git se mantienen como texto en los informes, para referencia histórica. Las copias exactas anteriores al traslado siguen legibles en el commit base. [Documentos antes de la reorganización](https://github.com/aleinmanhwasdev/genshin-chat-project-0.0.1/tree/720f7176afd995fc9b77d47c50b0caa6d8107339) · [Guía histórica](../legacy/genshin-chat-v1/DOCUMENTATION.md)

## Estructura resultante

```text
README.md
ROADMAP.md
CHANGELOG.md
THIRD_PARTY_NOTICES.md
licenses/
docs/
├── README.md
├── PROVIDER.md
├── architecture/
├── database/
├── development/
├── legacy/
│   └── genshin-chat-v1/
├── releases/
├── security/
└── testing/
src/
android/
tests/
```

El código, los recursos, las suites y la configuración de compilación siguen en sus directorios originales. El binario de Alpha 01 se consulta en la rama de entrega. [Índice técnico](../README.md) · [Centro de APK](../releases/README.md)
