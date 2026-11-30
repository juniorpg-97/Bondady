# API de fidelización de Bondady Pet

Backend NestJS sobre Express, TypeScript estricto en ESM con NodeNext, Prisma 7 con `adapter-pg` y PostgreSQL. Se usaron NestJS 11 y Prisma 7 porque los commits de referencia del backend y el consumidor Axios no estuvieron accesibles durante la implementación. La API consume JSON y autentica las rutas privadas con `Authorization: Bearer <token>`.

## Arranque en PowerShell

Requiere Node.js 20.19+ en la línea 20, 22.12+ en la línea 22 o Node.js 24+, npm y un servidor PostgreSQL. Con `psql.exe` en el PATH, ejecuta lo siguiente una vez en tu servidor de desarrollo. `psql` pedirá la contraseña de PostgreSQL y después la del nuevo rol.

```powershell
psql.exe -U postgres -c "CREATE ROLE bondady LOGIN"
psql.exe -U postgres -c '\password bondady'
psql.exe -U postgres -c "CREATE DATABASE bondady_dev OWNER bondady"
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Completa `.env` con `DATABASE_URL` (codifica los caracteres especiales de la contraseña en la URL), el secreto generado en `JWT_SECRET` y los orígenes exactos de la PWA en `CORS_ORIGINS`, separados por comas. Para crear la cuenta inicial, agrega `ADMIN_EMAIL` y `ADMIN_PASSWORD` con al menos 10 caracteres y como máximo 72 bytes. Con ambos campos vacíos, el seed solo crea catálogo de demostración.

```powershell
npm.cmd run prisma:generate
npm.cmd exec -- prisma migrate deploy
npm.cmd run build
npm.cmd exec -- prisma db seed
npm.cmd run start:dev
```

Con el servidor en ejecución, abre Swagger desde otra terminal.

```powershell
Start-Process 'http://localhost:3000/api/docs'
```

El seed conserva la cuenta inicial, los datos de demostración y las ediciones realizadas posteriormente. La vigencia de la promoción de ejemplo se fija al crearla por primera vez. El documento OpenAPI JSON está en `/api/docs-json`.

## Recorrido de ejemplo

Las siguientes respuestas muestran los campos principales. Usa los identificadores que devuelve tu instancia.

| Paso | Petición | Respuesta |
| --- | --- | --- |
| Registrar cliente | `POST /auth/registro-cliente` con `{"nombre":"Rosa","email":"rosa@example.com","password":"clave-local-123"}` | `201 {"id":"<usuario>","nombre":"Rosa","email":"rosa@example.com","rol":"CLIENTE","activo":true}` |
| Iniciar sesión | `POST /auth/login` con `{"email":"rosa@example.com","password":"clave-local-123"}` | `200 {"token":"<jwt>","usuario":{"id":"<usuario>","rol":"CLIENTE"}}` |
| Consultar tarjeta | `GET /tarjetas/mi-tarjeta` con token de Rosa | `200 {"id":"<tarjeta>","codigo":"<código opaco>","saldo":0,"recompensasDisponibles":[]}` |
| Escanear código | `GET /tarjetas/codigo/<codigo>` con token de caja | `200 {"id":"<tarjeta>","saldo":0,"usuario":{"nombre":"Rosa"}}` |
| Acreditar compra | `POST /tarjetas/<tarjeta>/movimientos` con token de caja y `{"claveOperacion":"caja1-18","motivo":"Compra elegible, boleta B001-18"}` | `201 {"id":"<movimiento>","tipo":"COMPRA","tarjetaId":"<tarjeta>","delta":1}` |
| Canjear | `POST /recompensas/<recompensa>/canjes` con token de caja y `{"tarjetaId":"<tarjeta>","claveOperacion":"caja1-19"}` | `201 {"id":"<movimiento>","tipo":"CANJE","tarjetaId":"<tarjeta>","delta":-1}` |
| Consultar historial | `GET /tarjetas/mi-tarjeta/movimientos?pagina=1&limite=20` con token de Rosa | `200 {"datos":[...],"pagina":1,"limite":20,"total":2}` |

Para preparar caja, inicia sesión con la cuenta de administración y crea personal mediante `POST /usuarios/personal` con el mismo formato del registro. La cuenta creada obtiene su propio token. La PWA genera el PNG usando `codigo` como contenido del QR. El escaneo requiere una sesión de personal o administración. Tras la acreditación, la tarjeta devuelve las recompensas activas que el saldo permite canjear. La recompensa de ejemplo cuesta un sello.

El cliente de caja genera una clave globalmente única por operación. Si repite una petición con la misma tarjeta, operador y datos, la API devuelve el movimiento original. Una clave reutilizada con otros datos, una recompensa inactiva o saldo insuficiente devuelve `409`. Las promociones usan fechas ISO 8601 con zona horaria y se publican desde el inicio inclusive hasta el fin exclusivo. La API serializa el precio decimal como cadena en soles.

Administración puede crear y listar en `/usuarios/personal`, `/productos`, `/promociones` y `/recompensas`, editar por ID mediante `PATCH /<colección>/<id>` y cambiar el estado mediante `PATCH /<colección>/<id>/estado` con `{"activo":false}` o `{"activo":true}`.

**Regla provisional.** Una compra elegible acredita un sello. El personal confirma la elegibilidad y la lógica está en `FidelizacionService`. Cada recompensa guarda su propio costo en sellos. Bondady debe confirmar la regla antes de usar la API en producción.

## Verificación

Usa una base de pruebas dedicada cuyo nombre termine en `_test`. La suite agrega filas identificadas por cada ejecución y conserva la base existente.

```powershell
psql.exe -U postgres -c "CREATE DATABASE bondady_test OWNER bondady"
$env:TEST_DATABASE_URL = 'postgresql://bondady:TU_CLAVE@localhost:5432/bondady_test'
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm.cmd run prisma:generate
npm.cmd exec -- prisma migrate deploy
npm.cmd run build
npm.cmd run lint
npm.cmd test
Remove-Item Env:DATABASE_URL, Env:TEST_DATABASE_URL
```

Sin `TEST_DATABASE_URL`, Vitest ejecuta las pruebas de validación y omite la suite HTTP con PostgreSQL.
