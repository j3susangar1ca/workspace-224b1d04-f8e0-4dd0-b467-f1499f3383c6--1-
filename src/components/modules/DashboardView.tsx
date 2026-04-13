"use client";

import { useState, useEffect } from "react";
import { getDashboard } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  TrendingUp,
  Wallet,
  BarChart3,
  AlertTriangle,
  Activity,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

// ── Color constants ──────────────────────────────────────────
const ESPECIALIDAD_COLORS = [
  "#0d9488",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
];

function getAlertColor(semaforo: string): string {
  if (semaforo === "rojo" || semaforo === "bloqueado") return "#ef4444";
  if (semaforo === "amarillo") return "#eab308";
  return "#10b981";
}

function getProgressColor(pct: number): string {
  if (pct >= 95) return "#ef4444";
  if (pct >= 80) return "#eab308";
  return "#10b981";
}

// ── Custom Tooltip for charts ────────────────────────────────
function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-foreground font-semibold">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

// ── Skeleton Loader ──────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* KPI skeleton */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4 rounded" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-32 mb-1" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      {/* Alert skeleton */}
      <Card className="rounded-xl">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
      {/* Charts skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
        <Card className="rounded-xl">
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
      {/* Tables skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
        <Card className="rounded-xl">
          <CardHeader>
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ── Main Dashboard Component ─────────────────────────────────
export default function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const result = await getDashboard();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Error al cargar datos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive mb-3" />
        <p className="text-lg font-semibold text-foreground">Error</p>
        <p className="text-sm text-muted-foreground mt-1">{error}</p>
      </div>
    );
  }
  if (!data) return null;

  const { kpis, alertas, ultimasCirugias, ultimosMovimientos, distribucionEspecialidad, topInsumosConsumo } = data;

  // Transform distribution record into array for recharts
  const especialidadData = Object.entries(distribucionEspecialidad).map(
    ([especialidad, info]) => ({
      name: especialidad,
      value: info.count,
      monto: info.monto,
    })
  );

  // Truncate top insumos descriptions for chart
  const insumosChartData = topInsumosConsumo.map((item) => ({
    ...item,
    shortDesc: item.descripcion.length > 35 ? item.descripcion.slice(0, 32) + "…" : item.descripcion,
  }));

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {/* Presupuesto Total */}
        <div className="border-l-4 border-l-emerald-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Presupuesto Total</CardDescription>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl md:text-3xl font-bold">{formatCurrency(kpis.presupuestoTotal)}</p>
              <p className="text-xs text-muted-foreground">Monto presupuestado</p>
            </CardContent>
          </Card>
        </div>

        {/* Consumido Total */}
        <div className="border-l-4 border-l-amber-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Consumido Total</CardDescription>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl md:text-3xl font-bold">{formatCurrency(kpis.consumidoTotal)}</p>
              <p className="text-xs text-muted-foreground">{kpis.totalInsumos} insumos registrados</p>
            </CardContent>
          </Card>
        </div>

        {/* Disponible */}
        <div className="border-l-4 border-l-teal-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Disponible</CardDescription>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl md:text-3xl font-bold">{formatCurrency(kpis.disponibleTotal)}</p>
              <p className="text-xs text-muted-foreground">{kpis.transaccionesPendientes} transacciones pendientes</p>
            </CardContent>
          </Card>
        </div>

        {/* % Ejecución */}
        <div className="border-l-4 border-l-violet-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>% Ejecución</CardDescription>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl md:text-3xl font-bold">{kpis.porcentajeEjecucion.toFixed(1)}%</p>
              <Progress value={kpis.porcentajeEjecucion} className="mt-2 h-2.5" />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Alertas de Inventario ───────────────────────── */}
      <Card className="rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <CardTitle className="text-base">Alertas de Inventario</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {alertas.rojo > 0 && (
                <Badge className="bg-red-500/15 text-red-600 border-red-200 dark:text-red-400 dark:border-red-800">
                  {alertas.rojo} Rojo
                </Badge>
              )}
              {alertas.amarillo > 0 && (
                <Badge className="bg-yellow-500/15 text-yellow-600 border-yellow-200 dark:text-yellow-400 dark:border-yellow-800">
                  {alertas.amarillo} Amarillo
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {alertas.items.length === 0 ? (
            <div className="flex items-center gap-2 py-4 text-emerald-600 dark:text-emerald-400">
              <Activity className="h-4 w-4" />
              <span className="text-sm font-medium">Todo en orden</span>
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
              {alertas.items.map((alert) => {
                const pctColor = getProgressColor(alert.porcentajeConsumido);
                const dotColor = getAlertColor(alert.semaforo);
                return (
                  <div
                    key={alert.id}
                    className="rounded-lg border p-3 space-y-2 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-foreground">
                            {alert.codigo}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {alert.descripcion}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="ml-5 space-y-1">
                      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(alert.porcentajeConsumido, 100)}%`,
                            backgroundColor: pctColor,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{alert.porcentajeConsumido.toFixed(1)}% consumido</span>
                        <span className="font-medium">Disponible: {alert.disponible}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Charts Section ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Top Insumos por Consumo */}
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Insumos por Consumo</CardTitle>
            <CardDescription>Mayores montos consumidos</CardDescription>
          </CardHeader>
          <CardContent>
            {insumosChartData.length > 0 ? (
              <div className="min-h-[280px]">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={insumosChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v: number) => formatCurrency(v)} fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="shortDesc"
                      width={140}
                      fontSize={11}
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                    />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Bar
                      dataKey="monto"
                      fill="#0d9488"
                      radius={[0, 4, 4, 0]}
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-sm text-muted-foreground">
                Sin datos de consumo
              </div>
            )}
          </CardContent>
        </Card>

        {/* Distribución por Especialidad */}
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Distribución por Especialidad</CardTitle>
            <CardDescription>Cirugías realizadas por especialidad</CardDescription>
          </CardHeader>
          <CardContent>
            {especialidadData.length > 0 ? (
              <div className="min-h-[280px]">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={especialidadData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      labelLine={{ strokeWidth: 1 }}
                      fontSize={11}
                    >
                      {especialidadData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={ESPECIALIDAD_COLORS[index % ESPECIALIDAD_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [`${value} cirugías`, name]}
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid hsl(var(--border))",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      iconSize={8}
                      formatter={(value: string) => (
                        <span className="text-xs">{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-sm text-muted-foreground">
                Sin datos de especialidades
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Activity ─────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Últimas Cirugías */}
        <Card className="rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Últimas Cirugías</CardTitle>
            <CardDescription>{kpis.totalCirugias} cirugías registradas</CardDescription>
          </CardHeader>
          <CardContent>
            {ultimasCirugias.length > 0 ? (
              <div className="max-h-80 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Folio</TableHead>
                      <TableHead className="text-xs">Paciente</TableHead>
                      <TableHead className="text-xs hidden sm:table-cell">Esp.</TableHead>
                      <TableHead className="text-xs text-right">Monto</TableHead>
                      <TableHead className="text-xs">Estatus</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ultimasCirugias.map((cir) => (
                      <TableRow key={cir.id}>
                        <TableCell className="font-mono text-xs">{cir.folio}</TableCell>
                        <TableCell className="text-xs max-w-[120px] truncate">{cir.paciente}</TableCell>
                        <TableCell className="text-xs hidden sm:table-cell">{cir.especialidad}</TableCell>
                        <TableCell className="text-xs text-right font-medium">
                          {formatCurrency(cir.monto)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              cir.estatus === "CONCLUIDA"
                                ? "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800"
                                : cir.estatus === "ACTIVA"
                                ? "bg-sky-500/15 text-sky-600 border-sky-200 dark:text-sky-400 dark:border-sky-800"
                                : "bg-gray-500/15 text-gray-600 border-gray-200 dark:text-gray-400 dark:border-gray-800"
                            }
                          >
                            {cir.estatus}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                Sin cirugías registradas
              </div>
            )}
          </CardContent>
        </Card>

        {/* Últimos Movimientos */}
        <Card className="rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Últimos Movimientos</CardTitle>
            <CardDescription>Movimientos administrativos recientes</CardDescription>
          </CardHeader>
          <CardContent>
            {ultimosMovimientos.length > 0 ? (
              <div className="max-h-80 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Tipo</TableHead>
                      <TableHead className="text-xs hidden lg:table-cell">Origen → Destino</TableHead>
                      <TableHead className="text-xs text-right">Monto</TableHead>
                      <TableHead className="text-xs hidden sm:table-cell">Autorizador</TableHead>
                      <TableHead className="text-xs">Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ultimosMovimientos.map((mov) => (
                      <TableRow key={mov.id}>
                        <TableCell>
                          <Badge
                            className={
                              mov.tipo === "AMPLIACION_ART80"
                                ? "bg-sky-500/15 text-sky-600 border-sky-200 dark:text-sky-400 dark:border-sky-800"
                                : "bg-orange-500/15 text-orange-600 border-orange-200 dark:text-orange-400 dark:border-orange-800"
                            }
                          >
                            {mov.tipo === "AMPLIACION_ART80"
                              ? "AMPLIACIÓN"
                              : "REASIGNACIÓN"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs hidden lg:table-cell max-w-[140px] truncate">
                          {mov.insumoOrigen}
                          {mov.insumoDestino ? ` → ${mov.insumoDestino}` : ""}
                        </TableCell>
                        <TableCell className="text-xs text-right font-medium">
                          {formatCurrency(mov.monto)}
                        </TableCell>
                        <TableCell className="text-xs hidden sm:table-cell">{mov.autorizador}</TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(mov.fecha)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                Sin movimientos registrados
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
