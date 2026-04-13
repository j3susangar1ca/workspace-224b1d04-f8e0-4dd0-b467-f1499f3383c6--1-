import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/cirugias - Listar cirugías con transacciones
export async function GET() {
  try {
    const cirugias = await db.cirugia.findMany({
      include: {
        transacciones: {
          include: { insumo: true },
        },
      },
      orderBy: { fechaEvento: "desc" },
    });

    // Enriquecer con totales financieros
    const cirugiasEnriquecidas = cirugias.map((cirugia) => {
      const totalTransacciones = cirugia.transacciones.length;
      const pendientes = cirugia.transacciones.filter(
        (t) => t.estatusConciliacion === "PENDIENTE"
      ).length;
      const conciliados = cirugia.transacciones.filter(
        (t) => t.estatusConciliacion === "CONCILIADO"
      ).length;

      const montoTotal = cirugia.transacciones.reduce(
        (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
        0
      );

      return {
        ...cirugia,
        totalTransacciones,
        pendientes,
        conciliados,
        montoTotal,
      };
    });

    return NextResponse.json(cirugiasEnriquecidas);
  } catch (error) {
    console.error("Error al obtener cirugías:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// POST /api/cirugias - Crear cirugía con transacciones de consumo (ACID)
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      folioQuirofano,
      fechaEvento,
      registroHospitalarioPaciente,
      nombrePaciente,
      rudMedico,
      nombreMedico,
      especialidad,
      consumos,
    } = body;

    // Validaciones de campos requeridos
    if (
      !folioQuirofano ||
      !fechaEvento ||
      !registroHospitalarioPaciente ||
      !nombrePaciente ||
      !rudMedico ||
      !nombreMedico ||
      !consumos ||
      !Array.isArray(consumos) ||
      consumos.length === 0
    ) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos, incluidos los consumos" },
        { status: 400 }
      );
    }

    // Verificar unicidad del folio
    const folioExiste = await db.cirugia.findUnique({
      where: { folioQuirofano },
    });

    if (folioExiste) {
      return NextResponse.json(
        { error: "El folio de quirófano ya existe" },
        { status: 409 }
      );
    }

    // Validar disponibilidad de insumos ANTES de la transacción
    for (const consumo of consumos) {
      const insumo = await db.insumo.findUnique({
        where: { id: consumo.insumoId },
        include: {
          transacciones: true,
          movimientosOrigen: true,
          movimientosDestino: true,
        },
      });

      if (!insumo) {
        return NextResponse.json(
          { error: `Insumo no encontrado: ${consumo.insumoId}` },
          { status: 404 }
        );
      }

      if (!insumo.activo) {
        return NextResponse.json(
          {
            error: `El insumo ${insumo.codigoIdentificador} está inactivo`,
          },
          { status: 400 }
        );
      }

      // Calcular disponibilidad actual
      const totalConsumido = insumo.transacciones.reduce(
        (acc, t) => acc + t.cantidadConsumida,
        0
      );

      const ampliaciones = insumo.movimientosOrigen
        .filter((m) => m.tipoMovimiento === "AMPLIACION_ART80")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      const reasignacionesRecibidas = insumo.movimientosDestino
        .filter((m) => m.tipoMovimiento === "REASIGNACION")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      const reasignacionesEnviadas = insumo.movimientosOrigen
        .filter((m) => m.tipoMovimiento === "REASIGNACION")
        .reduce((acc, m) => acc + m.montoVolumenModificado, 0);

      const volumenTotal =
        insumo.volumenMaximo +
        ampliaciones +
        reasignacionesRecibidas -
        reasignacionesEnviadas;

      const disponible = volumenTotal - totalConsumido;

      if (consumo.cantidadConsumida > disponible) {
        return NextResponse.json(
          {
            error: `Stock insuficiente para ${insumo.codigoIdentificador}. Disponible: ${Math.max(0, disponible)}, Solicitado: ${consumo.cantidadConsumida}`,
          },
          { status: 400 }
        );
      }
    }

    // Transacción ACID: Crear cirugía + todos los consumos
    const resultado = await db.$transaction(async (tx) => {
      // Crear la cirugía
      const cirugia = await tx.cirugia.create({
        data: {
          folioQuirofano,
          fechaEvento: new Date(fechaEvento),
          registroHospitalarioPaciente,
          nombrePaciente,
          rudMedico,
          nombreMedico,
          especialidad: especialidad || "",
          estatus: "ACTIVA",
        },
      });

      // Crear todas las transacciones de consumo
      const transacciones = await Promise.all(
        consumos.map((consumo: { insumoId: string; cantidadConsumida: number }) =>
          tx.transaccionConsumo.create({
            data: {
              insumoId: consumo.insumoId,
              cirugiaId: cirugia.id,
              cantidadConsumida: parseFloat(String(consumo.cantidadConsumida)),
              estatusConciliacion: "PENDIENTE",
            },
            include: { insumo: true },
          })
        )
      );

      return { cirugia, transacciones };
    });

    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    console.error("Error al crear cirugía:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
