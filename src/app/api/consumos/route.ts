import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/consumos - Listar transacciones de consumo con filtros
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const estatus = searchParams.get("estatus"); // PENDIENTE | CONCILIADO
    const cirugiaId = searchParams.get("cirugiaId");
    const insumoId = searchParams.get("insumoId");

    const where: Record<string, unknown> = {};
    if (estatus) where.estatusConciliacion = estatus;
    if (cirugiaId) where.cirugiaId = cirugiaId;
    if (insumoId) where.insumoId = insumoId;

    const consumos = await db.transaccionConsumo.findMany({
      where,
      include: {
        insumo: true,
        cirugia: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Enriquecer con montos
    const consumosEnriquecidos = consumos.map((c) => ({
      ...c,
      monto: c.cantidadConsumida * c.insumo.precioUnitario,
    }));

    return NextResponse.json(consumosEnriquecidos);
  } catch (error) {
    console.error("Error al obtener consumos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
