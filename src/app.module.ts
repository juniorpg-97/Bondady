import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { AuthModule } from './auth/auth.module.js';
import { SesionModule } from './auth/sesion.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProductosModule } from './productos/productos.module.js';
import { PromocionesModule } from './promociones/promociones.module.js';
import { RecompensasModule } from './recompensas/recompensas.module.js';
import { TarjetasModule } from './tarjetas/tarjetas.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().uri({ scheme: ['postgresql', 'postgres'] }).required(),
        JWT_SECRET: Joi.string().min(32).required(),
        CORS_ORIGINS: Joi.string().required().custom((value: string, helpers) => {
          const validos = value.split(',').every((entry) => {
            try {
              const origin = entry.trim();
              const url = new URL(origin);
              return ['http:', 'https:'].includes(url.protocol) && url.origin === origin;
            } catch {
              return false;
            }
          });
          return validos ? value : helpers.error('any.invalid');
        }),
        PORT: Joi.number().port().min(1).default(3000),
      }),
    }),
    PrismaModule, SesionModule, AuthModule, ProductosModule, PromocionesModule, RecompensasModule, TarjetasModule,
  ],
})
export class AppModule {}
