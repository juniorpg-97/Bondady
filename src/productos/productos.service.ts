import { Injectable, NotFoundException } from '@nestjs/common';
import { datosContenido } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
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

  async crear(dto: CrearProductoDto, foto?: Archivo) {
    return this.db.producto.create({ data: { imagenUrl: '', ...await datosContenido(dto, foto) } });
  }

  async editar(id: string, dto: EditarProductoDto & { activo?: boolean }, foto?: Archivo) {
    const datos = await datosContenido(dto, foto);
    try {
      return await this.db.producto.update({ where: { id }, data: datos });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Registro no encontrado');
      }
      throw error;
    }
  }

}
