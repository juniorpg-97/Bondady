import { ApiProperty } from '@nestjs/swagger';
import { Rol } from '../generated/prisma/client.js';

export class UsuarioPublicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty({ enum: Rol, enumName: 'Rol' })
  rol!: Rol;

  @ApiProperty()
  activo!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  creadoEn!: Date;
}

export class SesionDto {
  @ApiProperty()
  token!: string;

  @ApiProperty({ type: UsuarioPublicoDto })
  usuario!: UsuarioPublicoDto;
}
