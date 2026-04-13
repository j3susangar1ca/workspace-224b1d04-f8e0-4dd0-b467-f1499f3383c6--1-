import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/movimientos - Listar movimientos administrativos
export async function GET() {
  try {
    const movimientos = await db.movimientoAdministrativo.findMany({
      include: {
        insumoAfectado: true,
        insumoDestino: true,
      },
      orderBy: { timestamp: "desc" },
    });

    return NextResponse.json(movimientos);
  } catch (error) {
    console.error("Error al obtener movimientos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
