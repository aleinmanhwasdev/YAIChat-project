# Base de datos de Alpha 01

El esquema 1 es el DDL que la app empaqueta en Android. Define perfil y ajustes, proveedores y catálogos, personajes, conversaciones, mensajes, recuerdos y el registro de importación V1. Las relaciones y restricciones están descritas junto a la arquitectura. [Esquema SQL](../../android/app/src/main/assets/yaichat/schema-1.sql) · [Relaciones](../architecture/YAICHAT_V2_ARQUITECTURA.md#persistencia-y-relaciones)

SQLite se abre mediante SQLCipher 4.21.0 y AndroidX SQLite. Android Keystore protege la llave de la base. Las fotos se guardan como miniaturas cifradas en la base y las API Keys permanecen en almacenes nativos por proveedor. [Implementación Android](../../android/app/src/main/java/dev/genshinchat/personal/YaiDatabase.java) · [Seguridad](../security/README.md)

El importador opera sobre una copia privada preparada de JSON V1. Valida integridad, revierte ante errores y registra una huella para identificar un inventario ya importado. Se comprobó con datos ficticios. Alpha 01 se instala en un sandbox distinto y carece de un flujo para importar datos personales desde V1. [Importador](../../android/app/src/main/java/dev/genshinchat/personal/LegacyImport.java) · [Resultados](../testing/README.md)
