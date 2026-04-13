"use client";

import { useState, useEffect, useRef } from "react";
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
import { motion, useMotionValue, animate } from "framer-motion";

// ── Color constants ──────────────────────────────────────────
const ESPECIALIDAD_COLORS = [
  "#0d9488",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#10b981",
  "#f97316",
];

const KPI_GRADIENTS = [
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-teal-500 to-cyan-500",
  "from-rose-500 to-pink-500",
];

const KPI_ICON_COLORS = [
  "text-emerald-500",
  "text-amber-500",
  "text-teal-500",
  "text-rose-500",
];

const KPI_BG_COLORS = [
  "bg-emerald-500/10",
  "bg-amber-500/10",
  "bg-teal-500/10",
  "bg-rose-500/10",
];

// ── Motion variants ──────────────────────────────────────────
const EASE_OUT: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: EASE_OUT,
    },
  },
};

const fadeInScaleVariants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: EASE_OUT,
    },
  },
};

const rowVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: i * 0.04,
      duration: 0.35,
      ease: "easeOut" as const,
    },
  }),
};

const sectionVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: EASE_OUT,
    },
  },
};

// ── Utility functions ────────────────────────────────────────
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

// ── Animated Number Counter Hook ─────────────────────────────
function useAnimatedCounter(target: number, duration: number = 1.2) {
  const [displayValue, setDisplayValue] = useState(0);
  const motionValue = useMotionValue(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    motionValue.set(0);
    const controls = animate(motionValue, target, {
      duration,
      ease: [0.25, 0.46, 0.45, 0.94],
    });

    const unsubscribe = motionValue.on("change", (v) => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(() => {
        setDisplayValue(v);
      });
    });

    return () => {
      controls.stop();
      unsubscribe();
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration, motionValue]);

  return displayValue;
}

// ── Animated Currency Display ────────────────────────────────
function AnimatedCurrency({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const animatedVal = useAnimatedCounter(value, 1.4);
  return (
    <span className="text-2xl md:text-3xl font-bold tracking-tight tabular-nums">
      {formatCurrency(animatedVal)}
    </span>
  );
}

// ── Animated Percentage Display ──────────────────────────────
function AnimatedPercentage({ value }: { value: number }) {
  const animatedVal = useAnimatedCounter(value, 1.2);
  return (
    <span className="text-2xl md:text-3xl font-bold tracking-tight tabular-nums">
      {animatedVal.toFixed(1)}%
    </span>
  );
}

// ── Animated Progress Bar ────────────────────────────────────
function AnimatedProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const color = getProgressColor(value);
  const clamped = Math.min(value, 100);

  return (
    <div className={`relative h-2.5 w-full overflow-hidden rounded-full bg-muted ${className || ""}`}>
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: "0%" }}
        animate={{ width: `${clamped}%` }}
        transition={{
          duration: 1.0,
          ease: [0.25, 0.46, 0.45, 0.94],
          delay: 0.3,
        }}
      />
    </div>
  );
}

// ── Alert Progress Bar (animated) ────────────────────────────
function AlertProgressBar({ value }: { value: number }) {
  const color = getProgressColor(value);
  const clamped = Math.min(value, 100);

  return (
    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: "0%" }}
        animate={{ width: `${clamped}%` }}
        transition={{
          duration: 0.8,
          ease: [0.25, 0.46, 0.45, 0.94],
          delay: 0.2,
        }}
      />
    </div>
  );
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
    <div className="glass rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-foreground font-semibold">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

// ── Pulsing Alert Dot ────────────────────────────────────────
function PulsingDot({ color }: { color: string }) {
  const isCritical = color === "#ef4444";
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      {isCritical && (
        <span
          className="absolute inset-0 rounded-full animate-ping opacity-60"
          style={{ backgroundColor: color }}
        />
      )}
      <span
        className={`relative rounded-full ${isCritical ? "pulse-glow" : ""}`}
        style={{ backgroundColor: color, width: "10px", height: "10px" }}
      />
    </span>
  );
}

// ── Skeleton Loader ──────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* KPI skeleton */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <motion.div key={i} variants={itemVariants}>
            <Card className="rounded-xl card-elevated overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-7 w-32 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
      {/* Alert skeleton */}
      <motion.div variants={sectionVariants}>
        <Card className="rounded-xl card-elevated">
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </motion.div>
      {/* Charts skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-xl card-elevated">
            <CardHeader>
              <Skeleton className="h-5 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-xl card-elevated">
            <CardHeader>
              <Skeleton className="h-5 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </motion.div>
      </div>
      {/* Tables skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-xl card-elevated">
            <CardHeader>
              <Skeleton className="h-5 w-40" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-xl card-elevated">
            <CardHeader>
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ── KPI Card Component ───────────────────────────────────────
interface KPICardProps {
  title: string;
  icon: React.ReactNode;
  value: React.ReactNode;
  subtitle: string;
  gradientIndex: number;
}

function KPICard({ title, icon, value, subtitle, gradientIndex }: KPICardProps) {
  const gradient = KPI_GRADIENTS[gradientIndex % KPI_GRADIENTS.length];
  const iconColor = KPI_ICON_COLORS[gradientIndex % KPI_ICON_COLORS.length];
  const bgColor = KPI_BG_COLORS[gradientIndex % KPI_BG_COLORS.length];

  return (
    <motion.div variants={itemVariants} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
      <Card className="rounded-2xl card-elevated overflow-hidden border-0">
        {/* Gradient accent top bar */}
        <div className={`h-1 bg-gradient-to-r ${gradient}`} />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-5">
          <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </CardDescription>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${bgColor}`}>
            <span className={iconColor}>{icon}</span>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5 pt-0">
          <div className="mb-1">{value}</div>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </CardContent>
      </Card>
    </motion.div>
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
      <motion.div
        className="flex flex-col items-center justify-center py-20 text-center"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10">
          <AlertTriangle className="h-8 w-8 text-red-500" />
        </div>
        <p className="text-lg font-semibold text-foreground">Error</p>
        <p className="text-sm text-muted-foreground mt-1">{error}</p>
      </motion.div>
    );
  }
  if (!data) return null;

  const {
    kpis,
    alertas,
    ultimasCirugias,
    ultimosMovimientos,
    distribucionEspecialidad,
    topInsumosConsumo,
  } = data;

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
    shortDesc:
      item.descripcion.length > 35
        ? item.descripcion.slice(0, 32) + "…"
        : item.descripcion,
  }));

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── KPI Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KPICard
          title="Presupuesto Total"
          icon={<DollarSign className="h-4 w-4" />}
          value={<AnimatedCurrency value={kpis.presupuestoTotal} />}
          subtitle="Monto presupuestado"
          gradientIndex={0}
        />

        <KPICard
          title="Consumido Total"
          icon={<TrendingUp className="h-4 w-4" />}
          value={<AnimatedCurrency value={kpis.consumidoTotal} />}
          subtitle={`${kpis.totalInsumos} insumos registrados`}
          gradientIndex={1}
        />

        <KPICard
          title="Disponible"
          icon={<Wallet className="h-4 w-4" />}
          value={<AnimatedCurrency value={kpis.disponibleTotal} />}
          subtitle={`${kpis.transaccionesPendientes} transacciones pendientes`}
          gradientIndex={2}
        />

        <KPICard
          title="% Ejecución"
          icon={<BarChart3 className="h-4 w-4" />}
          value={<AnimatedPercentage value={kpis.porcentajeEjecucion} />}
          subtitle={`de ${kpis.totalCirugias} cirugías`}
          gradientIndex={3}
        />
      </div>

      {/* ── Execution Progress Overview ────────────────── */}
      <motion.div variants={sectionVariants}>
        <Card className="rounded-2xl card-elevated overflow-hidden border-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-foreground">
                Ejecución Presupuestal
              </span>
              <span className="text-sm font-bold tabular-nums" style={{ color: getProgressColor(kpis.porcentajeEjecucion) }}>
                {kpis.porcentajeEjecucion.toFixed(1)}%
              </span>
            </div>
            <AnimatedProgressBar value={kpis.porcentajeEjecucion} className="h-3" />
            <div className="mt-3 grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(kpis.presupuestoTotal)}
                </p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Presupuesto
                </p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {formatCurrency(kpis.consumidoTotal)}
                </p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Consumido
                </p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                  {formatCurrency(kpis.disponibleTotal)}
                </p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Disponible
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Alertas de Inventario ───────────────────────── */}
      <motion.div variants={sectionVariants}>
        <Card className="rounded-2xl card-elevated overflow-hidden border-0">
          <CardHeader className="pb-3 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                </div>
                <CardTitle className="text-base font-semibold">
                  Alertas de Inventario
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {alertas.rojo > 0 && (
                  <Badge className="badge-hover bg-red-500/15 text-red-600 border-red-200 dark:text-red-400 dark:border-red-800">
                    {alertas.rojo} Rojo
                  </Badge>
                )}
                {alertas.amarillo > 0 && (
                  <Badge className="badge-hover bg-amber-500/15 text-amber-600 border-amber-200 dark:text-amber-400 dark:border-amber-800">
                    {alertas.amarillo} Amarillo
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {alertas.items.length === 0 ? (
              <motion.div
                className="flex items-center gap-2 py-4 text-emerald-600 dark:text-emerald-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Activity className="h-4 w-4" />
                <span className="text-sm font-medium">Todo en orden</span>
              </motion.div>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                {alertas.items.map((alert, index) => {
                  const dotColor = getAlertColor(alert.semaforo);
                  const isCritical = alert.semaforo === "rojo" || alert.semaforo === "bloqueado";
                  return (
                    <motion.div
                      key={alert.id}
                      className={`rounded-xl border p-3.5 space-y-2.5 transition-colors hover:bg-muted/50 ${
                        isCritical ? "border-red-200 dark:border-red-800/50 bg-red-500/[0.03] dark:bg-red-500/[0.05]" : ""
                      }`}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.1 + index * 0.05,
                        duration: 0.4,
                        ease: "easeOut",
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <PulsingDot color={dotColor} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-semibold text-foreground">
                              {alert.codigo}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {alert.descripcion}
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className="badge-hover shrink-0 text-[10px] px-1.5 py-0"
                          style={{
                            color: dotColor,
                            borderColor: `${dotColor}40`,
                            backgroundColor: `${dotColor}10`,
                          }}
                        >
                          {alert.semaforo.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="ml-[26px] space-y-1.5">
                        <AlertProgressBar value={alert.porcentajeConsumido} />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{alert.porcentajeConsumido.toFixed(1)}% consumido</span>
                          <span className="font-medium">Disponible: {alert.disponible}</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Charts Section ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Top Insumos por Consumo */}
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-2xl card-elevated overflow-hidden border-0">
            <CardHeader className="pb-2 pt-5 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10">
                  <BarChart3 className="h-4 w-4 text-teal-500" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold">
                    Top Insumos por Consumo
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Mayores montos consumidos
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {insumosChartData.length > 0 ? (
                <div className="min-h-[280px]">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={insumosChartData}
                      layout="vertical"
                      margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="hsl(var(--border))"
                      />
                      <XAxis
                        type="number"
                        tickFormatter={(v: number) => formatCurrency(v)}
                        fontSize={11}
                        tick={{ fill: "hsl(var(--muted-foreground))" }}
                      />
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
                        radius={[0, 6, 6, 0]}
                        barSize={20}
                        animationDuration={1200}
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
        </motion.div>

        {/* Distribución por Especialidad */}
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-2xl card-elevated overflow-hidden border-0">
            <CardHeader className="pb-2 pt-5 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
                  <Activity className="h-4 w-4 text-violet-500" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold">
                    Distribución por Especialidad
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Cirugías realizadas por especialidad
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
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
                        animationDuration={1200}
                      >
                        {especialidadData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={ESPECIALIDAD_COLORS[index % ESPECIALIDAD_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          `${value} cirugías`,
                          name,
                        ]}
                        contentStyle={{
                          borderRadius: "12px",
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
        </motion.div>
      </div>

      {/* ── Recent Activity ─────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Últimas Cirugías */}
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-2xl card-elevated overflow-hidden border-0">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-base font-semibold">
                Últimas Cirugías
              </CardTitle>
              <CardDescription className="text-xs">
                {kpis.totalCirugias} cirugías registradas
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {ultimasCirugias.length > 0 ? (
                <div className="max-h-80 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Folio
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Paciente
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden sm:table-cell">
                          Esp.
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">
                          Monto
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Estatus
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ultimasCirugias.map((cir, i) => (
                        <motion.tr
                          key={cir.id}
                          className="table-row-hover border-b border-border/50 last:border-0"
                          variants={rowVariants}
                          initial="hidden"
                          animate="visible"
                          custom={i}
                        >
                          <TableCell className="font-mono text-xs py-3">
                            {cir.folio}
                          </TableCell>
                          <TableCell className="text-xs max-w-[120px] truncate py-3">
                            {cir.paciente}
                          </TableCell>
                          <TableCell className="text-xs hidden sm:table-cell py-3">
                            {cir.especialidad}
                          </TableCell>
                          <TableCell className="text-xs text-right font-medium py-3 tabular-nums">
                            {formatCurrency(cir.monto)}
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge
                              className={`badge-hover text-[10px] px-1.5 py-0 ${
                                cir.estatus === "CONCLUIDA"
                                  ? "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800"
                                  : cir.estatus === "ACTIVA"
                                  ? "bg-teal-500/15 text-teal-600 border-teal-200 dark:text-teal-400 dark:border-teal-800"
                                  : "bg-gray-500/15 text-gray-600 border-gray-200 dark:text-gray-400 dark:border-gray-800"
                              }`}
                            >
                              {cir.estatus}
                            </Badge>
                          </TableCell>
                        </motion.tr>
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
        </motion.div>

        {/* Últimos Movimientos */}
        <motion.div variants={fadeInScaleVariants}>
          <Card className="rounded-2xl card-elevated overflow-hidden border-0">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-base font-semibold">
                Últimos Movimientos
              </CardTitle>
              <CardDescription className="text-xs">
                Movimientos administrativos recientes
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {ultimosMovimientos.length > 0 ? (
                <div className="max-h-80 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Tipo
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden lg:table-cell">
                          Origen → Destino
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">
                          Monto
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden sm:table-cell">
                          Autorizador
                        </TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Fecha
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ultimosMovimientos.map((mov, i) => (
                        <motion.tr
                          key={mov.id}
                          className="table-row-hover border-b border-border/50 last:border-0"
                          variants={rowVariants}
                          initial="hidden"
                          animate="visible"
                          custom={i}
                        >
                          <TableCell className="py-3">
                            <Badge
                              className={`badge-hover text-[10px] px-1.5 py-0 ${
                                mov.tipo === "AMPLIACION_ART80"
                                  ? "bg-teal-500/15 text-teal-600 border-teal-200 dark:text-teal-400 dark:border-teal-800"
                                  : "bg-amber-500/15 text-amber-600 border-amber-200 dark:text-amber-400 dark:border-amber-800"
                              }`}
                            >
                              {mov.tipo === "AMPLIACION_ART80"
                                ? "AMPLIACIÓN"
                                : "REASIGNACIÓN"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs hidden lg:table-cell max-w-[140px] truncate py-3">
                            {mov.insumoOrigen}
                            {mov.insumoDestino
                              ? ` → ${mov.insumoDestino}`
                              : ""}
                          </TableCell>
                          <TableCell className="text-xs text-right font-medium py-3 tabular-nums">
                            {formatCurrency(mov.monto)}
                          </TableCell>
                          <TableCell className="text-xs hidden sm:table-cell py-3">
                            {mov.autorizador}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap py-3">
                            {formatDate(mov.fecha)}
                          </TableCell>
                        </motion.tr>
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
        </motion.div>
      </div>
    </motion.div>
  );
}
