import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/dashboard - Resumen general del sistema en tiempo real
export async function GET() {
  try {
    // Obtener todos los datos necesarios para el dashboard
    const [insumos, cirugias, transacciones, movimientos] = await Promise.all([
      db.insumo.findMany({
        where: { activo: true },
        include: {
          transacciones: true,
          movimientosOrigen: true,
          movimientosDestino: true,
        },
      }),
      db.cirugia.findMany({
        include: {
          transacciones: { include: { insumo: true } },
        },
        orderBy: { fechaEvento: "desc" },
      }),
      db.transaccionConsumo.findMany({
        include: { insumo: true, cirugia: true },
      }),
      db.movimientoAdministrativo.findMany({
        include: { insumoAfectado: true, insumoDestino: true },
        orderBy: { timestamp: "desc" },
      }),
    ]);

    // KPIs Generales
    const totalInsumos = insumos.length;
    const totalCirugias = cirugias.length;
    const cirugiasActivas = cirugias.filter((c) => c.estatus === "ACTIVA").length;
    const cirugiasConcluidas = cirugias.filter((c) => c.estatus === "CONCLUIDA").length;

    // Calcular presupuesto
    let presupuestoTotal = 0;
    let consumidoTotal = 0;
    let disponibleTotal = 0;

    const alertasInsumos = [];

    for (const insumo of insumos) {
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

      const disponible = Math.max(0, volumenTotal - totalConsumido);
      const porcentajeConsumido = volumenTotal > 0 ? (totalConsumido / volumenTotal) * 100 : 0;

      const montoPresupuestado = volumenTotal * insumo.precioUnitario;
      const montoConsumido = totalConsumido * insumo.precioUnitario;
      const montoDisponible = disponible * insumo.precioUnitario;

      presupuestoTotal += montoPresupuestado;
      consumidoTotal += montoConsumido;
      disponibleTotal += montoDisponible;

      let semaforo: "verde" | "amarillo" | "rojo" | "bloqueado" = "verde";
      if (porcentajeConsumido >= 100) semaforo = "bloqueado";
      else if (porcentajeConsumido >= 95) semaforo = "rojo";
      else if (porcentajeConsumido >= 80) semaforo = "amarillo";

      if (semaforo !== "verde") {
        alertasInsumos.push({
          id: insumo.id,
          codigo: insumo.codigoIdentificador,
          descripcion: insumo.descripcion,
          semaforo,
          porcentajeConsumido: Math.round(porcentajeConsumido * 100) / 100,
          disponible,
          volumenTotal,
          precioUnitario: insumo.precioUnitario,
        });
      }
    }

    // Transacciones pendientes y conciliadas
    const transaccionesPendientes = transacciones.filter(
      (t) => t.estatusConciliacion === "PENDIENTE"
    );
    const transaccionesConciliadas = transacciones.filter(
      (t) => t.estatusConciliacion === "CONCILIADO"
    );

    const montoPendiente = transaccionesPendientes.reduce(
      (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
      0
    );
    const montoConciliado = transaccionesConciliadas.reduce(
      (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
      0
    );

    // Últimas cirugías
    const ultimasCirugias = cirugias.slice(0, 5).map((c) => {
      const monto = c.transacciones.reduce(
        (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
        0
      );
      return {
        id: c.id,
        folio: c.folioQuirofano,
        paciente: c.nombrePaciente,
        medico: c.nombreMedico,
        especialidad: c.especialidad,
        fecha: c.fechaEvento,
        estatus: c.estatus,
        totalInsumos: c.transacciones.length,
        monto,
      };
    });

    // Últimos movimientos
    const ultimosMovimientos = movimientos.slice(0, 5).map((m) => ({
      id: m.id,
      tipo: m.tipoMovimiento,
      insumoOrigen: m.insumoAfectado.codigoIdentificador,
      insumoDestino: m.insumoDestino?.codigoIdentificador ?? null,
      monto: m.montoVolumenModificado,
      justificacion: m.justificacion.substring(0, 80) + "...",
      autorizador: m.autorizadorNombre,
      fecha: m.timestamp,
    }));

    // Distribución por especialidad
    const distribucionEspecialidad = new Map<string, { count: number; monto: number }>();
    for (const c of cirugias) {
      const esp = c.especialidad || "Sin Especialidad";
      const monto = c.transacciones.reduce(
        (acc, t) => acc + t.cantidadConsumida * t.insumo.precioUnitario,
        0
      );
      if (!distribucionEspecialidad.has(esp)) {
        distribucionEspecialidad.set(esp, { count: 0, monto: 0 });
      }
      const entry = distribucionEspecialidad.get(esp)!;
      entry.count += 1;
      entry.monto += monto;
    }

    // Conteo de alertas por semáforo
    const alertasRojo = alertasInsumos.filter((a) => a.semaforo === "rojo" || a.semaforo === "bloqueado").length;
    const alertasAmarillo = alertasInsumos.filter((a) => a.semaforo === "amarillo").length;

    return NextResponse.json({
      kpis: {
        totalInsumos,
        totalCirugias,
        cirugiasActivas,
        cirugiasConcluidas,
        presupuestoTotal: Math.round(presupuestoTotal * 100) / 100,
        consumidoTotal: Math.round(consumidoTotal * 100) / 100,
        disponibleTotal: Math.round(disponibleTotal * 100) / 100,
        porcentajeEjecucion:
          presupuestoTotal > 0
            ? Math.round((consumidoTotal / presupuestoTotal) * 10000) / 100
            : 0,
        transaccionesPendientes: transaccionesPendientes.length,
        transaccionesConciliadas: transaccionesConciliadas.length,
        montoPendiente: Math.round(montoPendiente * 100) / 100,
        montoConciliado: Math.round(montoConciliado * 100) / 100,
      },
      alertas: {
        total: alertasInsumos.length,
        rojo: alertasRojo,
        amarillo: alertasAmarillo,
        items: alertasInsumos.sort((a, b) => b.porcentajeConsumido - a.porcentajeConsumido),
      },
      ultimasCirugias,
      ultimosMovimientos,
      distribucionEspecialidad: Object.fromEntries(distribucionEspecialidad),
      // Top insumos por consumo
      topInsumosConsumo: insumos
        .map((insumo) => {
          const totalConsumido = insumo.transacciones.reduce(
            (acc, t) => acc + t.cantidadConsumida,
            0
          );
          const monto = totalConsumido * insumo.precioUnitario;
          return {
            codigo: insumo.codigoIdentificador,
            descripcion: insumo.descripcion.substring(0, 40),
            cantidad: totalConsumido,
            monto,
          };
        })
        .filter((i) => i.cantidad > 0)
        .sort((a, b) => b.monto - a.monto)
        .slice(0, 8),
    });
  } catch (error) {
    console.error("Error al obtener dashboard:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
