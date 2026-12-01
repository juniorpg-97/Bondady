import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

export const limiteFoto = 3 * 1024 * 1024;
export type Archivo = { buffer: Buffer; mimetype: string; size: number };
const formatos = new Map([['image/jpeg', 'jpeg'], ['image/png', 'png'], ['image/webp', 'webp']]);

export async function guardarFoto(archivo?: Archivo) {
  if (!archivo) return undefined;
  const formato = formatos.get(archivo.mimetype);
  if (!formato || !archivo.size || archivo.size > limiteFoto) {
    throw new BadRequestException('Elige una foto JPEG, PNG o WebP de hasta 3 MB');
  }
  try {
    const imagen = sharp(archivo.buffer, { limitInputPixels: 40_000_000 });
    if ((await imagen.metadata()).format !== formato) throw new Error('Formato distinto');
    return new Uint8Array(await imagen.rotate().resize(640, 640, {
      fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: 82 }).toBuffer());
  } catch {
    throw new BadRequestException('La foto está dañada, no coincide con su tipo o supera el tamaño permitido');
  }
}
