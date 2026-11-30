import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsISO8601, Matches } from 'class-validator';
import { ContenidoDto } from '../catalogo/contenido.dto.js';

export class CrearPromocionDto extends ContenidoDto {
  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  desde!: string;

  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  hasta!: string;
}

export class EditarPromocionDto extends PartialType(CrearPromocionDto, { skipNullProperties: false }) {}

