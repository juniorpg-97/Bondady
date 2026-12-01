import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { datosContenido } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CrearPromocionDto, EditarPromocionDto } from './promociones.dto.js';

@Injectable()
export class PromocionesService {
  constructor(private readonly db: PrismaService) {}

  listar() {
    return this.db.promocion.findMany({ orderBy: [{ nombre: 'asc' }, { id: 'asc' }] });
  }

  publicas() {
    const ahora = new Date();
    return this.db.promocion.findMany({
      where: { activo: true, desde: { lte: ahora }, hasta: { gt: ahora } },
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    });
  }

  async crear(dto: CrearPromocionDto, foto?: Archivo) {
    const desde = new Date(dto.desde);
    const hasta = new Date(dto.hasta);
    this.validarVigencia(desde, hasta);
    return this.db.promocion.create({ data: { imagenUrl: '', ...await datosContenido(dto, foto), desde, hasta } });
  }

  async editar(id: string, dto: EditarPromocionDto & { activo?: boolean }, foto?: Archivo) {
    const datos = await datosContenido(dto, foto);
    try {
      return await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Promocion" WHERE id = ${id}::uuid FOR UPDATE`;
        const actual = await tx.promocion.findUnique({ where: { id } });
        if (!actual) throw new NotFoundException('Promoción no encontrada');
        const desde = dto.desde === undefined ? actual.desde : new Date(dto.desde);
        const hasta = dto.hasta === undefined ? actual.hasta : new Date(dto.hasta);
        this.validarVigencia(desde, hasta);
        return tx.promocion.update({ where: { id }, data: { ...datos, desde, hasta } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Registro no encontrado');
      }
      throw error;
    }
  }

  private validarVigencia(desde: Date, hasta: Date) {
    if (!(desde < hasta)) throw new BadRequestException('La fecha de inicio debe preceder al fin');
  }
}
