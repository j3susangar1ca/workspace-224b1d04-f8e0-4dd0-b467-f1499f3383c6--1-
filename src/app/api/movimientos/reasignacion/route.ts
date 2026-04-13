import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// POST /api/movimientos/reasignacion - Reasignación (Vasos Comunicantes)
// Debita saldo de Clave A y acredita a Clave B
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      insumoOrigenId,
      insumoDestinoId,
      montoVolumenModificado,
      justificacion,
      autorizadorId,
      autorizadorNombre,
    } = body;

    // Validaciones
    if (
      !insumoOrigenId ||
      !insumoDestinoId ||
      !montoVolumenModificado ||
      !justificacion ||
      !autorizadorId ||
      !autorizadorNombre
    ) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    if (insumoOrigenId === insumoDestinoId) {
      return NextResponse.json(
        { error: "El insumo origen y destino no pueden ser el mismo" },
        { status: 400 }
      );
    }

    // Obtener ambos insumos con sus relaciones
    const [insumoOrigen, insumoDestino] = await Promise.all([
      db.insumo.findUnique({
        where: { id: insumoOrigenId },
        include: {
          transacciones: true,
          movimientosOrigen: true,
          movimientosDestino: true,
        },
      }),
      db.insumo.findUnique({
        where: { id: insumoDestinoId },
        include: {
          transacciones: true,
          movimientosOrigen: true,
          movimientosDestino: true,
        },
      }),
    ]);

    if (!insumoOrigen) {
      return NextResponse.json(
        { error: "Insumo origen no encontrado" },
        { status: 404 }
      );
    }

    if (!insumoDestino) {
      return NextResponse.json(
        { error: "Insumo destino no encontrado" },
        { status: 404 }
      );
    }

    const volumen = parseFloat(String(montoVolumenModificado));

    if (volumen <= 0) {
      return NextResponse.json(
        { error: "El volumen a reasignar debe ser mayor a 0" },
        { status: 400 }
      );
    }

    // Calcular disponibilidad del insumo origen
    const totalConsumidoOrigen = insumoOrigen.transacciones.reduce(
      (acc, t) => acc + t.cantidadConsumida,
      0
    );

    const ampliacionesOrigen = insumoOrigen.movimientosOrigen
      .filter((m) => m.tipoMovimiento === "AMPLIACION_ART80")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const reasignacionesRecibidasOrigen = insumoOrigen.movimientosDestino
      .filter((m) => m.tipoMovimiento === "REASIGNACION")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const reasignacionesEnviadasOrigen = insumoOrigen.movimientosOrigen
      .filter((m) => m.tipoMovimiento === "REASIGNACION")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const disponibleOrigen =
      insumoOrigen.volumenMaximo +
      ampliacionesOrigen +
      reasignacionesRecibidasOrigen -
      reasignacionesEnviadasOrigen -
      totalConsumidoOrigen;

    if (volumen > disponibleOrigen) {
      return NextResponse.json(
        {
          error: `Saldo insuficiente en ${insumoOrigen.codigoIdentificador} para reasignar. Disponible: ${Math.max(0, disponibleOrigen)}, Solicitado: ${volumen}`,
        },
        { status: 400 }
      );
    }

    // Transacción ACID: registrar el movimiento (debita origen, acredita destino)
    const resultado = await db.$transaction(async (tx) => {
      const movimiento = await tx.movimientoAdministrativo.create({
        data: {
          tipoMovimiento: "REASIGNACION",
          insumoAfectadoId: insumoOrigenId,
          insumoDestinoId,
          montoVolumenModificado: volumen,
          justificacion,
          autorizadorId,
          autorizadorNombre,
        },
        include: {
          insumoAfectado: true,
          insumoDestino: true,
        },
      });

      return movimiento;
    });

    // Calcular nuevo estado para ambos insumos
    const totalConsumidoDestino = insumoDestino.transacciones.reduce(
      (acc, t) => acc + t.cantidadConsumida,
      0
    );

    const ampliacionesDestino = insumoDestino.movimientosOrigen
      .filter((m) => m.tipoMovimiento === "AMPLIACION_ART80")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const reasignacionesRecibidasDestino = insumoDestino.movimientosDestino
      .filter((m) => m.tipoMovimiento === "REASIGNACION")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const reasignacionesEnviadasDestino = insumoDestino.movimientosOrigen
      .filter((m) => m.tipoMovimiento === "REASIGNACION")
      .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

    const volumenTotalDestino =
      insumoDestino.volumenMaximo +
      ampliacionesDestino +
      reasignacionesRecibidasDestino +
      volumen -
      reasignacionesEnviadasDestino;

    return NextResponse.json({
      movimiento: resultado,
      mensaje: `Reasignación registrada exitosamente: -${volumen} de ${insumoOrigen.codigoIdentificador} → +${volumen} a ${insumoDestino.codigoIdentificador}`,
      detalle: {
        origen: {
          codigo: insumoOrigen.codigoIdentificador,
          saldoDisponibleAntes: Math.max(0, disponibleOrigen),
          saldoDisponibleDespues: Math.max(0, disponibleOrigen - volumen),
        },
        destino: {
          codigo: insumoDestino.codigoIdentificador,
          volumenRecibido: volumen,
          nuevoVolumenTotal: Math.max(0, volumenTotalDestino),
        },
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Error en reasignación:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
