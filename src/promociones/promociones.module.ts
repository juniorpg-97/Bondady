import { Module } from '@nestjs/common';
import { PromocionesController } from './promociones.controller.js';
import { PromocionesService } from './promociones.service.js';

@Module({ controllers: [PromocionesController], providers: [PromocionesService] })
export class PromocionesModule {}
