ALTER TABLE "Usuario"
    ADD COLUMN "celular" TEXT,
    ADD COLUMN "fechaNacimiento" DATE,
    ADD COLUMN "foto" BYTEA;

CREATE TYPE "SexoMascota" AS ENUM ('MACHO', 'HEMBRA', 'DESCONOCIDO');

CREATE TABLE "Mascota" (
    "id" UUID NOT NULL,
    "propietarioId" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "raza" TEXT NOT NULL,
    "sexo" "SexoMascota" NOT NULL,
    "fechaNacimiento" DATE,
    "edadMeses" INTEGER,
    "edadRegistradaEn" DATE,
    "foto" BYTEA,
    CONSTRAINT "Mascota_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Mascota_propietarioId_idx" ON "Mascota"("propietarioId");
ALTER TABLE "Mascota" ADD CONSTRAINT "Mascota_propietarioId_fkey"
    FOREIGN KEY ("propietarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
