import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import bcrypt from 'bcrypt';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PrismaService } from '../dist/src/prisma/prisma.module.js';

const testUrl = process.env.TEST_DATABASE_URL;
const run = randomUUID();
const password = 'clave-de-prueba-2026';
const imagenUrl = 'https://example.com/mascota.png';

describe.skipIf(!testUrl)('API con PostgreSQL', () => {
  let app: INestApplication;
  let db: PrismaService;
  let admin: string;
  let personal: string;
  let cliente: string;
  let otro: string;
  let tarjetaId: string;
  let codigo: string;
  let otroId: string;
  let otroTarjetaId: string;

  function api() {
    return request(app.getHttpServer());
  }

  function bearer(token: string) {
    return { Authorization: 'Bearer ' + token };
  }

  async function login(email: string) {
    const response = await api().post('/auth/login').send({ email, password }).expect(200);
    expect(response.body.usuario).not.toHaveProperty('passwordHash');
    expect(response.body.token).toEqual(expect.any(String));
    return response.body.token as string;
  }

  async function registrar(alias: string) {
    const email = alias + '+' + run + '@example.com';
    const registro = await api().post('/auth/registro-cliente').send({
      nombre: alias + ' Prueba', celular: '987 654 321', email, password,
    }).expect(201);
    expect(registro.body).toMatchObject({ email, rol: 'CLIENTE' });
    expect(registro.body).not.toHaveProperty('passwordHash');
    const token = await login(email);
    const tarjeta = await api().get('/tarjetas/mi-tarjeta').set(bearer(token)).expect(200);
    return { token, tarjeta: tarjeta.body };
  }

  beforeAll(async () => {
    const url = new URL(testUrl!);
    if (!decodeURIComponent(url.pathname).endsWith('_test')) {
      throw new Error('TEST_DATABASE_URL debe apuntar a una base dedicada con nombre terminado en _test');
    }
    process.env.DATABASE_URL = testUrl;
    process.env.JWT_SECRET = 'secreto-exclusivo-de-integracion-2026';
    process.env.CORS_ORIGINS = 'http://localhost:5173';
    // Import the compiled app so Nest receives TypeScript decorator metadata.
    const { AppModule } = await import('../dist/src/app.module.js');
    const { configurarApp } = await import('../dist/src/app.js');
    const { PrismaService } = await import('../dist/src/prisma/prisma.module.js');
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    configurarApp(app);
    await app.listen(0, '127.0.0.1');
    db = app.get(PrismaService);

    const email = 'admin+' + run + '@example.com';
    await db.usuario.create({
      data: { nombre: 'Admin', email, rol: 'ADMINISTRADOR', passwordHash: await bcrypt.hash(password, 4) },
    });
    admin = await login(email);

    const emailPersonal = 'personal+' + run + '@example.com';
    await api().post('/usuarios/personal').set(bearer(admin))
      .send({ nombre: 'Caja', email: emailPersonal, password }).expect(201);
    personal = await login(emailPersonal);

    const principal = await registrar('cliente');
    cliente = principal.token;
    tarjetaId = principal.tarjeta.id;
    codigo = principal.tarjeta.codigo;
    const secundario = await registrar('otro');
    otro = secundario.token;
    otroId = secundario.tarjeta.usuarioId;
    otroTarjetaId = secundario.tarjeta.id;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('publica Swagger y limita CORS al origen configurado', async () => {
    await api().get('/api/docs/').expect(200).expect('Content-Type', /html/);
    const spec = await api().get('/api/docs-json').expect(200);
    expect(spec.body.paths['/recompensas/{id}/canjes'].post.security).toEqual([{ bearer: [] }]);
    expect(spec.body.components.schemas.CanjeDto.required).toEqual(expect.arrayContaining(['tarjetaId', 'claveOperacion']));
    await api().get('/productos/publicos').set('Origin', 'http://localhost:5173')
      .expect('Access-Control-Allow-Origin', 'http://localhost:5173');
    const crossOrigin = await api().get('/productos/publicos').set('Origin', 'https://example.net');
    expect(crossOrigin.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('aplica 401 y 403, y aísla la tarjeta y el historial de cada cliente', async () => {
    await api().get('/auth/me').expect(401);
    await api().get('/auth/me').set(bearer('invalido')).expect(401);
    await api().get('/auth/me').set(bearer(cliente)).expect(200);
    await api().get('/usuarios/personal').set(bearer(personal)).expect(403);
    await api().get('/tarjetas/codigo/' + codigo).expect(401);
    await api().get('/tarjetas/codigo/' + codigo).set(bearer(otro)).expect(403);
    await api().get('/tarjetas/mi-tarjeta').set(bearer(otro)).expect(200)
      .expect(({ body }) => expect(body.id).toBe(otroTarjetaId));
    await api().get('/tarjetas/mi-tarjeta').set(bearer(personal)).expect(403);
    await api().get('/tarjetas/codigo/' + codigo).set(bearer(personal)).expect(200)
      .expect(({ body }) => expect(body.id).toBe(tarjetaId));
    const compra = { claveOperacion: run + '-aislamiento', motivo: 'Compra' };
    await api().post('/tarjetas/' + tarjetaId + '/movimientos').set(bearer(otro)).send(compra).expect(403);
    await api().post('/tarjetas/' + tarjetaId + '/movimientos').set(bearer(personal)).send(compra).expect(201);
    await api().get('/tarjetas/mi-tarjeta/movimientos?pagina=1&limite=1').set(bearer(otro)).expect(200)
      .expect(({ body }) => expect(body).toEqual({ datos: [], total: 0, pagina: 1, limite: 1 }));
  });

  it('registra una sola tarjeta por cliente y revierte el usuario si falla su tarjeta', async () => {
    const email = 'atomico+' + run + '@example.com';
    const registrarDuplicado = () => api().post('/auth/registro-cliente').send({ nombre: 'Cliente Prueba', celular: '987 654 321', email, password });
    await api().post('/auth/registro-cliente').send({ nombre: 'Cliente Prueba', celular: '987 654 321', email, password, rol: 'ADMINISTRADOR' }).expect(400);
    const resultados = await Promise.all([registrarDuplicado(), registrarDuplicado()]);
    expect(resultados.map(({ status }) => status).sort()).toEqual([201, 409]);
    const usuarios = await db.usuario.findMany({ where: { email }, include: { tarjeta: true } });
    expect(usuarios).toHaveLength(1);
    expect(usuarios[0].tarjeta?.codigo).toMatch(/^[\w-]{43}$/);

    // A duplicate QR forces the nested card write to fail inside the same transaction.
    const rollbackEmail = 'rollback+' + run + '@example.com';
    await expect(db.usuario.create({
      data: {
        nombre: 'Rollback', email: rollbackEmail, rol: 'CLIENTE', passwordHash: 'fixture',
        tarjeta: { create: { codigo } },
      },
    })).rejects.toMatchObject({ code: 'P2002' });
    expect(await db.usuario.count({ where: { email: rollbackEmail } })).toBe(0);
  });

  it('edita un perfil existente, valida el correo y conserva su tarjeta', async () => {
    const foto = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#abc123' },
    }).png().toBuffer();
    const ruta = '/perfil';
    await api().get(ruta).expect(401);
    await api().get(ruta).set(bearer(personal)).expect(403);
    await api().get(ruta).set(bearer(cliente)).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ nombre: 'cliente Prueba', celular: '987 654 321', foto: null, fechaNacimiento: null });
    });
    const datos = {
      nombre: 'Titular actualizado', celular: '001 987 654', fechaNacimiento: '1995-08-16',
      email: 'actualizado+' + run + '@example.com',
    };
    await api().put(ruta).set(bearer(cliente)).send(datos).expect(400);
    await api().put(ruta).set(bearer(cliente)).send({ ...datos, passwordActual: 'incorrecta' }).expect(400);
    await api().put(ruta).set(bearer(cliente))
      .send({ ...datos, email: 'otro+' + run + '@example.com', passwordActual: password }).expect(409);
    const editado = await api().put(ruta).set(bearer(cliente))
      .field({ ...datos, passwordActual: password })
      .attach('foto', foto, { filename: 'titular.png', contentType: 'image/png' }).expect(200);
    expect(editado.body).toMatchObject({
      ...datos, fechaNacimiento: '1995-08-16T00:00:00.000Z',
      foto: expect.stringMatching(/^data:image\/webp;base64,/),
    });
    await api().get(ruta).set(bearer(cliente)).expect(200).expect(({ body }) => expect(body).toEqual(editado.body));
    await api().get('/auth/me').set(bearer(cliente)).expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ nombre: datos.nombre, email: datos.email }));
    await login(datos.email);
    await api().post('/auth/login').send({ email: 'cliente+' + run + '@example.com', password }).expect(401);
    await api().get('/tarjetas/mi-tarjeta').set(bearer(cliente)).expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ id: tarjetaId, codigo, usuario: { nombre: datos.nombre } }));
  });

  it('guarda dos mascotas con fotos y aísla las operaciones entre cuentas', async () => {
    const ruta = '/perfil/mascotas';
    const foto = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#123abc' },
    }).png().toBuffer();
    const datos = { nombre: 'Luna', raza: 'Mestiza', sexo: 'HEMBRA', fechaNacimiento: '2024-04-05' };
    await api().post(ruta).send(datos).expect(401);
    await api().post(ruta).set(bearer(cliente)).send({ ...datos, fechaNacimiento: '2024-02-30' }).expect(400);
    await api().post(ruta).set(bearer(cliente)).send({ ...datos, edadMeses: 5 }).expect(400);
    await api().post(ruta).set(bearer(cliente)).field(datos)
      .attach('foto', foto, { filename: 'foto.jpg', contentType: 'image/jpeg' }).expect(400);
    await api().post(ruta).set(bearer(cliente)).field(datos)
      .attach('foto', Buffer.alloc(3 * 1024 * 1024 + 1), 'grande.png').expect(413);
    const luna = await api().post(ruta).set(bearer(cliente)).field(datos)
      .attach('foto', foto, 'luna.png').expect(201);
    const sol = await api().post(ruta).set(bearer(cliente))
      .field({ ...datos, nombre: 'Sol', sexo: 'MACHO', fechaNacimiento: '', edadMeses: '7' })
      .attach('foto', foto, 'sol.png').expect(201);
    expect(luna.body.foto).toMatch(/^data:image\/webp;base64,/);
    expect(sol.body).toMatchObject({ edadMeses: 7, foto: luna.body.foto });
    await api().get(ruta).set(bearer(cliente)).expect(200)
      .expect(({ body }) => expect(body).toEqual([luna.body, sol.body]));
    await api().get(ruta).set(bearer(otro)).expect(200, []);
    const id = luna.body.id as string;
    await api().put(ruta + '/' + id).set(bearer(otro)).send(datos).expect(404);
    await api().delete(ruta + '/' + id).set(bearer(otro)).expect(404);
    await api().put(ruta + '/' + id).set(bearer(cliente)).send({ ...datos, raza: 'Poodle' }).expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ raza: 'Poodle', foto: luna.body.foto }));
    await api().delete(ruta + '/' + id).set(bearer(cliente)).expect(204);
    await api().get(ruta).set(bearer(cliente)).expect(200)
      .expect(({ body }) => expect(body).toEqual([sol.body]));
  });

  it('muestra únicamente productos activos y promociones vigentes', async () => {
    const producto = await api().post('/productos').set(bearer(admin)).send({
      nombre: run, descripcion: 'prueba', imagenUrl, precio: 12.5,
    }).expect(201);
    await api().get('/productos/publicos').expect(200)
      .expect(({ body }) => expect(body).toEqual(expect.arrayContaining([expect.objectContaining({ id: producto.body.id })])));
    await api().patch('/productos/' + producto.body.id + '/estado').set(bearer(admin))
      .send({ activo: false }).expect(200);
    await api().get('/productos/publicos').expect(200)
      .expect(({ body }) => expect(body).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: producto.body.id })])));

    const ahora = Date.now();
    const promo = async (desde: number, hasta: number) => api().post('/promociones').set(bearer(admin)).send({
      nombre: run, descripcion: 'prueba', imagenUrl,
      desde: new Date(ahora + desde).toISOString(), hasta: new Date(ahora + hasta).toISOString(),
    }).expect(201);
    const [vigente, futura, vencida, inactiva] = await Promise.all([
      promo(-60000, 60000), promo(60000, 120000), promo(-120000, -60000), promo(-60000, 60000),
    ]);
    await api().patch('/promociones/' + inactiva.body.id + '/estado').set(bearer(admin)).send({ activo: false }).expect(200);
    await api().patch('/promociones/' + futura.body.id).set(bearer(admin))
      .send({ hasta: new Date(ahora).toISOString() }).expect(400);
    const publicas = await api().get('/promociones/publicas').expect(200);
    expect(publicas.body.filter((item: { nombre: string }) => item.nombre === run)).toMatchObject([{ id: vigente.body.id }]);
    expect(publicas.body).not.toContainEqual(expect.objectContaining({ id: vencida.body.id }));
  });

  it('acredita y canjea una sola vez al reintentar, incluso en paralelo', async () => {
    const compra = { claveOperacion: run + '-reintento', motivo: 'Compra elegible' };
    const acreditar = () => api().post('/tarjetas/' + otroTarjetaId + '/movimientos')
      .set(bearer(personal)).send(compra).expect(201);
    const [primera, reintento] = await Promise.all([acreditar(), acreditar()]);
    expect(primera.body).toEqual(reintento.body);
    expect(primera.body.delta).toBe(1);
    await api().post('/tarjetas/' + otroTarjetaId + '/movimientos').set(bearer(personal))
      .send({ ...compra, motivo: 'Otra compra' }).expect(409);

    const recompensa = await api().post('/recompensas').set(bearer(admin)).send({
      nombre: run, descripcion: 'prueba', imagenUrl, costoSellos: 1,
    }).expect(201);
    const path = '/recompensas/' + recompensa.body.id + '/canjes';
    const payload = { tarjetaId: otroTarjetaId, claveOperacion: run + '-canje' };
    await api().post(path).set(bearer(otro)).send(payload).expect(403);
    const redimir = () => api().post(path).set(bearer(personal)).send(payload).expect(201);
    const [canje, repetido] = await Promise.all([redimir(), redimir()]);
    expect(canje.body).toEqual(repetido.body);
    expect(canje.body.delta).toBe(-1);
    await api().patch('/recompensas/' + recompensa.body.id + '/estado').set(bearer(admin)).send({ activo: false }).expect(200);
    expect((await redimir()).body).toEqual(canje.body);
    const tarjeta = await db.tarjeta.findUniqueOrThrow({ where: { usuarioId: otroId }, include: { movimientos: true } });
    expect(tarjeta.saldo).toBe(0);
    expect(tarjeta.movimientos).toHaveLength(2);
  });

  it('permite un solo canje concurrente cuando hay saldo para uno', async () => {
    const nuevo = await registrar('concurrente');
    const id = nuevo.tarjeta.id as string;
    await api().post('/tarjetas/' + id + '/movimientos').set(bearer(admin))
      .send({ motivo: 'Compra', claveOperacion: run + '-saldo' }).expect(201);

    const recompensa = await api().post('/recompensas').set(bearer(admin)).send({
      nombre: 'Concurrencia ' + run, descripcion: '', imagenUrl, costoSellos: 1,
    }).expect(201);
    const canjear = (sufijo: string) => api().post('/recompensas/' + recompensa.body.id + '/canjes')
      .set(bearer(personal)).send({ tarjetaId: id, claveOperacion: run + sufijo });
    const resultados = await Promise.all([canjear('-c1'), canjear('-c2')]);
    expect(resultados.map(({ status }) => status).sort()).toEqual([201, 409]);
    const tarjeta = await db.tarjeta.findUniqueOrThrow({ where: { id }, include: { movimientos: true } });
    expect(tarjeta.saldo).toBe(0);
    expect(tarjeta.movimientos.map(({ delta }) => delta).sort()).toEqual([-1, 1]);
  });

  it('invalida el token del personal al desactivar su cuenta', async () => {
    const cuenta = await api().get('/auth/me').set(bearer(personal)).expect(200);
    await api().patch('/usuarios/personal/' + cuenta.body.id + '/estado').set(bearer(admin))
      .send({ activo: false }).expect(200);
    await api().get('/auth/me').set(bearer(personal)).expect(401);
    await api().post('/auth/login').send({ email: cuenta.body.email, password }).expect(401);
  });
});
