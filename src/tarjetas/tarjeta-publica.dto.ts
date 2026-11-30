import { ApiProperty, PickType } from '@nestjs/swagger';
import { RecompensaDto } from '../catalogo/respuestas.dto.js';
import { UsuarioPublicoDto } from '../usuarios/usuario-publico.dto.js';
import { CodigoTarjetaDto } from './tarjetas.dto.js';

class TitularDto extends PickType(UsuarioPublicoDto, ['nombre']) {}

export class TarjetaDto extends CodigoTarjetaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  usuarioId!: string;

  @ApiProperty({ minimum: 0 })
  saldo!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  creadoEn!: Date;

  @ApiProperty({ type: TitularDto })
  usuario!: TitularDto;

  @ApiProperty({ type: [RecompensaDto] })
  recompensasDisponibles!: RecompensaDto[];
}
