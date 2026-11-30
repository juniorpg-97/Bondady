-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('CLIENTE', 'PERSONAL', 'ADMINISTRADOR');

-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('COMPRA', 'CANJE');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tarjeta" (
    "id" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "saldo" INTEGER NOT NULL DEFAULT 0,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tarjeta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "imagenUrl" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Promocion" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "imagenUrl" TEXT NOT NULL,
    "desde" TIMESTAMP(3) NOT NULL,
    "hasta" TIMESTAMP(3) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Promocion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recompensa" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "imagenUrl" TEXT NOT NULL,
    "costoSellos" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Recompensa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movimiento" (
    "id" UUID NOT NULL,
    "claveOperacion" TEXT NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL,
    "tarjetaId" UUID NOT NULL,
    "operadorId" UUID NOT NULL,
    "recompensaId" UUID,
    "delta" INTEGER NOT NULL,
    "motivo" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Movimiento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Tarjeta_usuarioId_key" ON "Tarjeta"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Tarjeta_codigo_key" ON "Tarjeta"("codigo");

-- CreateIndex
CREATE INDEX "Promocion_activo_desde_hasta_idx" ON "Promocion"("activo", "desde", "hasta");

-- CreateIndex
CREATE UNIQUE INDEX "Movimiento_claveOperacion_key" ON "Movimiento"("claveOperacion");

-- CreateIndex
CREATE INDEX "Movimiento_tarjetaId_creadoEn_id_idx" ON "Movimiento"("tarjetaId", "creadoEn", "id");

-- AddForeignKey
ALTER TABLE "Tarjeta" ADD CONSTRAINT "Tarjeta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_tarjetaId_fkey" FOREIGN KEY ("tarjetaId") REFERENCES "Tarjeta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_operadorId_fkey" FOREIGN KEY ("operadorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_recompensaId_fkey" FOREIGN KEY ("recompensaId") REFERENCES "Recompensa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve domain invariants for writes outside the API as well.
ALTER TABLE "Tarjeta" ADD CONSTRAINT "Tarjeta_saldo_no_negativo" CHECK ("saldo" >= 0);
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_precio_no_negativo" CHECK ("precio" >= 0);
ALTER TABLE "Promocion" ADD CONSTRAINT "Promocion_vigencia_valida" CHECK ("desde" < "hasta");
ALTER TABLE "Recompensa" ADD CONSTRAINT "Recompensa_costo_positivo" CHECK ("costoSellos" > 0);
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_tipo_delta_recompensa" CHECK (
  ("tipo" = 'COMPRA' AND "delta" > 0 AND "recompensaId" IS NULL)
  OR ("tipo" = 'CANJE' AND "delta" < 0 AND "recompensaId" IS NOT NULL)
);
