import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/insumos - Listar todos los insumos con cálculo de disponibilidad
export async function GET() {
  try {
    const insumos = await db.insumo.findMany({
      where: { activo: true },
      include: {
        transacciones: true,
        movimientosOrigen: true,
        movimientosDestino: true,
      },
      orderBy: { codigoIdentificador: "asc" },
    });

    // Calcular disponibilidad para cada insumo
    const insumosConDisponibilidad = insumos.map((insumo) => {
      const totalConsumido = insumo.transacciones.reduce(
        (acc, t) => acc + t.cantidadConsumida,
        0
      );

      // Ampliaciones Art.80
      const ampliaciones = insumo.movimientosOrigen
        .filter((m) => m.tipoMovimiento === "AMPLIACION_ART80")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      // Saldo acreditado por reasignaciones (recibido)
      const reasignacionesRecibidas = insumo.movimientosDestino
        .filter((m) => m.tipoMovimiento === "REASIGNACION")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      // Saldo debitado por reasignaciones (enviado a otro)
      const reasignacionesEnviadas = insumo.movimientosOrigen
        .filter((m) => m.tipoMovimiento === "REASIGNACION")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      const volumenTotal =
        insumo.volumenMaximo +
        ampliaciones +
        reasignacionesRecibidas -
        reasignacionesEnviadas;

      const disponible = volumenTotal - totalConsumido;
      const porcentajeConsumido =
        volumenTotal > 0 ? (totalConsumido / volumenTotal) * 100 : 0;

      // Semáforo de alerta
      let semaforo: "verde" | "amarillo" | "rojo" | "bloqueado" = "verde";
      if (porcentajeConsumido >= 100) {
        semaforo = "bloqueado";
      } else if (porcentajeConsumido >= 95) {
        semaforo = "rojo";
      } else if (porcentajeConsumido >= 80) {
        semaforo = "amarillo";
      }

      // Monto financiero
      const montoTotalDisponible = disponible * insumo.precioUnitario;
      const montoTotalConsumido = totalConsumido * insumo.precioUnitario;
      const montoPresupuestado = volumenTotal * insumo.precioUnitario;

      return {
        id: insumo.id,
        codigoIdentificador: insumo.codigoIdentificador,
        descripcion: insumo.descripcion,
        precioUnitario: insumo.precioUnitario,
        volumenMinimo: insumo.volumenMinimo,
        volumenMaximo: insumo.volumenMaximo,
        unidadMedida: insumo.unidadMedida,
        // Cálculos derivados
        totalConsumido,
        ampliaciones,
        reasignacionesRecibidas,
        reasignacionesEnviadas,
        volumenTotal: Math.max(0, volumenTotal),
        disponible: Math.max(0, disponible),
        porcentajeConsumido: Math.round(porcentajeConsumido * 100) / 100,
        semaforo,
        montoTotalDisponible,
        montoTotalConsumido,
        montoPresupuestado,
      };
    });

    return NextResponse.json(insumosConDisponibilidad);
  } catch (error) {
    console.error("Error al obtener insumos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// POST /api/insumos - Crear nuevo insumo
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validación
    if (
      !body.codigoIdentificador ||
      !body.descripcion ||
      body.precioUnitario == null ||
      body.volumenMinimo == null ||
      body.volumenMaximo == null ||
      !body.unidadMedida
    ) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    // Verificar unicidad del código
    const existe = await db.insumo.findUnique({
      where: { codigoIdentificador: body.codigoIdentificador },
    });

    if (existe) {
      return NextResponse.json(
        { error: "El código de identificador ya existe" },
        { status: 409 }
      );
    }

    const insumo = await db.insumo.create({
      data: {
        codigoIdentificador: body.codigoIdentificador,
        descripcion: body.descripcion,
        precioUnitario: parseFloat(body.precioUnitario),
        volumenMinimo: parseInt(body.volumenMinimo),
        volumenMaximo: parseInt(body.volumenMaximo),
        unidadMedida: body.unidadMedida,
      },
    });

    return NextResponse.json(insumo, { status: 201 });
  } catch (error) {
    console.error("Error al crear insumo:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
