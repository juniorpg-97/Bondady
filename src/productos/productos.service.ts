import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CrearProductoDto, EditarProductoDto } from './productos.dto.js';

@Injectable()
export class ProductosService {
  constructor(private readonly db: PrismaService) {}

  listar() {
    return this.db.producto.findMany({ orderBy: [{ nombre: 'asc' }, { id: 'asc' }] });
  }

  publicos() {
    return this.db.producto.findMany({
      where: { activo: true },
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    });
  }

  crear(dto: CrearProductoDto) {
    return this.db.producto.create({ data: dto });
  }

  async editar(id: string, dto: EditarProductoDto & { activo?: boolean }) {
    try {
      return await this.db.producto.update({ where: { id }, data: dto });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Registro no encontrado');
      }
      throw error;
    }
  }

}
