import 'dotenv/config';
import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import Joi from 'joi';
import { PrismaClient, Rol } from '../src/generated/prisma/client.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Configura DATABASE_URL antes de ejecutar el seed');

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (email || password) {
  if (!email || Joi.string().email({ tlds: false }).max(254).validate(email).error ||
      !password || password.length < 10 || Buffer.byteLength(password) > 72) {
    throw new Error('Configura un correo válido y una contraseña de al menos 10 caracteres y hasta 72 bytes');
  }
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const imagenUrl = 'https://placehold.co/640x480/png';
const ahora = new Date();
const dia = 86_400_000;

try {
  await db.$transaction(async (tx) => {
    if (email && password) {
      const existente = await tx.usuario.upsert({
        where: { email },
        create: { id: randomUUID(), email, nombre: 'Administración Bondady', rol: Rol.ADMINISTRADOR, passwordHash: await bcrypt.hash(password, 12) },
        update: {},
        select: { rol: true },
      });
      if (existente.rol !== Rol.ADMINISTRADOR) {
        throw new Error('El correo de administración ya pertenece a una cuenta con otro rol');
      }
    }

    const producto = { nombre: 'Snack de pollo', descripcion: 'Producto de demostración', precio: 8.5, imagenUrl };
    const promocion = {
      nombre: 'Semana Bondady', descripcion: 'Oferta de demostración', imagenUrl,
      desde: ahora, hasta: new Date(ahora.getTime() + 7 * dia),
    };
    const recompensa = { nombre: 'Snack de cortesía', descripcion: 'Recompensa de demostración', costoSellos: 1, imagenUrl };

    await tx.producto.upsert({
      where: { id: 'f0944788-29dd-4931-8bed-000000000001' },
      update: {},
      create: { id: 'f0944788-29dd-4931-8bed-000000000001', ...producto },
    });
    await tx.promocion.upsert({
      where: { id: 'f0944788-29dd-4931-8bed-000000000002' },
      update: {},
      create: { id: 'f0944788-29dd-4931-8bed-000000000002', ...promocion },
    });
    await tx.recompensa.upsert({
      where: { id: 'f0944788-29dd-4931-8bed-000000000003' },
      update: {},
      create: { id: 'f0944788-29dd-4931-8bed-000000000003', ...recompensa },
    });
  });
} catch {
  console.error('No se pudo completar el seed. Revisa la migración y la configuración de la cuenta inicial.');
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
