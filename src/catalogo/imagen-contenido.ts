import { applyDecorators, BadRequestException, PayloadTooLargeException, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { guardarFoto, limiteFoto } from '../imagenes/foto.js';
import type { Archivo } from '../imagenes/foto.js';
import type { ContenidoDto } from './contenido.dto.js';

export function RecibirImagen() {
  return applyDecorators(
    ApiConsumes('application/json', 'multipart/form-data'),
    UseInterceptors(FileInterceptor('foto', {
      limits: { fileSize: limiteFoto + 1, files: 1, fields: 8, fieldSize: 8192 },
    })),
  );
}

export async function datosContenido<T extends Partial<ContenidoDto>>(dto: T, archivo?: Archivo) {
  const { quitarImagen, imagenUrl, ...datos } = dto;
  if ((archivo && (quitarImagen || imagenUrl)) || (quitarImagen && imagenUrl)) {
    throw new BadRequestException('Indica un solo cambio para la imagen');
  }

  if (archivo && archivo.size > limiteFoto) throw new PayloadTooLargeException('La foto supera el límite de 3 MB');
  const foto = await guardarFoto(archivo);
  const url = foto ? 'data:image/webp;base64,' + Buffer.from(foto).toString('base64')
    : quitarImagen ? '' : imagenUrl;
  return { ...datos, ...(url !== undefined && { imagenUrl: url }) };
}
