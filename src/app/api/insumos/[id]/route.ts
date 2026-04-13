import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/insumos/[id] - Obtener detalle de un insumo
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const insumo = await db.insumo.findUnique({
      where: { id },
      include: {
        transacciones: {
          include: { cirugia: true },
          orderBy: { createdAt: "desc" },
        },
        movimientosOrigen: {
          include: {
            insumoDestino: true,
          },
          orderBy: { timestamp: "desc" },
        },
        movimientosDestino: {
          include: {
            insumoAfectado: true,
          },
          orderBy: { timestamp: "desc" },
        },
      },
    });

    if (!insumo) {
      return NextResponse.json(
        { error: "Insumo no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(insumo);
  } catch (error) {
    console.error("Error al obtener insumo:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
