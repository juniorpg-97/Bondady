import { PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsInt, IsString, Length, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { SexoMascota } from '../generated/prisma/client.js';
import { CrearUsuarioDto } from './usuarios.dto.js';

export class EditarPerfilDto extends PickType(CrearUsuarioDto, ['nombre'] as const) {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MaxLength(40)
  celular!: string;

  @Matches(/^(?:\d{4}-\d{2}-\d{2})?$/)
  fechaNacimiento!: string;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @Length(1, 72)
  passwordActual?: string;
}

export class GuardarMascotaDto extends PickType(CrearUsuarioDto, ['nombre'] as const) {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 120)
  raza!: string;

  @IsEnum(SexoMascota)
  sexo!: SexoMascota;

  @Matches(/^(?:\d{4}-\d{2}-\d{2})?$/)
  fechaNacimiento!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' && /^\d{1,3}$/.test(value) ? Number(value) : value)
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(600)
  edadMeses?: number;
}
