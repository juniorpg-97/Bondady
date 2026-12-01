import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsString, IsUrl, Length, MaxLength, ValidateIf } from 'class-validator';

export class ContenidoDto {
  @ApiProperty({ minLength: 1, maxLength: 120 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 120)
  nombre!: string;

  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @MaxLength(2000)
  descripcion!: string;

  @ApiPropertyOptional({ format: 'uri', maxLength: 2048 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  imagenUrl?: string;

  @ApiPropertyOptional({ enum: ['true'] })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsIn(['true'])
  quitarImagen?: 'true';
}

export class EstadoDto {
  @ApiProperty()
  @IsBoolean()
  activo!: boolean;
}
