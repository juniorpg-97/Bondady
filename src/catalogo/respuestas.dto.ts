import { ApiProperty, OmitType } from '@nestjs/swagger';
import { CrearProductoDto } from '../productos/productos.dto.js';
import { CrearPromocionDto } from '../promociones/promociones.dto.js';
import { CrearRecompensaDto } from '../recompensas/recompensas.dto.js';

export class ProductoDto extends OmitType(CrearProductoDto, ['precio', 'imagenUrl', 'quitarImagen']) {
  @ApiProperty({ description: 'URL de la imagen o cadena vacía si no tiene foto' })
  imagenUrl!: string;

  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '12.5', description: 'Precio decimal en soles' })
  precio!: string;

  @ApiProperty()
  activo!: boolean;
}

export class PromocionDto extends OmitType(CrearPromocionDto, ['imagenUrl', 'quitarImagen']) {
  @ApiProperty({ description: 'URL de la imagen o cadena vacía si no tiene foto' })
  imagenUrl!: string;

  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  activo!: boolean;
}

export class RecompensaDto extends OmitType(CrearRecompensaDto, ['imagenUrl', 'quitarImagen']) {
  @ApiProperty({ description: 'URL de la imagen o cadena vacía si no tiene foto' })
  imagenUrl!: string;

  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  activo!: boolean;
}
