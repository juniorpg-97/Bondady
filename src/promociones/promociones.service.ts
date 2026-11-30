import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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

  crear(dto: CrearPromocionDto) {
    const desde = new Date(dto.desde);
    const hasta = new Date(dto.hasta);
    this.validarVigencia(desde, hasta);
    return this.db.promocion.create({ data: { ...dto, desde, hasta } });
  }

  async editar(id: string, dto: EditarPromocionDto & { activo?: boolean }) {
    try {
      return await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Promocion" WHERE id = ${id}::uuid FOR UPDATE`;
        const actual = await tx.promocion.findUnique({ where: { id } });
        if (!actual) throw new NotFoundException('Promoción no encontrada');
        const desde = dto.desde === undefined ? actual.desde : new Date(dto.desde);
        const hasta = dto.hasta === undefined ? actual.hasta : new Date(dto.hasta);
        this.validarVigencia(desde, hasta);
        return tx.promocion.update({ where: { id }, data: { ...dto, desde, hasta } });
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
