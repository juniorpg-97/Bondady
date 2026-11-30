import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TipoMovimiento } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { AcreditacionDto, CanjeDto } from './fidelizacion.dto.js';

@Injectable()
export class FidelizacionService {
  constructor(private readonly db: PrismaService) {}

  acreditar(tarjetaId: string, dto: AcreditacionDto, operadorId: string) {
    return this.registrar({
      tarjetaId: tarjetaId.toLowerCase(), claveOperacion: dto.claveOperacion, operadorId, motivo: dto.motivo,
      tipo: TipoMovimiento.COMPRA, recompensaId: null,
    });
  }

  canjear(recompensaId: string, dto: CanjeDto, operadorId: string) {
    return this.registrar({
      tarjetaId: dto.tarjetaId.toLowerCase(), claveOperacion: dto.claveOperacion, operadorId, motivo: 'Canje de recompensa',
      tipo: TipoMovimiento.CANJE, recompensaId: recompensaId.toLowerCase(),
    });
  }

  private sellosPorCompraElegible() {
    return 1;
  }

  private registrar(operacion: Omit<Prisma.MovimientoUncheckedCreateInput, 'delta' | 'id' | 'creadoEn'>) {
    return this.db.$transaction(async (tx) => {
      // Serializa los reintentos para la misma clave entre instancias de la API.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${operacion.claveOperacion}, 0))::text`;
      const previa = await tx.movimiento.findUnique({ where: { claveOperacion: operacion.claveOperacion } });
      if (previa) {
        if (
          previa.tipo !== operacion.tipo || previa.tarjetaId !== operacion.tarjetaId ||
          previa.operadorId !== operacion.operadorId || previa.recompensaId !== operacion.recompensaId ||
          previa.motivo !== operacion.motivo
        ) {
          throw new ConflictException('La clave de operación ya se usó con otros datos');
        }
        return previa;
      }

      let delta = this.sellosPorCompraElegible();
      if (operacion.recompensaId) {
        // Mantiene el costo y la disponibilidad estables hasta confirmar el canje.
        await tx.$queryRaw`SELECT id FROM "Recompensa" WHERE id = ${operacion.recompensaId}::uuid FOR SHARE`;
        const recompensa = await tx.recompensa.findUnique({ where: { id: operacion.recompensaId } });
        if (!recompensa) throw new NotFoundException('Recompensa no encontrada');
        if (!recompensa.activo) throw new ConflictException('Recompensa inactiva');
        delta = -recompensa.costoSellos;
      }

      // PostgreSQL reevalúa el saldo si esperó otra escritura sobre la tarjeta.
      const resultado = await tx.tarjeta.updateMany({
        where: { id: operacion.tarjetaId, saldo: { gte: Math.max(0, -delta) } },
        data: { saldo: { increment: delta } },
      });
      if (resultado.count === 0) {
        const tarjeta = await tx.tarjeta.findUnique({ where: { id: operacion.tarjetaId }, select: { id: true } });
        if (!tarjeta) throw new NotFoundException('Tarjeta no encontrada');
        throw new ConflictException('Saldo insuficiente');
      }

      return tx.movimiento.create({ data: { ...operacion, delta } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }
}
