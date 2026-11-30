import { Module } from '@nestjs/common';
import { FidelizacionModule } from '../fidelizacion/fidelizacion.module.js';
import { TarjetasController } from './tarjetas.controller.js';
import { TarjetasService } from './tarjetas.service.js';

@Module({ imports: [FidelizacionModule], controllers: [TarjetasController], providers: [TarjetasService] })
export class TarjetasModule {}
