"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  getPendientes,
  conciliarTransacciones,
  getConsumos,
} from "@/lib/api";
import type {
  AuditoriaPendientes,
  TransaccionConsumo,
  GrupoPendiente,
} from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ClipboardCheck,
  Lock,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

// ─── Shared animation variants ────────────────────────────────────────────────

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
} as const;

const fadeInUp = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 340, damping: 26 },
  },
};

const fadeInRow = {
  hidden: { opacity: 0, x: -12 },
  show: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, type: "spring" as const, stiffness: 300, damping: 24 },
  }),
};

const slideInRight = {
  hidden: { opacity: 0, x: 40 },
  show: {
    opacity: 1,
    x: 0,
    transition: { type: "spring" as const, stiffness: 260, damping: 22 },
  },
  exit: {
    opacity: 0,
    x: 40,
    transition: { duration: 0.2 },
  },
};

// ─── Summary Cards ────────────────────────────────────────────────────────────

function SummaryCards({
  resumen,
  loading,
}: {
  resumen: AuditoriaPendientes["resumen"] | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!resumen) return null;

  const cards = [
    {
      label: "Transacciones pendientes",
      value: resumen.totalPendientes,
      icon: AlertCircle,
      gradient: "from-amber-400 to-amber-600",
      borderGradient: "border-l-amber-500",
      iconBg: "bg-gradient-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-950/30",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Monto total pendiente",
      value: formatCurrency(resumen.montoTotalPendiente),
      icon: FileCheck,
      gradient: "from-rose-400 to-rose-600",
      borderGradient: "border-l-rose-500",
      iconBg: "bg-gradient-to-br from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-950/30",
      iconColor: "text-rose-600 dark:text-rose-400",
    },
    {
      label: "Folios afectados",
      value: resumen.totalFolios,
      icon: ClipboardCheck,
      gradient: "from-teal-400 to-teal-600",
      borderGradient: "border-l-teal-500",
      iconBg: "bg-gradient-to-br from-teal-100 to-teal-50 dark:from-teal-900/40 dark:to-teal-950/30",
      iconColor: "text-teal-600 dark:text-teal-400",
    },
  ];

  return (
    <motion.div
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      variants={staggerContainer}
      initial="hidden"
      animate="show"
    >
      {cards.map((c) => (
        <motion.div
          key={c.label}
          variants={fadeInUp}
          className={`border-l-4 ${c.borderGradient} rounded-xl`}
        >
          <Card className="rounded-xl rounded-tl-none rounded-bl-none bg-card/80 backdrop-blur-sm shadow-md hover:shadow-lg transition-shadow duration-300 border border-border/60">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-lg p-2.5 ${c.iconBg}`}
                >
                  <c.icon className={`h-5 w-5 ${c.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground truncate">{c.label}</p>
                  <p className="text-xl font-bold tracking-tight">{c.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}

// ─── Expandable Grupo Card ────────────────────────────────────────────────────

function GrupoCard({
  grupo,
  checked,
  onToggle,
}: {
  grupo: GrupoPendiente;
  checked: boolean;
  onToggle: (cirugiaId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const totalItems = grupo.transacciones.length;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
    >
      <Card
        className={`rounded-xl border-2 transition-all duration-300 ${
          checked
            ? "border-emerald-500/60 shadow-lg shadow-emerald-500/10 bg-card"
            : "border-border/60 bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md hover:border-border"
        } ${checked ? "ring-[3px] ring-emerald-500/20" : ""}`}
      >
        <CardHeader
          className="cursor-pointer select-none"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-start gap-3">
            {/* Animated Checkbox */}
            <motion.div
              whileTap={{ scale: 0.85 }}
              className="mt-0.5"
            >
              <motion.div
                animate={checked ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => onToggle(grupo.cirugiaId)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Seleccionar grupo ${grupo.folioQuirofano}`}
                  className={`mt-1 ${checked ? "data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600" : ""}`}
                />
              </motion.div>
            </motion.div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <CardTitle className="text-base">
                  {checked && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      className="inline-flex items-center mr-2"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-1" />
                    </motion.span>
                  )}
                  <span className={checked ? "text-emerald-700 dark:text-emerald-400" : ""}>
                    Folio: {grupo.folioQuirofano}
                  </span>
                </CardTitle>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <motion.div
                    animate={{ rotate: expanded ? 180 : 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.div>
                </div>
              </div>
              <CardDescription className="mt-1 space-y-0.5">
                <p>
                  Paciente: <span className="text-foreground font-medium">{grupo.nombrePaciente}</span>{" "}
                  · Médico: <span className="text-foreground font-medium">{grupo.nombreMedico}</span>
                </p>
                <p>
                  Fecha: {formatDate(grupo.fechaEvento)} ·{" "}
                  {totalItems} ítem{totalItems !== 1 ? "es" : ""} ·{" "}
                  Monto: <span className="font-medium text-foreground">{formatCurrency(grupo.montoTotal)}</span>
                </p>
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                height: {
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                },
                opacity: { duration: 0.2 },
              }}
              className="overflow-hidden"
            >
              <CardContent className="pt-0">
                <Separator className="mb-4" />
                <div className="rounded-md border overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="whitespace-nowrap">Insumo</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Cantidad</TableHead>
                        <TableHead className="whitespace-nowrap text-right">
                          Precio Unitario
                        </TableHead>
                        <TableHead className="whitespace-nowrap text-right">
                          Monto
                        </TableHead>
                        <TableHead className="whitespace-nowrap">Estatus</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {grupo.transacciones.map((t, idx) => (
                        <motion.tr
                          key={t.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: idx * 0.04,
                            type: "spring",
                            stiffness: 300,
                            damping: 24,
                          }}
                          className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                        >
                          <td className="p-2 align-middle text-sm">
                            {t.insumo?.codigoIdentificador} —{" "}
                            {t.insumo?.descripcion}
                          </td>
                          <td className="p-2 align-middle text-right text-sm">
                            {t.cantidadConsumida} {t.insumo?.unidadMedida}
                          </td>
                          <td className="p-2 align-middle text-right text-sm">
                            {formatCurrency(t.insumo?.precioUnitario ?? 0)}
                          </td>
                          <td className="p-2 align-middle text-right text-sm font-medium">
                            {formatCurrency(
                              (t.cantidadConsumida || 0) *
                                (t.insumo?.precioUnitario ?? 0)
                            )}
                          </td>
                          <td className="p-2 align-middle">
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800"
                            >
                              Pendiente
                            </Badge>
                          </td>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

// ─── Conciliados Table ────────────────────────────────────────────────────────

function ConciliadosTable({
  consumos,
  loading,
}: {
  consumos: TransaccionConsumo[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (consumos.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-12 text-muted-foreground"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-muted to-muted/60"
        >
          <Lock className="h-7 w-7 opacity-50" />
        </motion.div>
        <p className="text-sm">No hay registros conciliados aún.</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={staggerContainer}
      className="space-y-3"
    >
      {/* Immutability warning banner */}
      <motion.div
        variants={slideInRight}
        className="flex items-center gap-2.5 text-sm text-amber-800 dark:text-amber-300 bg-gradient-to-r from-amber-50/90 to-amber-100/60 dark:from-amber-950/40 dark:to-amber-900/20 backdrop-blur-sm border border-amber-200/80 dark:border-amber-800/60 rounded-xl px-4 py-3 shadow-sm"
      >
        <motion.div
          animate={{ rotate: [0, 8, -8, 0] }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatDelay: 4,
            ease: "easeInOut",
          }}
        >
          <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-amber-600 dark:text-amber-400" />
        </motion.div>
        <span className="font-medium">
          Los registros conciliados son inmutables y no pueden ser modificados.
        </span>
      </motion.div>

      {/* Table */}
      <motion.div
        variants={fadeInUp}
        className="rounded-xl border overflow-auto max-h-96 shadow-sm bg-card/80 backdrop-blur-sm"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Folio</TableHead>
              <TableHead className="whitespace-nowrap">Paciente</TableHead>
              <TableHead className="whitespace-nowrap">Insumo</TableHead>
              <TableHead className="whitespace-nowrap text-right">
                Cantidad
              </TableHead>
              <TableHead className="whitespace-nowrap text-right">
                Monto
              </TableHead>
              <TableHead className="whitespace-nowrap">
                Fecha Conciliación
              </TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {consumos.map((c, i) => (
              <motion.tr
                key={c.id}
                custom={i}
                variants={fadeInRow}
                initial="hidden"
                animate="show"
                className="border-b transition-colors hover:bg-muted/50"
              >
                <td className="p-2 align-middle text-sm font-medium">
                  {c.cirugia?.folioQuirofano ?? "—"}
                </td>
                <td className="p-2 align-middle text-sm">
                  {c.cirugia?.nombrePaciente ?? "—"}
                </td>
                <td className="p-2 align-middle text-sm">
                  {c.insumo?.codigoIdentificador} — {c.insumo?.descripcion}
                </td>
                <td className="p-2 align-middle text-right text-sm">
                  {c.cantidadConsumida} {c.insumo?.unidadMedida}
                </td>
                <td className="p-2 align-middle text-right text-sm font-medium">
                  {formatCurrency(
                    (c.cantidadConsumida || 0) *
                      (c.insumo?.precioUnitario ?? 0)
                  )}
                </td>
                <td className="p-2 align-middle text-sm whitespace-nowrap">
                  {formatDate(c.updatedAt)}
                </td>
                <td className="p-2 align-middle">
                  <motion.div
                    animate={{
                      opacity: [0.5, 0.8, 0.5],
                      scale: [1, 1.05, 1],
                    }}
                    transition={{
                      duration: 2.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.15,
                    }}
                  >
                    <Lock className="h-4 w-4 text-muted-foreground/60" />
                  </motion.div>
                </td>
              </motion.tr>
            ))}
          </TableBody>
        </Table>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AuditoriaView() {
  const [pendientes, setPendientes] = useState<AuditoriaPendientes | null>(
    null
  );
  const [conciliados, setConciliados] = useState<TransaccionConsumo[]>([]);
  const [loadingPendientes, setLoadingPendientes] = useState(true);
  const [loadingConciliados, setLoadingConciliados] = useState(true);
  const [selectedGrupos, setSelectedGrupos] = useState<Set<string>>(new Set());
  const [conciliando, setConciliando] = useState(false);

  const loadPendientes = useCallback(async () => {
    try {
      const data = await getPendientes();
      setPendientes(data);
    } catch {
      toast.error("Error al cargar consumos pendientes.");
    } finally {
      setLoadingPendientes(false);
    }
  }, []);

  const loadConciliados = useCallback(async () => {
    try {
      const data = await getConsumos({ estatus: "CONCILIADO" });
      setConciliados(data);
    } catch {
      toast.error("Error al cargar registros conciliados.");
    } finally {
      setLoadingConciliados(false);
    }
  }, []);

  useEffect(() => {
    loadPendientes();
    loadConciliados();
  }, [loadPendientes, loadConciliados]);

  function toggleGrupo(cirugiaId: string) {
    setSelectedGrupos((prev) => {
      const next = new Set(prev);
      if (next.has(cirugiaId)) {
        next.delete(cirugiaId);
      } else {
        next.add(cirugiaId);
      }
      return next;
    });
  }

  const allSelectedIds = useMemo(() => {
    if (!pendientes) return [];
    const ids: string[] = [];
    for (const grupo of pendientes.grupos) {
      if (selectedGrupos.has(grupo.cirugiaId)) {
        ids.push(...grupo.transacciones.map((t) => t.id));
      }
    }
    return ids;
  }, [pendientes, selectedGrupos]);

  const selectedCount = allSelectedIds.length;

  async function handleConciliar() {
    if (selectedCount === 0) {
      toast.error("No hay transacciones seleccionadas para conciliar.");
      return;
    }
    setConciliando(true);
    try {
      await conciliarTransacciones(allSelectedIds);
      toast.success(
        `${selectedCount} transacciones conciliadas. Registros ahora inmutables.`
      );
      setSelectedGrupos(new Set());
      await loadPendientes();
      await loadConciliados();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Error al conciliar transacciones."
      );
    } finally {
      setConciliando(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <h2 className="text-2xl font-bold tracking-tight">
          Auditoría y Conciliación
        </h2>
        <p className="text-muted-foreground">
          Revisa, concilia y cierra los consumos de insumos médicos por
          cirugía.
        </p>
      </motion.div>

      {/* Section 1: Pendientes */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="text-lg font-semibold">
            Consumos Pendientes de Conciliación
          </h3>
          <AnimatePresence>
            {selectedCount > 0 && (
              <motion.div
                key="conciliar-btn"
                initial={{ opacity: 0, scale: 0.9, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -8 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
              >
                <Button
                  onClick={handleConciliar}
                  disabled={conciliando}
                  className="gap-2 relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-shadow duration-300"
                >
                  {/* Animated glow overlay */}
                  <motion.span
                    className="absolute inset-0 bg-gradient-to-r from-emerald-400/0 via-teal-300/30 to-emerald-400/0"
                    animate={{
                      x: ["-100%", "100%"],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  <CheckCircle2 className="h-4 w-4 relative z-10" />
                  <span className="relative z-10">
                    {conciliando
                      ? "Conciliando…"
                      : `Conciliar Seleccionados (${selectedCount})`}
                  </span>
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <SummaryCards
          resumen={pendientes?.resumen ?? null}
          loading={loadingPendientes}
        />

        <div className="mt-6 space-y-4">
          {loadingPendientes ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : pendientes && pendientes.grupos.length > 0 ? (
            <ScrollArea className="max-h-[600px]">
              <div className="space-y-4 pr-4">
                {pendientes.grupos.map((g) => (
                  <GrupoCard
                    key={g.cirugiaId}
                    grupo={g}
                    checked={selectedGrupos.has(g.cirugiaId)}
                    onToggle={toggleGrupo}
                  />
                ))}
              </div>
            </ScrollArea>
          ) : (
            /* All done empty state */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center py-14 text-muted-foreground"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/50 dark:to-teal-950/40 shadow-inner"
              >
                <CheckCircle2 className="h-8 w-8 text-emerald-500 dark:text-emerald-400" />
              </motion.div>
              <p className="text-sm font-medium">Todo al día</p>
              <p className="text-xs mt-1">No hay consumos pendientes de conciliación.</p>
            </motion.div>
          )}
        </div>
      </section>

      <Separator />

      {/* Section 2: Conciliados */}
      <section>
        <h3 className="text-lg font-semibold mb-4">
          Historial de Conciliaciones
        </h3>
        <ConciliadosTable
          consumos={conciliados}
          loading={loadingConciliados}
        />
      </section>
    </div>
  );
}
