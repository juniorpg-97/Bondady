import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { Prisma, Rol } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CrearUsuarioDto, EditarPersonalDto, RegistroClienteDto } from './usuarios.dto.js';

export const usuarioPublico = {
  id: true, nombre: true, email: true, rol: true, activo: true, creadoEn: true,
} satisfies Prisma.UsuarioSelect;

@Injectable()
export class UsuariosService {
  constructor(private readonly db: PrismaService) {}

  async crear(...[dto, rol]: [RegistroClienteDto, typeof Rol.CLIENTE] | [CrearUsuarioDto, typeof Rol.PERSONAL]) {
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      return await this.db.usuario.create({
        data: {
          nombre: dto.nombre,
          email: dto.email,
          passwordHash,
          rol,
          ...(rol === Rol.CLIENTE && { celular: dto.celular, tarjeta: { create: { codigo: randomBytes(32).toString('base64url') } } }),
        },
        select: usuarioPublico,
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  listarPersonal() {
    return this.db.usuario.findMany({
      where: { rol: Rol.PERSONAL },
      select: usuarioPublico,
      orderBy: [{ creadoEn: 'desc' }, { id: 'asc' }],
    });
  }

  async editarPersonal(id: string, dto: EditarPersonalDto & { activo?: boolean }) {
    const { password, ...data } = dto;
    try {
      return await this.db.usuario.update({
        where: { id, rol: Rol.PERSONAL },
        data: { ...data, ...(password !== undefined && { passwordHash: await bcrypt.hash(password, 12) }) },
        select: usuarioPublico,
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private handleWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('El correo ya está registrado');
      if (error.code === 'P2025') throw new NotFoundException('Cuenta de personal no encontrada');
    }
    throw error;
  }
}
