import type {
  DashboardData,
  InsumoConDisponibilidad,
  Cirugia,
  MovimientoAdministrativo,
  AuditoriaPendientes,
  NuevaCirugiaForm,
  AmpliacionForm,
  ReasignacionForm,
  TransaccionConsumo,
} from "./types";

const API_BASE = "/api";

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Error desconocido" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  return response.json();
}

// Dashboard
export async function getDashboard(): Promise<DashboardData> {
  return fetchJSON<DashboardData>(`${API_BASE}/dashboard`);
}

// Insumos
export async function getInsumos(): Promise<InsumoConDisponibilidad[]> {
  return fetchJSON<InsumoConDisponibilidad[]>(`${API_BASE}/insumos`);
}

export async function getInsumoById(
  id: string
): Promise<{
  id: string;
  codigoIdentificador: string;
  descripcion: string;
  precioUnitario: number;
  volumenMinimo: number;
  volumenMaximo: number;
  unidadMedida: string;
  activo: boolean;
  transacciones: Array<{
    id: string;
    cantidadConsumida: number;
    estatusConciliacion: string;
    cirugia: {
      id: string;
      folioQuirofano: string;
      fechaEvento: string;
      nombrePaciente: string;
      estatus: string;
    } | null;
    createdAt: string;
  }>;
  movimientosOrigen: Array<{
    id: string;
    tipoMovimiento: string;
    montoVolumenModificado: number;
    justificacion: string;
    autorizadorNombre: string;
    timestamp: string;
    insumoDestino: {
      id: string;
      codigoIdentificador: string;
      descripcion: string;
    } | null;
  }>;
  movimientosDestino: Array<{
    id: string;
    tipoMovimiento: string;
    montoVolumenModificado: number;
    justificacion: string;
    autorizadorNombre: string;
    timestamp: string;
    insumoAfectado: {
      id: string;
      codigoIdentificador: string;
      descripcion: string;
    };
  }>;
}> {
  return fetchJSON(`${API_BASE}/insumos/${id}`);
}

// Cirugías
export async function getCirugias(): Promise<Cirugia[]> {
  return fetchJSON<Cirugia[]>(`${API_BASE}/cirugias`);
}

export async function crearCirugia(data: NuevaCirugiaForm): Promise<{ cirugia: Cirugia; transacciones: TransaccionConsumo[] }> {
  return fetchJSON(`${API_BASE}/cirugias`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Consumos
export async function getConsumos(params?: { estatus?: string; cirugiaId?: string; insumoId?: string }): Promise<TransaccionConsumo[]> {
  const searchParams = new URLSearchParams();
  if (params?.estatus) searchParams.set("estatus", params.estatus);
  if (params?.cirugiaId) searchParams.set("cirugiaId", params.cirugiaId);
  if (params?.insumoId) searchParams.set("insumoId", params.insumoId);
  const query = searchParams.toString();
  return fetchJSON<TransaccionConsumo[]>(`${API_BASE}/consumos${query ? `?${query}` : ""}`);
}

// Movimientos
export async function getMovimientos(): Promise<MovimientoAdministrativo[]> {
  return fetchJSON<MovimientoAdministrativo[]>(`${API_BASE}/movimientos`);
}

export async function crearAmpliacion(data: AmpliacionForm): Promise<unknown> {
  return fetchJSON(`${API_BASE}/movimientos/ampliacion`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function crearReasignacion(data: ReasignacionForm): Promise<unknown> {
  return fetchJSON(`${API_BASE}/movimientos/reasignacion`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Auditoría
export async function getPendientes(): Promise<AuditoriaPendientes> {
  return fetchJSON<AuditoriaPendientes>(`${API_BASE}/auditoria/pendientes`);
}

export async function conciliarTransacciones(transaccionIds: string[]): Promise<unknown> {
  return fetchJSON(`${API_BASE}/auditoria/conciliar`, {
    method: "POST",
    body: JSON.stringify({ transaccionIds }),
  });
}
