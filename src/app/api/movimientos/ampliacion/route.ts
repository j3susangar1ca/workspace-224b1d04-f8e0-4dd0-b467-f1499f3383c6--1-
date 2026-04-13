import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// POST /api/movimientos/ampliacion - Ampliación Art. 80
// Permite hasta un máximo del 20% sobre el volumen/monto original
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { insumoId, montoVolumenModificado, justificacion, autorizadorId, autorizadorNombre } = body;

    // Validaciones
    if (!insumoId || !montoVolumenModificado || !justificacion || !autorizadorId || !autorizadorNombre) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    // Obtener el insumo con sus relaciones
    const insumo = await db.insumo.findUnique({
      where: { id: insumoId },
      include: {
        transacciones: true,
        movimientosOrigen: true,
      },
    });

    if (!insumo) {
      return NextResponse.json(
        { error: "Insumo no encontrado" },
        { status: 404 }
      );
    }

    // Calcular ampliaciones ya aplicadas
    const ampliacionesExistentes = insumo.movimientosOrigen
      .filter((m) => m.tipoMovimiento === "AMPLIACION_ART80")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const maximoAmpliacionPermitido = Math.ceil(insumo.volumenMaximo * 0.20); // 20% del volumen original
    const ampliacionRestante = maximoAmpliacionPermitido - ampliacionesExistentes;
    const nuevaAmpliacion = parseFloat(String(montoVolumenModificado));

    if (nuevaAmpliacion <= 0) {
      return NextResponse.json(
        { error: "El monto de ampliación debe ser mayor a 0" },
        { status: 400 }
      );
    }

    if (nuevaAmpliacion > ampliacionRestante) {
      return NextResponse.json(
        {
          error: `Ampliación excede el límite del 20% (Art. 80). Máximo permitido restante: ${ampliacionRestante}. Ya ampliado: ${ampliacionesExistentes}. Máximo total (20%): ${maximoAmpliacionPermitido}`,
        },
        { status: 400 }
      );
    }

    // Crear el movimiento dentro de una transacción ACID
    const movimiento = await db.$transaction(async (tx) => {
      const mov = await tx.movimientoAdministrativo.create({
        data: {
          tipoMovimiento: "AMPLIACION_ART80",
          insumoAfectadoId: insumoId,
          montoVolumenModificado: nuevaAmpliacion,
          justificacion,
          autorizadorId,
          autorizadorNombre,
        },
        include: {
          insumoAfectado: true,
        },
      });

      return mov;
    });

    return NextResponse.json({
      movimiento,
      mensaje: `Ampliación Art. 80 registrada exitosamente. +${nuevaAmpliacion} unidades a ${insumo.codigoIdentificador}`,
      detalle: {
        volumenOriginal: insumo.volumenMaximo,
        ampliacionesAnteriores: ampliacionesExistentes,
        nuevaAmpliacion,
        totalAmpliaciones: ampliacionesExistentes + nuevaAmpliacion,
        maximoPermitido: maximoAmpliacionPermitido,
        nuevoVolumenTotal: insumo.volumenMaximo + ampliacionesExistentes + nuevaAmpliacion,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Error en ampliación Art. 80:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
