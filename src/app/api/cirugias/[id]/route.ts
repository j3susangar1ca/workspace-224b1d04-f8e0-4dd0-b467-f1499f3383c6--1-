import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/cirugias/[id] - Detalle de cirugía con transacciones
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cirugia = await db.cirugia.findUnique({
      where: { id },
      include: {
        transacciones: {
          include: { insumo: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!cirugia) {
      return NextResponse.json(
        { error: "Cirugía no encontrada" },
        { status: 404 }
      );
    }

    const montoTotal = cirugia.transacciones.reduce(
      (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
      0
    );

    return NextResponse.json({ ...cirugia, montoTotal });
  } catch (error) {
    console.error("Error al obtener cirugía:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
