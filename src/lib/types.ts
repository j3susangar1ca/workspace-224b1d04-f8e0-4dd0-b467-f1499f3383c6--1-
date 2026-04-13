// ========================================
// Tipos compartidos para el sistema de gestión de insumos médicos
// ========================================

export interface InsumoConDisponibilidad {
  id: string;
  codigoIdentificador: string;
  descripcion: string;
  precioUnitario: number;
  volumenMinimo: number;
  volumenMaximo: number;
  unidadMedida: string;
  totalConsumido: number;
  ampliaciones: number;
  reasignacionesRecibidas: number;
  reasignacionesEnviadas: number;
  volumenTotal: number;
  disponible: number;
  porcentajeConsumido: number;
  semaforo: "verde" | "amarillo" | "rojo" | "bloqueado";
  montoTotalDisponible: number;
  montoTotalConsumido: number;
  montoPresupuestado: number;
}

export interface Cirugia {
  id: string;
  folioQuirofano: string;
  fechaEvento: string;
  registroHospitalarioPaciente: string;
  nombrePaciente: string;
  rudMedico: string;
  nombreMedico: string;
  especialidad: string;
  estatus: "ACTIVA" | "CONCLUIDA" | "CANCELADA";
  totalTransacciones: number;
  pendientes: number;
  conciliados: number;
  montoTotal: number;
  transacciones?: TransaccionConsumo[];
  createdAt: string;
  updatedAt: string;
}

export interface TransaccionConsumo {
  id: string;
  insumoId: string;
  cirugiaId: string;
  cantidadConsumida: number;
  estatusConciliacion: "PENDIENTE" | "CONCILIADO";
  insumo: {
    id: string;
    codigoIdentificador: string;
    descripcion: string;
    precioUnitario: number;
    unidadMedida: string;
  };
  cirugia?: Cirugia;
  monto?: number;
  createdAt: string;
  updatedAt: string;
}

export interface MovimientoAdministrativo {
  id: string;
  tipoMovimiento: "AMPLIACION_ART80" | "REASIGNACION";
  insumoAfectadoId: string;
  insumoDestinoId: string | null;
  montoVolumenModificado: number;
  justificacion: string;
  autorizadorId: string;
  autorizadorNombre: string;
  timestamp: string;
  insumoAfectado: { id: string; codigoIdentificador: string; descripcion: string };
  insumoDestino: { id: string; codigoIdentificador: string; descripcion: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  kpis: {
    totalInsumos: number;
    totalCirugias: number;
    cirugiasActivas: number;
    cirugiasConcluidas: number;
    presupuestoTotal: number;
    consumidoTotal: number;
    disponibleTotal: number;
    porcentajeEjecucion: number;
    transaccionesPendientes: number;
    transaccionesConciliadas: number;
    montoPendiente: number;
    montoConciliado: number;
  };
  alertas: {
    total: number;
    rojo: number;
    amarillo: number;
    items: Array<{
      id: string;
      codigo: string;
      descripcion: string;
      semaforo: "verde" | "amarillo" | "rojo" | "bloqueado";
      porcentajeConsumido: number;
      disponible: number;
      volumenTotal: number;
      precioUnitario: number;
    }>;
  };
  ultimasCirugias: Array<{
    id: string;
    folio: string;
    paciente: string;
    medico: string;
    especialidad: string;
    fecha: string;
    estatus: string;
    totalInsumos: number;
    monto: number;
  }>;
  ultimosMovimientos: Array<{
    id: string;
    tipo: string;
    insumoOrigen: string;
    insumoDestino: string | null;
    monto: number;
    justificacion: string;
    autorizador: string;
    fecha: string;
  }>;
  distribucionEspecialidad: Record<string, { count: number; monto: number }>;
  topInsumosConsumo: Array<{
    codigo: string;
    descripcion: string;
    cantidad: number;
    monto: number;
  }>;
}

export interface GrupoPendiente {
  cirugiaId: string;
  folioQuirofano: string;
  nombrePaciente: string;
  fechaEvento: string;
  nombreMedico: string;
  especialidad: string;
  transacciones: TransaccionConsumo[];
  montoTotal: number;
}

export interface AuditoriaPendientes {
  grupos: GrupoPendiente[];
  resumen: {
    totalPendientes: number;
    montoTotalPendiente: number;
    totalFolios: number;
  };
}

// Formularios
export interface NuevaCirugiaForm {
  folioQuirofano: string;
  fechaEvento: string;
  registroHospitalarioPaciente: string;
  nombrePaciente: string;
  rudMedico: string;
  nombreMedico: string;
  especialidad: string;
  consumos: Array<{
    insumoId: string;
    cantidadConsumida: number;
  }>;
}

export interface AmpliacionForm {
  insumoId: string;
  montoVolumenModificado: number;
  justificacion: string;
  autorizadorId: string;
  autorizadorNombre: string;
}

export interface ReasignacionForm {
  insumoOrigenId: string;
  insumoDestinoId: string;
  montoVolumenModificado: number;
  justificacion: string;
  autorizadorId: string;
  autorizadorNombre: string;
}

// Utilidad para formatear moneda
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Utilidad para formatear fecha
export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateStr));
}
