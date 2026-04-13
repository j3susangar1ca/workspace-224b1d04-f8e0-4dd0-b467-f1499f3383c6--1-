"use client";

import { useState, useEffect, Fragment, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getInsumos, getCirugias, crearCirugia } from "@/lib/api";
import type { InsumoConDisponibilidad, Cirugia, NuevaCirugiaForm } from "@/lib/types";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Trash2,
  Scissors,
  AlertCircle,
  CheckCircle,
  ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";

// ── Types ───────────────────────────────────────────────────
interface ConsumoRow {
  tempId: string;
  insumoId: string;
  cantidad: number;
}

interface FormState {
  folioQuirofano: string;
  fechaEvento: string;
  registroHospitalarioPaciente: string;
  nombrePaciente: string;
  rudMedico: string;
  nombreMedico: string;
  especialidad: string;
}

const EMPTY_FORM: FormState = {
  folioQuirofano: "",
  fechaEvento: "",
  registroHospitalarioPaciente: "",
  nombrePaciente: "",
  rudMedico: "",
  nombreMedico: "",
  especialidad: "",
};

function getNowLocal(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

// ── Animation Variants ──────────────────────────────────────
const tabContentVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: "easeIn" as const },
  },
};

const consumptionListVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const consumptionRowVariants = {
  hidden: { opacity: 0, x: -16, height: 0, marginBottom: 0 },
  visible: {
    opacity: 1,
    x: 0,
    height: "auto",
    marginBottom: 8,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
  exit: {
    opacity: 0,
    x: 16,
    height: 0,
    marginBottom: 0,
    transition: { duration: 0.25, ease: "easeIn" as const },
  },
};

const sidebarCardVariants = {
  hidden: { opacity: 0, x: 32 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: 0.15 + i * 0.1,
      duration: 0.45,
      ease: [0.25, 0.46, 0.45, 0.94] as const,
    },
  }),
};

const totalPulseVariants = {
  initial: { scale: 1 },
  pulse: {
    scale: [1, 1.04, 1] as [number, number, number],
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

const expandedRowVariants = {
  collapsed: { height: 0, opacity: 0 },
  expanded: {
    height: "auto",
    opacity: 1,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
  exit: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.25, ease: "easeIn" as const },
  },
};

// ── Skeletons ───────────────────────────────────────────────
function FormSkeleton() {
  return (
    <Card className="rounded-xl card-elevated">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56 mt-1" />
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
        <Skeleton className="h-9 w-full" />
      </CardContent>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <Card className="rounded-xl card-elevated">
      <CardHeader>
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent className="p-6">
        <Skeleton className="h-48 w-full" />
      </CardContent>
    </Card>
  );
}

// ── Status badge helper ─────────────────────────────────────
function StatusBadge({ estatus }: { estatus: string }) {
  const styles: Record<string, string> = {
    CONCLUIDA:
      "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800",
    ACTIVA:
      "bg-sky-500/15 text-sky-600 border-sky-200 dark:text-sky-400 dark:border-sky-800",
    CANCELADA:
      "bg-red-500/15 text-red-600 border-red-200 dark:text-red-400 dark:border-red-800",
  };
  return (
    <Badge
      className={`${styles[estatus] || "bg-gray-500/15 text-gray-600 border-gray-200"} badge-hover cursor-default`}
    >
      {estatus}
    </Badge>
  );
}

// ── Floating Label Field ────────────────────────────────────
function FloatingField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return <div className="space-y-2 group relative">{children}</div>;
}

// ── Main Component ──────────────────────────────────────────
export default function CapturaView() {
  const [insumos, setInsumos] = useState<InsumoConDisponibilidad[]>([]);
  const [cirugias, setCirugias] = useState<Cirugia[]>([]);
  const [loadingInsumos, setLoadingInsumos] = useState(true);
  const [loadingCirugias, setLoadingCirugias] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("nueva");

  // Form state
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [consumos, setConsumos] = useState<ConsumoRow[]>([]);

  // Expanded rows in history
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Track previous grand total for pulse animation
  const [prevTotal, setPrevTotal] = useState(0);
  const [totalPulseKey, setTotalPulseKey] = useState(0);

  // ── Data fetching ─────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function loadInsumos() {
      try {
        setLoadingInsumos(true);
        const result = await getInsumos();
        if (!cancelled) setInsumos(result);
      } catch {
        toast.error("Error al cargar insumos");
      } finally {
        if (!cancelled) setLoadingInsumos(false);
      }
    }
    loadInsumos();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadCirugias() {
      try {
        setLoadingCirugias(true);
        const result = await getCirugias();
        if (!cancelled) setCirugias(result);
      } catch {
        toast.error("Error al cargar cirugías");
      } finally {
        if (!cancelled) setLoadingCirugias(false);
      }
    }
    loadCirugias();
    return () => { cancelled = true; };
  }, []);

  // ── Form helpers ──────────────────────────────────────
  function updateForm(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function addConsumoRow() {
    setConsumos((prev) => [
      ...prev,
      { tempId: crypto.randomUUID(), insumoId: "", cantidad: 0 },
    ]);
  }

  function removeConsumoRow(tempId: string) {
    setConsumos((prev) => prev.filter((r) => r.tempId !== tempId));
  }

  function updateConsumoRow(tempId: string, field: keyof ConsumoRow, value: string | number) {
    setConsumos((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, [field]: value } : r))
    );
  }

  function getInsumoById(id: string): InsumoConDisponibilidad | undefined {
    return insumos.find((i) => i.id === id);
  }

  function getRowTotal(row: ConsumoRow): number {
    const insumo = getInsumoById(row.insumoId);
    if (!insumo) return 0;
    return row.cantidad * insumo.precioUnitario;
  }

  function isRowOverStock(row: ConsumoRow): boolean {
    const insumo = getInsumoById(row.insumoId);
    if (!insumo) return false;
    return row.cantidad > insumo.disponible;
  }

  const grandTotal = consumos.reduce((sum, row) => sum + getRowTotal(row), 0);

  // Trigger pulse when total changes
  useEffect(() => {
    if (grandTotal !== prevTotal && grandTotal > 0) {
      setTotalPulseKey((k) => k + 1);
    }
    setPrevTotal(grandTotal);
  }, [grandTotal, prevTotal]);

  function hasValidConsumos(): boolean {
    return consumos.some((r) => r.insumoId && r.cantidad > 0);
  }

  function hasOverStockRows(): boolean {
    return consumos.some((r) => r.insumoId && r.cantidad > 0 && isRowOverStock(r));
  }

  // ── Submit handler ────────────────────────────────────
  async function handleSubmit() {
    if (!form.folioQuirofano.trim()) {
      toast.error("El folio de quirófano es requerido");
      return;
    }
    if (!form.fechaEvento) {
      toast.error("La fecha del evento es requerida");
      return;
    }
    if (!form.nombrePaciente.trim()) {
      toast.error("El nombre del paciente es requerido");
      return;
    }
    if (!consumos.length || !hasValidConsumos()) {
      toast.error("Agregue al menos un insumo con cantidad mayor a 0");
      return;
    }
    if (hasOverStockRows()) {
      toast.error("Algunas cantidades exceden el stock disponible. Revise las filas marcadas en rojo.");
      return;
    }

    const payload: NuevaCirugiaForm = {
      folioQuirofano: form.folioQuirofano.trim(),
      fechaEvento: form.fechaEvento,
      registroHospitalarioPaciente: form.registroHospitalarioPaciente.trim(),
      nombrePaciente: form.nombrePaciente.trim(),
      rudMedico: form.rudMedico.trim(),
      nombreMedico: form.nombreMedico.trim(),
      especialidad: form.especialidad.trim(),
      consumos: consumos
        .filter((r) => r.insumoId && r.cantidad > 0)
        .map((r) => ({
          insumoId: r.insumoId,
          cantidadConsumida: r.cantidad,
        })),
    };

    try {
      setSubmitting(true);
      await crearCirugia(payload);
      toast.success("Cirugía registrada exitosamente");
      // Reset form
      setForm({ ...EMPTY_FORM, fechaEvento: getNowLocal() });
      setConsumos([]);
      // Reload cirugias
      const updated = await getCirugias();
      setCirugias(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al registrar cirugía");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Available insumos (filter out already selected) ───
  const selectedInsumoIds = useMemo(
    () => new Set(consumos.map((r) => r.insumoId).filter(Boolean)),
    [consumos]
  );

  // ── Render ────────────────────────────────────────────
  return (
    <Tabs
      defaultValue="nueva"
      className="w-full"
      onValueChange={(val) => setActiveTab(val)}
    >
      <TabsList className="mb-4">
        <TabsTrigger value="nueva" className="gap-2">
          <Scissors className="h-4 w-4" />
          Nueva Cirugía
        </TabsTrigger>
        <TabsTrigger value="historial">Historial de Cirugías</TabsTrigger>
      </TabsList>

      {/* ═══════════════════════════════════════════════════ */}
      {/* TAB: Nueva Cirugía                                */}
      {/* ═══════════════════════════════════════════════════ */}
      <TabsContent value="nueva" className="space-y-4" forceMount style={{ display: activeTab === "nueva" ? "block" : "none" }}>
        <motion.div
          key="tab-nueva"
          variants={tabContentVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Form fields */}
            <div className="lg:col-span-2">
              <Card className="rounded-xl card-elevated">
                <CardHeader className="p-6 pb-0">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scissors className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    Registrar Nueva Cirugía
                  </CardTitle>
                  <CardDescription>
                    Capture los datos del evento quirúrgico y los insumos consumidos
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  {loadingInsumos ? (
                    <FormSkeleton />
                  ) : (
                    <div className="space-y-4">
                      {/* Row 1 */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <FloatingField id="folio" label="Folio Quirofano">
                          <Label htmlFor="folio" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Folio Quirofano
                          </Label>
                          <Input
                            id="folio"
                            placeholder="Ej: QF-001"
                            value={form.folioQuirofano}
                            onChange={(e) => updateForm("folioQuirofano", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                        <FloatingField id="fecha" label="Fecha del Evento">
                          <Label htmlFor="fecha" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Fecha del Evento
                          </Label>
                          <Input
                            id="fecha"
                            type="datetime-local"
                            value={form.fechaEvento}
                            onChange={(e) => updateForm("fechaEvento", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                      </div>

                      {/* Row 2 */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <FloatingField id="registro" label="Registro Hospitalario">
                          <Label htmlFor="registro" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Registro Hospitalario
                          </Label>
                          <Input
                            id="registro"
                            placeholder="Número de registro"
                            value={form.registroHospitalarioPaciente}
                            onChange={(e) =>
                              updateForm("registroHospitalarioPaciente", e.target.value)
                            }
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                        <FloatingField id="paciente" label="Nombre del Paciente">
                          <Label htmlFor="paciente" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Nombre del Paciente
                          </Label>
                          <Input
                            id="paciente"
                            placeholder="Nombre completo"
                            value={form.nombrePaciente}
                            onChange={(e) => updateForm("nombrePaciente", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                      </div>

                      {/* Row 3 */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <FloatingField id="rud" label="RUD Médico">
                          <Label htmlFor="rud" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            RUD Médico
                          </Label>
                          <Input
                            id="rud"
                            placeholder="RUD"
                            value={form.rudMedico}
                            onChange={(e) => updateForm("rudMedico", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                        <FloatingField id="medico" label="Nombre del Médico">
                          <Label htmlFor="medico" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Nombre del Médico
                          </Label>
                          <Input
                            id="medico"
                            placeholder="Nombre completo"
                            value={form.nombreMedico}
                            onChange={(e) => updateForm("nombreMedico", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                        <FloatingField id="especialidad" label="Especialidad">
                          <Label htmlFor="especialidad" className="text-xs font-medium text-muted-foreground group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors">
                            Especialidad
                          </Label>
                          <Input
                            id="especialidad"
                            placeholder="Especialidad"
                            value={form.especialidad}
                            onChange={(e) => updateForm("especialidad", e.target.value)}
                            className="rounded-lg transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                          />
                        </FloatingField>
                      </div>

                      {/* ── Consumption Rows ────────────────────── */}
                      <div className="pt-2 space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-semibold">Insumos Consumidos</Label>
                          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={addConsumoRow}
                              className="gap-1.5 border-dashed border-2 border-teal-300 text-teal-700 hover:border-solid hover:border-teal-500 hover:bg-teal-50 dark:border-teal-700 dark:text-teal-400 dark:hover:border-teal-500 dark:hover:bg-teal-950/30 rounded-lg transition-all duration-200"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Agregar Insumo
                            </Button>
                          </motion.div>
                        </div>

                        {consumos.length === 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            className="rounded-xl border-2 border-dashed p-8 text-center text-sm text-muted-foreground"
                          >
                            <Plus className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                            No hay insumos agregados. Haga clic en &quot;Agregar Insumo&quot; para comenzar.
                          </motion.div>
                        )}

                        <motion.div
                          className="space-y-0 max-h-72 overflow-y-auto pr-1"
                          variants={consumptionListVariants}
                          initial="hidden"
                          animate="visible"
                        >
                          <AnimatePresence mode="popLayout">
                            {consumos.map((row) => {
                              const insumo = getInsumoById(row.insumoId);
                              const overStock = isRowOverStock(row);
                              const rowTotal = getRowTotal(row);

                              return (
                                <motion.div
                                  key={row.tempId}
                                  layout
                                  variants={consumptionRowVariants}
                                  initial="hidden"
                                  animate="visible"
                                  exit="exit"
                                  className={`
                                    rounded-xl border p-3 transition-colors duration-300
                                    ${!row.insumoId
                                      ? "border-input"
                                      : overStock
                                        ? "border-red-300 dark:border-red-700 bg-red-50/50 dark:bg-red-950/20 border-l-4 border-l-red-400"
                                        : "border-emerald-300 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/10 border-l-4 border-l-emerald-400"
                                    }
                                  `}
                                >
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                                    {/* Insumo selector */}
                                    <div className="sm:col-span-6 space-y-1">
                                      <Label className="text-xs text-muted-foreground">Insumo</Label>
                                      <Select
                                        value={row.insumoId}
                                        onValueChange={(val) =>
                                          updateConsumoRow(row.tempId, "insumoId", val)
                                        }
                                      >
                                        <SelectTrigger className="w-full h-9 text-xs rounded-lg transition-all duration-200 focus:ring-2 focus:ring-teal-500/30">
                                          <SelectValue placeholder="Seleccionar insumo..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {insumos.map((ins) => (
                                            <SelectItem
                                              key={ins.id}
                                              value={ins.id}
                                              disabled={
                                                selectedInsumoIds.has(ins.id) &&
                                                ins.id !== row.insumoId
                                              }
                                            >
                                              <div className="flex flex-col">
                                                <span className="font-medium">{ins.codigoIdentificador}</span>
                                                <span className="text-muted-foreground text-xs truncate max-w-[280px]">
                                                  {ins.descripcion}
                                                </span>
                                              </div>
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>

                                    {/* Cantidad */}
                                    <div className="sm:col-span-3 space-y-1">
                                      <Label className="text-xs text-muted-foreground">Cantidad</Label>
                                      <Input
                                        type="number"
                                        min={0}
                                        step={1}
                                        className={`h-9 text-xs rounded-lg transition-all duration-200 ${
                                          overStock
                                            ? "border-red-400 focus-visible:ring-red-400/30 bg-red-50/50 dark:bg-red-950/20"
                                            : "focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:border-teal-500"
                                        }`}
                                        placeholder="0"
                                        value={row.cantidad || ""}
                                        onChange={(e) =>
                                          updateConsumoRow(
                                            row.tempId,
                                            "cantidad",
                                            parseInt(e.target.value) || 0
                                          )
                                        }
                                      />
                                    </div>

                                    {/* Price info & remove */}
                                    <div className="sm:col-span-3 flex items-center justify-between gap-2">
                                      <div className="text-xs space-y-0.5 min-w-0">
                                        {insumo && (
                                          <>
                                            <p className="text-muted-foreground truncate">
                                              P.U.: {formatCurrency(insumo.precioUnitario)}
                                            </p>
                                            {row.cantidad > 0 && (
                                              <p className="font-semibold text-foreground truncate">
                                                Sub: {formatCurrency(rowTotal)}
                                              </p>
                                            )}
                                            <p className="text-muted-foreground">
                                              Disp: {insumo.disponible}
                                            </p>
                                            {overStock && (
                                              <motion.p
                                                initial={{ opacity: 0, x: -4 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                className="text-red-500 font-medium flex items-center gap-1"
                                              >
                                                <AlertCircle className="h-3 w-3" />
                                                Excede disponible
                                              </motion.p>
                                            )}
                                          </>
                                        )}
                                      </div>
                                      <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0 rounded-lg transition-all duration-200"
                                          onClick={() => removeConsumoRow(row.tempId)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </motion.div>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </motion.div>

                        {/* Running total with pulse effect */}
                        <AnimatePresence>
                          {consumos.length > 0 && hasValidConsumos() && (
                            <motion.div
                              key={`total-${totalPulseKey}`}
                              variants={totalPulseVariants}
                              initial="initial"
                              animate="pulse"
                              className="rounded-xl px-5 py-4 flex items-center justify-between border border-emerald-200/60 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-emerald-950/30"
                            >
                              <span className="text-sm font-medium text-muted-foreground">
                                Total Estimado
                              </span>
                              <span className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {formatCurrency(grandTotal)}
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Submit with gradient-border */}
                        <div className="gradient-border rounded-xl">
                          <motion.div
                            whileHover={{ scale: 1.005 }}
                            whileTap={{ scale: 0.985, opacity: 0.9 }}
                            transition={{ type: "spring", stiffness: 400, damping: 20 }}
                            className="rounded-xl"
                          >
                            <Button
                              type="button"
                              className="w-full h-11 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold shadow-lg shadow-teal-600/20 dark:shadow-teal-600/10 transition-all duration-200"
                              disabled={submitting}
                              onClick={handleSubmit}
                            >
                              {submitting ? (
                                <span className="flex items-center gap-2">
                                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                  Registrando...
                                </span>
                              ) : (
                                <span className="flex items-center gap-2">
                                  <CheckCircle className="h-4 w-4" />
                                  Registrar Cirugía
                                </span>
                              )}
                            </Button>
                          </motion.div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick reference sidebar - slides in from right */}
            <div className="lg:sticky lg:top-4 lg:self-start space-y-4">
              <motion.div
                custom={0}
                variants={sidebarCardVariants}
                initial="hidden"
                animate="visible"
              >
                <Card className="rounded-xl card-elevated">
                  <CardHeader className="p-5 pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
                      Resumen del Formulario
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Folio:</span>
                      <span className="font-medium font-mono">{form.folioQuirofano || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Paciente:</span>
                      <span className="font-medium truncate ml-2 max-w-[140px]">{form.nombrePaciente || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Médico:</span>
                      <span className="font-medium truncate ml-2 max-w-[140px]">{form.nombreMedico || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Especialidad:</span>
                      <span className="font-medium">{form.especialidad || "—"}</span>
                    </div>
                    <div className="border-t pt-3 mt-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Insumos:</span>
                        <span className="font-semibold text-teal-600 dark:text-teal-400">
                          {consumos.filter((r) => r.insumoId).length}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total:</span>
                      <motion.span
                        key={`sidebar-total-${totalPulseKey}`}
                        className="font-bold text-lg text-emerald-700 dark:text-emerald-400 tabular-nums"
                        variants={totalPulseVariants}
                        initial="initial"
                        animate="pulse"
                      >
                        {formatCurrency(grandTotal)}
                      </motion.span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                custom={1}
                variants={sidebarCardVariants}
                initial="hidden"
                animate="visible"
              >
                <Card className="rounded-xl card-elevated">
                  <CardHeader className="p-5 pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      Inventario Disponible
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {insumos.filter((i) => i.disponible > 0).length} insumos con stock
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                      {insumos
                        .filter((i) => i.disponible > 0)
                        .slice(0, 15)
                        .map((ins) => (
                          <motion.div
                            key={ins.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex items-center justify-between text-xs p-2 rounded-lg border hover:bg-muted/50 transition-colors duration-150"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-medium">{ins.codigoIdentificador}</span>
                              <span className="text-muted-foreground ml-1.5 truncate">
                                {ins.descripcion}
                              </span>
                            </div>
                            <span className={`font-semibold shrink-0 ml-2 ${
                              ins.semaforo === "rojo"
                                ? "text-red-500"
                                : ins.semaforo === "amarillo"
                                  ? "text-amber-500"
                                  : "text-emerald-600 dark:text-emerald-400"
                            }`}>
                              {ins.disponible}
                            </span>
                          </motion.div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </TabsContent>

      {/* ═══════════════════════════════════════════════════ */}
      {/* TAB: Historial de Cirugías                        */}
      {/* ═══════════════════════════════════════════════════ */}
      <TabsContent value="historial" forceMount style={{ display: activeTab === "historial" ? "block" : "none" }}>
        <motion.div
          key="tab-historial"
          variants={tabContentVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <Card className="rounded-xl card-elevated">
            <CardHeader className="p-6 pb-0">
              <CardTitle className="text-base flex items-center gap-2">
                <Scissors className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                Historial de Cirugías
              </CardTitle>
              <CardDescription>
                {cirugias.length} cirugías registradas en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {loadingCirugias ? (
                <TableSkeleton />
              ) : cirugias.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <Scissors className="h-10 w-10 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">
                    No hay cirugías registradas aún
                  </p>
                </motion.div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Folio</TableHead>
                        <TableHead className="text-xs">Fecha</TableHead>
                        <TableHead className="text-xs">Paciente</TableHead>
                        <TableHead className="text-xs hidden md:table-cell">Médico</TableHead>
                        <TableHead className="text-xs hidden lg:table-cell">Especialidad</TableHead>
                        <TableHead className="text-xs text-center">Insumos</TableHead>
                        <TableHead className="text-xs text-right">Monto</TableHead>
                        <TableHead className="text-xs">Estatus</TableHead>
                        <TableHead className="w-8" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cirugias.map((cir, index) => {
                        const isExpanded = expandedId === cir.id;
                        return (
                          <Fragment key={cir.id}>
                            <motion.tr
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.03, duration: 0.3 }}
                              className="cursor-pointer hover:bg-muted/50 transition-colors duration-150 border-b"
                              onClick={() => setExpandedId(isExpanded ? null : cir.id)}
                            >
                              <TableCell className="font-mono text-xs font-medium">
                                {cir.folioQuirofano}
                              </TableCell>
                              <TableCell className="text-xs whitespace-nowrap">
                                {formatDate(cir.fechaEvento)}
                              </TableCell>
                              <TableCell className="text-xs max-w-[120px] truncate">
                                {cir.nombrePaciente}
                              </TableCell>
                              <TableCell className="text-xs hidden md:table-cell">
                                {cir.nombreMedico}
                              </TableCell>
                              <TableCell className="text-xs hidden lg:table-cell">
                                {cir.especialidad}
                              </TableCell>
                              <TableCell className="text-xs text-center">
                                {cir.totalTransacciones}
                              </TableCell>
                              <TableCell className="text-xs text-right font-medium">
                                {formatCurrency(cir.montoTotal)}
                              </TableCell>
                              <TableCell>
                                <StatusBadge estatus={cir.estatus} />
                              </TableCell>
                              <TableCell>
                                <motion.div
                                  animate={{ rotate: isExpanded ? 180 : 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="text-muted-foreground"
                                >
                                  <ChevronsUpDown className="h-4 w-4" />
                                </motion.div>
                              </TableCell>
                            </motion.tr>
                            {/* Expanded detail row with height animation */}
                            <AnimatePresence>
                              {isExpanded && cir.transacciones && cir.transacciones.length > 0 && (
                                <motion.tr
                                  key={`${cir.id}-detail`}
                                  variants={expandedRowVariants}
                                  initial="collapsed"
                                  animate="expanded"
                                  exit="exit"
                                  className="border-b-0"
                                >
                                  <td colSpan={9} className="p-0">
                                    <div className="overflow-hidden">
                                      <div className="bg-muted/30 border-l-4 border-l-teal-400 px-4 py-4 ml-0">
                                        <p className="text-xs font-semibold text-muted-foreground mb-3">
                                          Transacciones ({cir.transacciones.length})
                                        </p>
                                        <Table>
                                          <TableHeader>
                                            <TableRow>
                                              <TableHead className="text-xs">Código</TableHead>
                                              <TableHead className="text-xs">Descripción</TableHead>
                                              <TableHead className="text-xs text-center">Cantidad</TableHead>
                                              <TableHead className="text-xs text-right">Monto</TableHead>
                                              <TableHead className="text-xs">Conciliación</TableHead>
                                            </TableRow>
                                          </TableHeader>
                                          <TableBody>
                                            {cir.transacciones.map((tx) => (
                                              <TableRow key={tx.id}>
                                                <TableCell className="text-xs font-mono">
                                                  {tx.insumo?.codigoIdentificador || "—"}
                                                </TableCell>
                                                <TableCell className="text-xs max-w-[200px] truncate">
                                                  {tx.insumo?.descripcion || "—"}
                                                </TableCell>
                                                <TableCell className="text-xs text-center">
                                                  {tx.cantidadConsumida} {tx.insumo?.unidadMedida || ""}
                                                </TableCell>
                                                <TableCell className="text-xs text-right font-medium">
                                                  {tx.monto
                                                    ? formatCurrency(tx.monto)
                                                    : formatCurrency(
                                                        tx.cantidadConsumida *
                                                          (tx.insumo?.precioUnitario || 0)
                                                      )}
                                                </TableCell>
                                                <TableCell>
                                                  <Badge
                                                    className={`badge-hover cursor-default ${
                                                      tx.estatusConciliacion === "CONCILIADO"
                                                        ? "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800"
                                                        : "bg-amber-500/15 text-amber-600 border-amber-200 dark:text-amber-400 dark:border-amber-800"
                                                    }`}
                                                  >
                                                    {tx.estatusConciliacion}
                                                  </Badge>
                                                </TableCell>
                                              </TableRow>
                                            ))}
                                          </TableBody>
                                        </Table>
                                      </div>
                                    </div>
                                  </td>
                                </motion.tr>
                              )}
                            </AnimatePresence>
                          </Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </TabsContent>
    </Tabs>
  );
}
