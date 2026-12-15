import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { validationOptions } from '../dist/src/auth/auth.guards.js';
import { CrearUsuarioDto, RegistroClienteDto } from '../dist/src/usuarios/usuarios.dto.js';
import { CrearProductoDto } from '../dist/src/productos/productos.dto.js';
import { EditarRecompensaDto } from '../dist/src/recompensas/recompensas.dto.js';
import { PaginacionDto } from '../dist/src/fidelizacion/fidelizacion.dto.js';

const pipe = new ValidationPipe(validationOptions);

describe('Validación de contratos', () => {
  it('exige nombre completo y celular solo en el registro público', async () => {
    const meta = { type: 'body', metatype: RegistroClienteDto } as const;
    const datos = { nombre: ' Rosa Díaz ', email: ' ROSA@EXAMPLE.COM ', password: 'clave-de-prueba' };
    for (const celular of [undefined, '', ' ', 'abc', '123', '9'.repeat(41)]) {
      await expect(pipe.transform({ ...datos, celular }, meta)).rejects.toMatchObject({ status: 400 });
    }
    const celular = '+51 987 654 321';
    await expect(pipe.transform({ ...datos, celular, nombre: 'Rosa' }, meta)).rejects.toMatchObject({ status: 400 });
    await expect(pipe.transform({ ...datos, celular: ' ' + celular + ' ' }, meta))
      .resolves.toMatchObject({ nombre: 'Rosa Díaz', email: 'rosa@example.com', celular });
  });

  it('normaliza nombre y correo en el registro', async () => {
    await expect(pipe.transform(
      { nombre: '  Rosa  ', email: ' ROSA@EXAMPLE.COM ', password: 'clave-de-prueba' },
      { type: 'body', metatype: CrearUsuarioDto },
    )).resolves.toMatchObject({ nombre: 'Rosa', email: 'rosa@example.com' });
  });

  it('rechaza contraseñas que superan 72 bytes de bcrypt', async () => {
    await expect(pipe.transform(
      { nombre: 'Rosa', email: 'rosa@example.com', password: 'ñ'.repeat(37) },
      { type: 'body', metatype: CrearUsuarioDto },
    )).rejects.toMatchObject({ status: 400 });
  });

  it('acepta omisiones y rechaza valores nulos al editar recompensas', async () => {
    const meta = { type: 'body', metatype: EditarRecompensaDto } as const;
    await expect(pipe.transform({}, meta)).resolves.toBeInstanceOf(EditarRecompensaDto);
    await expect(pipe.transform({ costoSellos: null }, meta)).rejects.toMatchObject({ status: 400 });
  });

  it('aplica los valores predeterminados de paginación', async () => {
    await expect(pipe.transform({}, { type: 'query', metatype: PaginacionDto }))
      .resolves.toMatchObject({ pagina: 1, limite: 20 });
  });

  it('rechaza precios con más de dos decimales, incluida la notación exponencial', async () => {
    const producto = { nombre: 'Snack', descripcion: '', imagenUrl: 'https://example.com/snack.png' };
    const meta = { type: 'body', metatype: CrearProductoDto } as const;
    await expect(pipe.transform({ ...producto, precio: 0.29 }, meta)).resolves.toMatchObject({ precio: 0.29 });
    await expect(pipe.transform({ ...producto, precio: 1e-7 }, meta)).rejects.toMatchObject({ status: 400 });
  });
});
