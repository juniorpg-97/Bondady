import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsString, Length, MaxLength, ValidateBy } from 'class-validator';

export class CredencialesDto {
  @ApiProperty({ example: 'cliente@example.com' })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 10, maxLength: 72, writeOnly: true })
  @IsString()
  @Length(10, 72)
  @ValidateBy({
    name: 'bcryptByteLength',
    validator: {
      validate: (value: unknown) => typeof value === 'string' && Buffer.byteLength(value) <= 72,
      defaultMessage: () => 'password debe ocupar como máximo 72 bytes',
    },
  })
  password!: string;
}

export class CrearUsuarioDto extends CredencialesDto {
  @ApiProperty({ minLength: 1, maxLength: 120 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 120)
  nombre!: string;
}

export class EditarPersonalDto extends PartialType(CrearUsuarioDto, { skipNullProperties: false }) {}

export class EstadoPersonalDto {
  @ApiProperty()
  @IsBoolean()
  activo!: boolean;
}
