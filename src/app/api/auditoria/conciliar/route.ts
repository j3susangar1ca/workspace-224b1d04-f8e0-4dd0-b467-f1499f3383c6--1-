import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// POST /api/auditoria/conciliar - Conciliar transacciones
// Al conciliar, los registros se vuelven INMUTABLES
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { transaccionIds } = body;

    if (!transaccionIds || !Array.isArray(transaccionIds) || transaccionIds.length === 0) {
      return NextResponse.json(
        { error: "Se requiere al menos un ID de transacción" },
        { status: 400 }
      );
    }

    // Verificar que todas las transacciones existen y están PENDIENTES
    const transacciones = await db.transaccionConsumo.findMany({
      where: {
        id: { in: transaccionIds },
      },
      include: {
        insumo: true,
        cirugia: true,
      },
    });

    if (transacciones.length !== transaccionIds.length) {
      const encontrados = transacciones.map((t) => t.id);
      const faltantes = transaccionIds.filter((id: string) => !encontrados.includes(id));
      return NextResponse.json(
        { error: `Transacciones no encontradas: ${faltantes.join(", ")}` },
        { status: 404 }
      );
    }

    const yaConciliadas = transacciones.filter(
      (t) => t.estatusConciliacion === "CONCILIADO"
    );

    if (yaConciliadas.length > 0) {
      return NextResponse.json(
        {
          error: `Las siguientes transacciones ya están conciliadas (inmutables): ${yaConciliadas.map((t) => t.id).join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Transacción ACID: conciliar todas las transacciones
    const resultado = await db.$transaction(async (tx) => {
      const actualizaciones = await Promise.all(
        transaccionIds.map((id: string) =>
          tx.transaccionConsumo.update({
            where: { id },
            data: { estatusConciliacion: "CONCILIADO" },
            include: { insumo: true, cirugia: true },
          })
        )
      );

      return actualizaciones;
    });

    const montoConciliado = resultado.reduce(
      (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
      0
    );

    return NextResponse.json({
      mensaje: `${resultado.length} transacciones conciliadas exitosamente. Registros ahora inmutables.`,
      transacciones: resultado,
      resumen: {
        totalConciliadas: resultado.length,
        montoTotalConciliado: montoConciliado,
        foliosAfectados: [...new Set(resultado.map((t) => t.cirugia.folioQuirofano))],
      },
    });
  } catch (error) {
    console.error("Error al conciliar:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
