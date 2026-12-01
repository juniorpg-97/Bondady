import { Injectable, NotFoundException } from '@nestjs/common';
import { datosContenido } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CrearRecompensaDto, EditarRecompensaDto } from './recompensas.dto.js';

@Injectable()
export class RecompensasService {
  constructor(private readonly db: PrismaService) {}

  listar() {
    return this.db.recompensa.findMany({ orderBy: [{ nombre: 'asc' }, { id: 'asc' }] });
  }

  async crear(dto: CrearRecompensaDto, foto?: Archivo) {
    return this.db.recompensa.create({ data: { imagenUrl: '', ...await datosContenido(dto, foto) } });
  }

  async editar(id: string, dto: EditarRecompensaDto & { activo?: boolean }, foto?: Archivo) {
    const datos = await datosContenido(dto, foto);
    try {
      return await this.db.recompensa.update({ where: { id }, data: datos });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Registro no encontrado');
      }
      throw error;
    }
  }

}
