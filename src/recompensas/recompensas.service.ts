import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CrearRecompensaDto, EditarRecompensaDto } from './recompensas.dto.js';

@Injectable()
export class RecompensasService {
  constructor(private readonly db: PrismaService) {}

  listar() {
    return this.db.recompensa.findMany({ orderBy: [{ nombre: 'asc' }, { id: 'asc' }] });
  }

  crear(dto: CrearRecompensaDto) {
    return this.db.recompensa.create({ data: dto });
  }

  async editar(id: string, dto: EditarRecompensaDto & { activo?: boolean }) {
    try {
      return await this.db.recompensa.update({ where: { id }, data: dto });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Registro no encontrado');
      }
      throw error;
    }
  }

}
