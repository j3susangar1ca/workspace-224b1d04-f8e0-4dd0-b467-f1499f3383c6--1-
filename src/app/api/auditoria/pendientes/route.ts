import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/auditoria/pendientes - Obtener consumos pendientes de conciliación
// Agrupados por folio/paciente
export async function GET() {
  try {
    const transaccionesPendientes = await db.transaccionConsumo.findMany({
      where: { estatusConciliacion: "PENDIENTE" },
      include: {
        insumo: true,
        cirugia: true,
      },
      orderBy: { createdAt: "asc" },
    });

    // Agrupar por cirugía (folio)
    const agrupadosPorFolio = new Map<
      string,
      {
        cirugiaId: string;
        folioQuirofano: string;
        nombrePaciente: string;
        fechaEvento: Date;
        nombreMedico: string;
        especialidad: string;
        transacciones: typeof transaccionesPendientes;
        montoTotal: number;
      }
    >();

    for (const t of transaccionesPendientes) {
      const key = t.cirugiaId;
      if (!agrupadosPorFolio.has(key)) {
        agrupadosPorFolio.set(key, {
          cirugiaId: t.cirugiaId,
          folioQuirofano: t.cirugia.folioQuirofano,
          nombrePaciente: t.cirugia.nombrePaciente,
          fechaEvento: t.cirugia.fechaEvento,
          nombreMedico: t.cirugia.nombreMedico,
          especialidad: t.cirugia.especialidad,
          transacciones: [],
          montoTotal: 0,
        });
      }

      const grupo = agrupadosPorFolio.get(key)!;
      grupo.transacciones.push(t);
      grupo.montoTotal += t.cantidadConsumida * t.insumo.precioUnitario;
    }

    const resultado = Array.from(agrupadosPorFolio.values());

    // Resumen global
    const totalPendientes = transaccionesPendientes.length;
    const montoTotalPendiente = transaccionesPendientes.reduce(
      (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
      0
    );

    return NextResponse.json({
      grupos: resultado,
      resumen: {
        totalPendientes,
        montoTotalPendiente,
        totalFolios: resultado.length,
      },
    });
  } catch (error) {
    console.error("Error al obtener pendientes:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
