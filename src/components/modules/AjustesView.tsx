"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  getInsumos,
  getMovimientos,
  crearAmpliacion,
  crearReasignacion,
} from "@/lib/api";
import type {
  InsumoConDisponibilidad,
  MovimientoAdministrativo,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Separator } from "@/components/ui/separator";
import {
  ArrowRight,
  AlertTriangle,
  Scale,
  ShieldCheck,
  Info,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence, type Variants } from "framer-motion";

// ---- Animation Helpers ----
const EASE_OUT: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];

// ---- Animation Variants ----
const tabContentVariants: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.4, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(4px)",
    transition: { duration: 0.25, ease: "easeIn" },
  },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE_OUT },
  },
};

const infoPanelVariants: Variants = {
  hidden: { opacity: 0, height: 0, marginTop: 0 },
  visible: {
    opacity: 1,
    height: "auto",
    marginTop: 0,
    transition: {
      height: { duration: 0.4, ease: EASE_OUT },
      opacity: { duration: 0.3, delay: 0.1 },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.25 },
  },
};

const shakeVariants: Variants = {
  hidden: { opacity: 0, x: 0 },
  visible: {
    opacity: 1,
    x: [0, -6, 6, -4, 4, -2, 2, 0],
    transition: { duration: 0.4, ease: "easeOut" },
  },
  exit: { opacity: 0, x: 0, transition: { duration: 0.15 } },
};

const tableRowVariants: Variants = {
  hidden: { opacity: 0, x: -8 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const skeletonPulse: Variants = {
  animate: {
    opacity: [0.4, 0.7, 0.4],
    transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
  },
};

// ---- Ampliación Tab ----
function AmpliacionTab({
  insumos,
  movimientos,
  onCreated,
}: {
  insumos: InsumoConDisponibilidad[];
  movimientos: MovimientoAdministrativo[];
  onCreated: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [monto, setMonto] = useState<string>("");
  const [justificacion, setJustificacion] = useState("");
  const [autorizadorId, setAutorizadorId] = useState("");
  const [autorizadorNombre, setAutorizadorNombre] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selected = useMemo(
    () => insumos.find((i) => i.id === selectedId) ?? null,
    [insumos, selectedId]
  );

  const existingAmpliaciones = useMemo(
    () =>
      movimientos
        .filter(
          (m) =>
            m.tipoMovimiento === "AMPLIACION_ART80" &&
            m.insumoAfectadoId === selectedId
        )
        .reduce((sum, m) => sum + m.montoVolumenModificado, 0),
    [movimientos, selectedId]
  );

  const max20Percent = selected
    ? Math.round(selected.volumenMaximo * 0.2)
    : 0;
  const remaining = Math.max(0, max20Percent - existingAmpliaciones);

  const montoNum = parseFloat(monto) || 0;
  const exceedsLimit = montoNum > remaining && remaining > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || montoNum <= 0 || !justificacion || !autorizadorId || !autorizadorNombre) {
      toast.error("Complete todos los campos requeridos.");
      return;
    }
    if (exceedsLimit) {
      toast.error(
        `El monto excede la capacidad ampliable restante (${remaining} unidades).`
      );
      return;
    }
    setSubmitting(true);
    try {
      await crearAmpliacion({
        insumoId: selectedId,
        montoVolumenModificado: montoNum,
        justificacion,
        autorizadorId,
        autorizadorNombre,
      });
      toast.success("Ampliación registrada correctamente.");
      setSelectedId("");
      setMonto("");
      setJustificacion("");
      setAutorizadorId("");
      setAutorizadorNombre("");
      onCreated();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Error al registrar ampliación."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-0"
    >
      <Card className="rounded-xl shadow-lg border-0 bg-card/80 backdrop-blur-sm">
        <CardHeader className="p-6 pb-0">
          <motion.div variants={staggerItem} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 shadow-sm">
              <Scale className="h-4 w-4 text-white" />
            </div>
            <CardTitle className="text-lg">Ampliación Art. 80</CardTitle>
          </motion.div>
          <motion.p variants={staggerItem} className="text-sm text-muted-foreground mt-1">
            Incrementa el volumen máximo de un insumo hasta un 20% del volumen
            original, conforme al Artículo 80.
          </motion.p>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Insumo selector */}
            <motion.div variants={staggerItem} className="space-y-2">
              <Label htmlFor="ampli-insumo" className="text-sm font-medium">
                Insumo
              </Label>
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger id="ampli-insumo" className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-teal-500/20">
                  <SelectValue placeholder="Selecciona un insumo" />
                </SelectTrigger>
                <SelectContent>
                  {insumos.map((ins) => (
                    <SelectItem key={ins.id} value={ins.id}>
                      {ins.codigoIdentificador} — {ins.descripcion}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </motion.div>

            {/* Info panel - glass effect with teal tint */}
            <AnimatePresence mode="wait">
              {selected && (
                <motion.div
                  key="amp-info-panel"
                  variants={infoPanelVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-teal-200/60 dark:border-teal-700/40 p-4 space-y-3 bg-gradient-to-br from-teal-50/70 via-teal-100/30 to-emerald-50/40 dark:from-teal-950/30 dark:via-teal-900/20 dark:to-emerald-950/20 backdrop-blur-md shadow-sm shadow-teal-500/5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <div className="rounded-lg bg-white/60 dark:bg-white/5 p-2.5 border border-teal-100/50 dark:border-teal-800/30">
                        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                          Volumen máximo
                        </span>
                        <p className="font-semibold text-foreground mt-0.5">
                          {selected.volumenMaximo} {selected.unidadMedida}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/60 dark:bg-white/5 p-2.5 border border-teal-100/50 dark:border-teal-800/30">
                        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                          Ampliaciones aplicadas
                        </span>
                        <p className="font-semibold text-foreground mt-0.5">
                          {existingAmpliaciones} {selected.unidadMedida}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/60 dark:bg-white/5 p-2.5 border border-teal-100/50 dark:border-teal-800/30">
                        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                          Capacidad restante
                        </span>
                        <p
                          className={`font-semibold mt-0.5 ${
                            remaining <= 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {remaining} {selected.unidadMedida}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-muted-foreground bg-white/40 dark:bg-white/5 rounded-lg px-3 py-2 border border-teal-100/30 dark:border-teal-800/20">
                      <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-teal-600 dark:text-teal-400" />
                      <span>
                        Máximo ampliable: {max20Percent} unidades (20% de volumen
                        original: {selected.volumenMaximo})
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Monto */}
            <motion.div variants={staggerItem} className="space-y-2">
              <Label htmlFor="ampli-monto" className="text-sm font-medium">
                Monto / Volumen a ampliar ({selected?.unidadMedida ?? "uds."})
              </Label>
              <Input
                id="ampli-monto"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-teal-500/20"
              />
              <AnimatePresence mode="wait">
                {exceedsLimit && (
                  <motion.p
                    key="amp-error"
                    variants={shakeVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    Excede la capacidad restante de {remaining} unidades.
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            <motion.div variants={staggerItem}>
              <Separator />
            </motion.div>

            {/* Justificación */}
            <motion.div variants={staggerItem} className="space-y-2">
              <Label htmlFor="ampli-just" className="text-sm font-medium">
                Justificación
              </Label>
              <Textarea
                id="ampli-just"
                rows={3}
                placeholder="Motivo de la ampliación..."
                value={justificacion}
                onChange={(e) => setJustificacion(e.target.value)}
                className="rounded-lg transition-colors focus:ring-2 focus:ring-teal-500/20 resize-none"
              />
            </motion.div>

            {/* Autorizador */}
            <motion.div
              variants={staggerItem}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="ampli-aut-id" className="text-sm font-medium">
                  ID Autorizador
                </Label>
                <Input
                  id="ampli-aut-id"
                  placeholder="AUT-001"
                  value={autorizadorId}
                  onChange={(e) => setAutorizadorId(e.target.value)}
                  className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ampli-aut-nombre" className="text-sm font-medium">
                  Nombre Autorizador
                </Label>
                <Input
                  id="ampli-aut-nombre"
                  placeholder="Dr. Juan Pérez"
                  value={autorizadorNombre}
                  onChange={(e) => setAutorizadorNombre(e.target.value)}
                  className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </motion.div>

            <motion.div variants={staggerItem}>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <Button
                  type="submit"
                  disabled={submitting || !selectedId || !montoNum}
                  className="w-full sm:w-auto bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 hover:shadow-lg hover:shadow-teal-600/30 transition-shadow rounded-lg h-10"
                >
                  {submitting ? "Registrando…" : "Registrar Ampliación"}
                </Button>
              </motion.div>
            </motion.div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Reasignación Tab ----
function ReasignacionTab({
  insumos,
  onCreated,
}: {
  insumos: InsumoConDisponibilidad[];
  onCreated: () => void;
}) {
  const [origenId, setOrigenId] = useState<string>("");
  const [destinoId, setDestinoId] = useState<string>("");
  const [monto, setMonto] = useState<string>("");
  const [justificacion, setJustificacion] = useState("");
  const [autorizadorId, setAutorizadorId] = useState("");
  const [autorizadorNombre, setAutorizadorNombre] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const origen = useMemo(
    () => insumos.find((i) => i.id === origenId) ?? null,
    [insumos, origenId]
  );

  const montoNum = parseFloat(monto) || 0;
  const availableBalance = origen?.disponible ?? 0;
  const exceedsBalance = montoNum > availableBalance;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !origenId ||
      !destinoId ||
      origenId === destinoId ||
      montoNum <= 0 ||
      !justificacion ||
      !autorizadorId ||
      !autorizadorNombre
    ) {
      toast.error("Complete todos los campos requeridos.");
      return;
    }
    if (exceedsBalance) {
      toast.error(
        `El monto excede el saldo disponible (${availableBalance} unidades).`
      );
      return;
    }
    setSubmitting(true);
    try {
      await crearReasignacion({
        insumoOrigenId: origenId,
        insumoDestinoId: destinoId,
        montoVolumenModificado: montoNum,
        justificacion,
        autorizadorId,
        autorizadorNombre,
      });
      toast.success("Reasignación registrada correctamente.");
      setOrigenId("");
      setDestinoId("");
      setMonto("");
      setJustificacion("");
      setAutorizadorId("");
      setAutorizadorNombre("");
      onCreated();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Error al registrar reasignación."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-0"
    >
      <Card className="rounded-xl shadow-lg border-0 bg-card/80 backdrop-blur-sm">
        <CardHeader className="p-6 pb-0">
          <motion.div variants={staggerItem} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 shadow-sm">
              <ArrowRight className="h-4 w-4 text-white" />
            </div>
            <CardTitle className="text-lg">Reasignación (Vasos Comunicantes)</CardTitle>
          </motion.div>
          <motion.p variants={staggerItem} className="text-sm text-muted-foreground mt-1">
            Transfiere volumen de un insumo con disponibilidad a otro que lo necesite.
          </motion.p>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Origin / Destination selectors */}
            <motion.div
              variants={staggerItem}
              className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-4"
            >
              <div className="space-y-2">
                <Label className="text-sm font-medium">Insumo Origen</Label>
                <Select value={origenId} onValueChange={setOrigenId}>
                  <SelectTrigger className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20">
                    <SelectValue placeholder="Insumo con disponibilidad" />
                  </SelectTrigger>
                  <SelectContent>
                    {insumos
                      .filter((i) => i.disponible > 0 && i.id !== destinoId)
                      .map((ins) => (
                        <SelectItem key={ins.id} value={ins.id}>
                          {ins.codigoIdentificador} — {ins.descripcion}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Animated arrow */}
              <motion.div
                whileHover={{ scale: 1.15, rotate: [0, 5, -5, 0] }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="hidden md:flex items-center justify-center mb-2"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200/60 dark:border-amber-700/40 shadow-sm">
                  <ArrowRight className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.15 }}
                transition={{ duration: 0.3 }}
                className="md:hidden flex justify-center py-2"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200/60 dark:border-amber-700/40">
                  <ArrowRight className="h-4 w-4 text-amber-600 dark:text-amber-400 rotate-90" />
                </div>
              </motion.div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Insumo Destino</Label>
                <Select value={destinoId} onValueChange={setDestinoId}>
                  <SelectTrigger className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20">
                    <SelectValue placeholder="Insumo destino" />
                  </SelectTrigger>
                  <SelectContent>
                    {insumos
                      .filter((i) => i.id !== origenId)
                      .map((ins) => (
                        <SelectItem key={ins.id} value={ins.id}>
                          {ins.codigoIdentificador} — {ins.descripcion}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </motion.div>

            {/* Origin info */}
            <AnimatePresence mode="wait">
              {origen && (
                <motion.div
                  key="rea-info-panel"
                  variants={infoPanelVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-teal-200/60 dark:border-teal-700/40 p-4 bg-gradient-to-br from-teal-50/70 via-teal-100/30 to-emerald-50/40 dark:from-teal-950/30 dark:via-teal-900/20 dark:to-emerald-950/20 backdrop-blur-md shadow-sm shadow-teal-500/5">
                    <div className="flex items-center gap-2 text-sm">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 dark:bg-teal-900/50">
                        <Info className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      </div>
                      <span>
                        Saldo disponible de{" "}
                        <span className="font-semibold">{origen.descripcion}</span>
                        :{" "}
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {origen.disponible} {origen.unidadMedida}
                        </span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Monto */}
            <motion.div variants={staggerItem} className="space-y-2">
              <Label htmlFor="rea-monto" className="text-sm font-medium">
                Monto / Volumen a reasignar ({origen?.unidadMedida ?? "uds."})
              </Label>
              <Input
                id="rea-monto"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20"
              />
              <AnimatePresence mode="wait">
                {exceedsBalance && (
                  <motion.p
                    key="rea-error"
                    variants={shakeVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    Excede el saldo disponible ({availableBalance} unidades).
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            <motion.div variants={staggerItem}>
              <Separator />
            </motion.div>

            {/* Justificación */}
            <motion.div variants={staggerItem} className="space-y-2">
              <Label htmlFor="rea-just" className="text-sm font-medium">
                Justificación
              </Label>
              <Textarea
                id="rea-just"
                rows={3}
                placeholder="Motivo de la reasignación..."
                value={justificacion}
                onChange={(e) => setJustificacion(e.target.value)}
                className="rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20 resize-none"
              />
            </motion.div>

            {/* Autorizador */}
            <motion.div
              variants={staggerItem}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="rea-aut-id" className="text-sm font-medium">
                  ID Autorizador
                </Label>
                <Input
                  id="rea-aut-id"
                  placeholder="AUT-001"
                  value={autorizadorId}
                  onChange={(e) => setAutorizadorId(e.target.value)}
                  className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rea-aut-nombre" className="text-sm font-medium">
                  Nombre Autorizador
                </Label>
                <Input
                  id="rea-aut-nombre"
                  placeholder="Dr. Juan Pérez"
                  value={autorizadorNombre}
                  onChange={(e) => setAutorizadorNombre(e.target.value)}
                  className="h-10 rounded-lg transition-colors focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </motion.div>

            <motion.div variants={staggerItem}>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <Button
                  type="submit"
                  disabled={
                    submitting ||
                    !origenId ||
                    !destinoId ||
                    origenId === destinoId ||
                    !montoNum
                  }
                  className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 transition-shadow rounded-lg h-10"
                >
                  {submitting ? "Registrando…" : "Registrar Reasignación"}
                </Button>
              </motion.div>
            </motion.div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Historial Table ----
function HistorialTable({
  movimientos,
  loading,
}: {
  movimientos: MovimientoAdministrativo[];
  loading: boolean;
}) {
  const sorted = useMemo(
    () =>
      [...movimientos].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [movimientos]
  );

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <motion.div
            key={idx}
            variants={skeletonPulse}
            animate="animate"
          >
            <Skeleton key={idx} className="h-12 w-full rounded-lg" />
          </motion.div>
        ))}
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center py-12"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
            <ShieldCheck className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">
            No hay movimientos registrados.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="rounded-xl border overflow-auto max-h-96 shadow-sm"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Fecha
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tipo
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Insumo Origen
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Insumo Destino
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground text-right">
              Monto
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Autorizador
            </TableHead>
            <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Justificación
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((m, idx) => (
            <motion.tr
              key={m.id}
              variants={tableRowVariants}
              className="group transition-colors duration-200 hover:bg-muted/30 data-[state=selected]:bg-muted even:bg-muted/10 even:hover:bg-muted/30"
            >
              <TableCell className="whitespace-nowrap text-sm py-3">
                {formatDate(m.createdAt)}
              </TableCell>
              <TableCell className="py-3">
                {m.tipoMovimiento === "AMPLIACION_ART80" ? (
                  <motion.div
                    whileHover={{ scale: 1.05, y: -1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="inline-block"
                  >
                    <Badge className="bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/40 border-teal-200/60 dark:border-teal-700/40 font-medium shadow-sm">
                      Ampliación Art. 80
                    </Badge>
                  </motion.div>
                ) : (
                  <motion.div
                    whileHover={{ scale: 1.05, y: -1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="inline-block"
                  >
                    <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 border-amber-200/60 dark:border-amber-700/40 font-medium shadow-sm">
                      Reasignación
                    </Badge>
                  </motion.div>
                )}
              </TableCell>
              <TableCell className="text-sm py-3">
                {m.insumoAfectado?.codigoIdentificador} —{" "}
                {m.insumoAfectado?.descripcion}
              </TableCell>
              <TableCell className="text-sm py-3">
                {m.insumoDestino
                  ? `${m.insumoDestino.codigoIdentificador} — ${m.insumoDestino.descripcion}`
                  : "N/A"}
              </TableCell>
              <TableCell className="text-right text-sm font-semibold py-3">
                {m.montoVolumenModificado}
              </TableCell>
              <TableCell className="text-sm py-3">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  {m.autorizadorNombre}
                </div>
              </TableCell>
              <TableCell
                className="text-sm text-muted-foreground max-w-[200px] truncate py-3"
                title={m.justificacion}
              >
                {m.justificacion}
              </TableCell>
            </motion.tr>
          ))}
        </TableBody>
      </Table>
    </motion.div>
  );
}

// ---- Skeleton Loader ----
function TabSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="rounded-xl shadow-lg border-0 bg-card/80 backdrop-blur-sm">
        <CardHeader className="p-6 pb-0 space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-5 w-48 rounded-md" />
          </div>
          <Skeleton className="h-4 w-72 rounded-md" />
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="h-px w-full bg-border" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28 rounded-md" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-10 w-48 rounded-lg" />
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Main Component ----
export default function AjustesView() {
  const [insumos, setInsumos] = useState<InsumoConDisponibilidad[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoAdministrativo[]>(
    []
  );
  const [loadingInsumos, setLoadingInsumos] = useState(true);
  const [loadingMovs, setLoadingMovs] = useState(true);

  const loadInsumos = useCallback(async () => {
    try {
      const data = await getInsumos();
      setInsumos(data);
    } catch {
      toast.error("Error al cargar insumos.");
    } finally {
      setLoadingInsumos(false);
    }
  }, []);

  const loadMovimientos = useCallback(async () => {
    try {
      const data = await getMovimientos();
      setMovimientos(data);
    } catch {
      toast.error("Error al cargar movimientos.");
    } finally {
      setLoadingMovs(false);
    }
  }, []);

  function handleCreated() {
    loadInsumos();
    loadMovimientos();
  }

  useEffect(() => {
    loadInsumos();
    loadMovimientos();
  }, [loadInsumos, loadMovimientos]);

  return (
    <div className="space-y-8">
      {/* Header with gradient accent */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-emerald-500 to-amber-500 shadow-lg shadow-emerald-500/15">
            <Settings2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text">
              Ajustes Presupuestales
            </h2>
            <p className="text-muted-foreground text-sm mt-0.5">
              Gestiona ampliaciones al amparo del Artículo 80 y reasignaciones
              entre partidas.
            </p>
          </div>
        </div>
        {/* Decorative gradient line */}
        <div className="mt-4 h-[2px] rounded-full bg-gradient-to-r from-teal-500/60 via-emerald-500/40 to-amber-500/60" />
      </motion.div>

      {/* Tabs */}
      <Tabs defaultValue="ampliacion" className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <TabsList className="grid w-full grid-cols-2 p-1 rounded-xl bg-muted/60 backdrop-blur-sm h-11">
            <TabsTrigger
              value="ampliacion"
              className="gap-2 rounded-lg text-sm font-medium transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-teal-600/25 data-[state=active]:border-0 h-9"
            >
              <Scale className="h-4 w-4" />
              <span className="hidden sm:inline">Ampliación Art. 80</span>
              <span className="sm:hidden">Ampliación</span>
            </TabsTrigger>
            <TabsTrigger
              value="reasignacion"
              className="gap-2 rounded-lg text-sm font-medium transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500 data-[state=active]:to-orange-500 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-amber-500/25 data-[state=active]:border-0 h-9"
            >
              <ArrowRight className="h-4 w-4" />
              <span className="hidden sm:inline">Reasignación</span>
              <span className="sm:hidden">Reasignación</span>
            </TabsTrigger>
          </TabsList>
        </motion.div>

        <TabsContent value="ampliacion">
          <motion.div
            variants={tabContentVariants}
            initial="hidden"
            animate="visible"
          >
            {loadingInsumos || loadingMovs ? (
              <TabSkeleton />
            ) : (
              <AmpliacionTab
                insumos={insumos}
                movimientos={movimientos}
                onCreated={handleCreated}
              />
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="reasignacion">
          <motion.div
            variants={tabContentVariants}
            initial="hidden"
            animate="visible"
          >
            {loadingInsumos ? (
              <TabSkeleton />
            ) : (
              <ReasignacionTab insumos={insumos} onCreated={handleCreated} />
            )}
          </motion.div>
        </TabsContent>
      </Tabs>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Separator />
      </motion.div>

      {/* Historial */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold tracking-tight">
            Historial de Movimientos
          </h3>
        </div>
        <HistorialTable movimientos={movimientos} loading={loadingMovs} />
      </motion.section>
    </div>
  );
}
