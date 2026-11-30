import { ApiProperty } from '@nestjs/swagger';
import { TipoMovimiento } from '../generated/prisma/client.js';

export class MovimientoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: TipoMovimiento, enumName: 'TipoMovimiento' })
  tipo!: TipoMovimiento;

  @ApiProperty({ format: 'uuid' })
  tarjetaId!: string;

  @ApiProperty({ format: 'uuid' })
  operadorId!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  recompensaId!: string | null;

  @ApiProperty({ description: 'Variación del saldo en sellos', example: 1 })
  delta!: number;

  @ApiProperty()
  motivo!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  creadoEn!: Date;
}

export class OperacionRegistradaDto extends MovimientoDto {
  @ApiProperty()
  claveOperacion!: string;
}

export class HistorialDto {
  @ApiProperty({ type: [MovimientoDto] })
  datos!: MovimientoDto[];

  @ApiProperty()
  pagina!: number;

  @ApiProperty()
  limite!: number;

  @ApiProperty()
  total!: number;
}
