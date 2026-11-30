import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { PaginacionDto } from '../fidelizacion/fidelizacion.dto.js';

@Injectable()
export class TarjetasService {
  constructor(private readonly db: PrismaService) {}

  async consultar(where: Prisma.TarjetaWhereUniqueInput) {
    const tarjeta = await this.db.tarjeta.findUnique({
      where, include: { usuario: { select: { nombre: true } } },
    });
    if (!tarjeta) throw new NotFoundException('Tarjeta no encontrada');

    const recompensasDisponibles = await this.db.recompensa.findMany({
      where: { activo: true, costoSellos: { lte: tarjeta.saldo } },
      orderBy: [{ costoSellos: 'asc' }, { id: 'asc' }],
    });
    return { ...tarjeta, recompensasDisponibles };
  }

  async movimientos(usuarioId: string, { pagina, limite }: PaginacionDto) {
    const tarjeta = await this.db.tarjeta.findUnique({ where: { usuarioId }, select: { id: true } });
    if (!tarjeta) throw new NotFoundException('Tarjeta no encontrada');

    const where = { tarjetaId: tarjeta.id };
    const [datos, total] = await this.db.$transaction([
      this.db.movimiento.findMany({
        where, orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
        skip: (pagina - 1) * limite, take: limite,
        select: {
          id: true, tipo: true, motivo: true, delta: true, creadoEn: true,
          recompensaId: true, tarjetaId: true, operadorId: true,
        },
      }),
      this.db.movimiento.count({ where }),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

    return { datos, pagina, limite, total };
  }
}
