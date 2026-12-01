import { Transform } from 'class-transformer';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { ContenidoDto } from '../catalogo/contenido.dto.js';

export class CrearRecompensaDto extends ContenidoDto {
  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  costoSellos!: number;
}

export class EditarRecompensaDto extends PartialType(CrearRecompensaDto, { skipNullProperties: false }) {}

