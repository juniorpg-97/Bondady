import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';

class OperacionDto {
  @ApiProperty({ example: 'caja1-000018', minLength: 1, maxLength: 128 })
  @IsString()
  @Matches(/^[A-Za-z0-9._:-]{1,128}$/)
  claveOperacion!: string;
}

export class AcreditacionDto extends OperacionDto {
  @ApiProperty({ example: 'Compra elegible, boleta B001-18', maxLength: 300 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 300)
  motivo!: string;
}

export class CanjeDto extends OperacionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  tarjetaId!: string;
}

export class PaginacionDto {
  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 1000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  pagina: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limite: number = 20;
}
