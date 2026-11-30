import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import sharp from 'sharp';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import type { EditarPerfilDto, GuardarMascotaDto } from './perfil.dto.js';
import { usuarioPublico } from './usuarios.service.js';

export const limiteFoto = 3 * 1024 * 1024;
type Archivo = { buffer: Buffer; mimetype: string; size: number };
const formatos = new Map([['image/jpeg', 'jpeg'], ['image/png', 'png'], ['image/webp', 'webp']]);
const perfilSelect = { ...usuarioPublico, celular: true, fechaNacimiento: true, foto: true } satisfies Prisma.UsuarioSelect;

function conFoto<T extends { foto: Uint8Array | null }>(registro: T) {
  const { foto, ...datos } = registro;
  return { ...datos, foto: foto ? `data:image/webp;base64,${Buffer.from(foto).toString('base64')}` : null };
}

function fechaNacimiento(valor: string) {
  if (!valor) return null;
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor ||
      fecha.getUTCFullYear() < 1900 || valor > hoy()) {
    throw new BadRequestException('La fecha de nacimiento no es válida');
  }
  return fecha;
}

function hoy() {
  const partes = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find(parte => parte.type === tipo)?.value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

async function guardarFoto(archivo?: Archivo) {
  if (!archivo) return undefined;
  const formato = formatos.get(archivo.mimetype);
  if (!formato || !archivo.size || archivo.size > limiteFoto) {
    throw new BadRequestException('Elige una foto JPEG, PNG o WebP de hasta 3 MB');
  }
  try {
    const imagen = sharp(archivo.buffer, { limitInputPixels: 40_000_000 });
    if ((await imagen.metadata()).format !== formato) throw new Error('Formato distinto');
    return new Uint8Array(await imagen.rotate().resize(640, 640, {
      fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: 82 }).toBuffer());
  } catch {
    throw new BadRequestException('La foto está dañada, no coincide con su tipo o supera el tamaño permitido');
  }
}

@Injectable()
export class PerfilService {
  constructor(private readonly db: PrismaService) {}

  async consultar(id: string) {
    return conFoto(await this.db.usuario.findUniqueOrThrow({ where: { id }, select: perfilSelect }));
  }

  async editar(id: string, dto: EditarPerfilDto, archivo?: Archivo) {
    const actual = await this.db.usuario.findUniqueOrThrow({
      where: { id }, select: { email: true, passwordHash: true },
    });
    const cambiaCorreo = dto.email !== actual.email;
    if (cambiaCorreo && (!dto.passwordActual || Buffer.byteLength(dto.passwordActual) > 72 ||
        !await bcrypt.compare(dto.passwordActual, actual.passwordHash))) {
      throw new BadRequestException('Ingresa tu contraseña actual para cambiar el correo');
    }
    const fecha = fechaNacimiento(dto.fechaNacimiento);
    const foto = await guardarFoto(archivo);
    try {
      return conFoto(await this.db.usuario.update({
        where: { id, activo: true, ...(cambiaCorreo && { email: actual.email, passwordHash: actual.passwordHash }) },
        data: {
          nombre: dto.nombre, celular: dto.celular.trim() || null, fechaNacimiento: fecha,
          ...(foto && { foto }), ...(cambiaCorreo && { email: dto.email }),
        },
        select: perfilSelect,
      }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') throw new ConflictException('El correo ya está registrado');
        if (error.code === 'P2025') throw new ConflictException('Tu cuenta cambió. Vuelve a cargar el perfil');
      }
      throw error;
    }
  }

  async listarMascotas(propietarioId: string) {
    const mascotas = await this.db.mascota.findMany({
      where: { propietarioId }, orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    });
    return mascotas.map(conFoto);
  }

  async guardarMascota(propietarioId: string, dto: GuardarMascotaDto, archivo?: Archivo, id?: string) {
    const where = id ? { id, propietarioId } : undefined;
    const actual = where && await this.db.mascota.findUnique({ where, select: { edadMeses: true, edadRegistradaEn: true } });
    if (where && !actual) throw new NotFoundException('Mascota no encontrada');
    const fecha = fechaNacimiento(dto.fechaNacimiento);
    const edadMeses = dto.edadMeses ?? null;
    if ((fecha === null) === (edadMeses === null)) {
      throw new BadRequestException('Indica la fecha de nacimiento o la edad aproximada');
    }
    const edadRegistradaEn = edadMeses === null ? null :
      (actual?.edadMeses === edadMeses && actual.edadRegistradaEn) || new Date(hoy());
    const foto = await guardarFoto(archivo);
    const data = {
      nombre: dto.nombre, raza: dto.raza, sexo: dto.sexo, fechaNacimiento: fecha,
      edadMeses, edadRegistradaEn, ...(foto && { foto }),
    };
    if (!where) return conFoto(await this.db.mascota.create({ data: { ...data, propietarioId } }));
    try {
      return conFoto(await this.db.mascota.update({ where, data }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Mascota no encontrada');
      }
      throw error;
    }
  }

  async eliminarMascota(propietarioId: string, id: string) {
    const { count } = await this.db.mascota.deleteMany({ where: { id, propietarioId } });
    if (!count) throw new NotFoundException('Mascota no encontrada');
  }
}
