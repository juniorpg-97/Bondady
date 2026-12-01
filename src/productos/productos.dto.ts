import { Transform } from 'class-transformer';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsNumber, Max, Min, ValidateBy } from 'class-validator';
import { ContenidoDto } from '../catalogo/contenido.dto.js';

export class CrearProductoDto extends ContenidoDto {
  @ApiProperty({ minimum: 0, maximum: 99999999.99 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : value)
  @IsNumber()
  @ValidateBy({
    name: 'precisionPrecio',
    validator: {
      validate: (value: unknown) => typeof value === 'number' && /^\d+(?:\.\d{1,2})?$/.test(String(value)),
      defaultMessage: () => 'precio debe tener como máximo dos decimales',
    },
  })
  @Min(0)
  @Max(99999999.99)
  precio!: number;
}

export class EditarProductoDto extends PartialType(CrearProductoDto, { skipNullProperties: false }) {}

