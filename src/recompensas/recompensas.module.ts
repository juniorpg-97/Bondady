import { Module } from '@nestjs/common';
import { FidelizacionModule } from '../fidelizacion/fidelizacion.module.js';
import { RecompensasController } from './recompensas.controller.js';
import { RecompensasService } from './recompensas.service.js';

@Module({ imports: [FidelizacionModule], controllers: [RecompensasController], providers: [RecompensasService] })
export class RecompensasModule {}
