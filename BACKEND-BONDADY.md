# Implementa la API de fidelización de Bondady Pet

Trabaja en la carpeta actual como raíz del repositorio nuevo. Implementa el backend completo para una tienda de mascotas en Juliaca. El cliente verá productos y ofertas en una PWA, se inscribirá al club, descargará su tarjeta y presentará el QR en tienda. El personal registrará progreso y canjes. Entrega código ejecutable, migraciones y pruebas. El frontend y el despliegue quedan fuera de esta tarea.

## Referencias y convenciones

Consulta https://github.com/juniorpg-97/E-commerce/tree/9a0929e74084dc5f9a600fa905fc87ea6919a1c4 como referencia de backend y https://github.com/juniorpg-97/ecommerce-final/tree/1c1fd80817c7c3f9e5a214559ccaf18aa7b568a6 para entender al consumidor Axios. Si el acceso a las referencias está limitado, continúa con las convenciones siguientes. Respeta los archivos existentes.

- Usa npm, NestJS sobre Express, TypeScript estricto, ESM con NodeNext e imports relativos .js. Mantén las versiones de referencia cuando estén disponibles y sean compatibles. Documenta sustituciones. Sin any explícito.
- Organiza src por dominio con module, controller, service y dto. Inyecta servicios por constructor. DTOs de clase con class-validator, class-transformer, ValidationPipe global y PartialType para actualizaciones. Usa Joi para el entorno.
- Usa PostgreSQL, Prisma con adapter-pg, PrismaService, prisma.config.ts, schema, migraciones y seed repetible. JWT Bearer con jsonwebtoken, Passport Local, bcrypt, guardas de sesión y roles. Swagger en /api/docs.
- Limita CORS a los orígenes configurados. Mantén .env fuera de Git y entrega .env.example. Usa configuración externa para credenciales iniciales de administrador. Nunca registres contraseñas o tokens.

## Funciones y contratos

1. Auth y usuarios. POST /auth/registro-cliente crea usuario CLIENTE y tarjeta única en una transacción. POST /auth/login devuelve token y usuario público. GET /auth/me devuelve el perfil autenticado. El registro público asigna el rol en servidor. ADMINISTRADOR gestiona cuentas de PERSONAL.
2. Productos y promociones. GET /productos/publicos muestra el catálogo activo y GET /promociones/publicas las ofertas activas dentro de su vigencia. ADMINISTRADOR crea, lista, edita y desactiva productos, promociones y recompensas. Usa imágenes por URL. Excluye pagos, inventario, carrito y pedidos.
3. Tarjetas. GET /tarjetas/mi-tarjeta devuelve la tarjeta del usuario autenticado, código QR opaco único, progreso y recompensas disponibles. La PWA genera el PNG. GET /tarjetas/codigo/:codigo permite al personal autenticado identificar la tarjeta. El QR por sí solo no concede permisos.
4. Progreso. POST /tarjetas/:id/movimientos permite a PERSONAL o ADMINISTRADOR registrar una compra elegible. GET /tarjetas/mi-tarjeta/movimientos devuelve el historial paginado del cliente. Registra operador, fecha, tarjeta y motivo.
5. Canjes. POST /recompensas/:id/canjes recibe la tarjeta identificada por el personal y una clave de operación. Comprueba disponibilidad y saldo en servidor. Registra el canje y descuenta el costo en una transacción. Protege también las acreditaciones frente a reintentos mediante clave única de operación. Garantiza saldo suficiente ante dos canjes concurrentes.
6. Regla provisional de desarrollo: una compra elegible acumula un sello. Configura en base de datos el número de sellos requerido por cada recompensa. Usa datos demostrativos en el seed y documenta que el negocio debe confirmar la regla. Encapsula el cálculo en el servicio de fidelización.

## Verificación y entrega

Trabaja por incrementos hasta completar todos los módulos. Usa una base de desarrollo o pruebas dedicada. Nunca resetees bases existentes. Documenta en README comandos PowerShell para instalar dependencias, configurar PostgreSQL, generar Prisma Client, aplicar migraciones, poblar datos, ejecutar npm run start:dev y abrir Swagger. Incluye ejemplos de peticiones y respuestas del recorrido registro → consulta de tarjeta → escaneo → acreditación → canje.

Ejecuta generación de Prisma, build, lint y pruebas. Verifica con Vitest y pruebas de integración los permisos 401/403, el aislamiento entre clientes, el registro atómico, la vigencia de ofertas, los reintentos y canjes concurrentes. Si falta PostgreSQL u otro requisito local, completa las comprobaciones independientes y especifica qué verificación quedó pendiente. Al terminar resume módulos, comandos ejecutados, resultados reales y decisiones provisionales.
