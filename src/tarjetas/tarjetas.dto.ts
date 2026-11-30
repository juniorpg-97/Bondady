import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class CodigoTarjetaDto {
  @ApiProperty({ description: 'Identificador opaco contenido en el QR', minLength: 43, maxLength: 43 })
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  codigo!: string;
}
