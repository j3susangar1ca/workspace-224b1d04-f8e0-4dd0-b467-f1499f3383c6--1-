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
} from "lucide-react";
import { toast } from "sonner";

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
    <Card className="rounded-xl">
      <CardHeader className="p-6 pb-0">
        <CardTitle className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-emerald-600" />
          Ampliación Art. 80
        </CardTitle>
        <CardDescription>
          Incrementa el volumen máximo de un insumo hasta un 20% del volumen
          original, conforme al Artículo 80.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Insumo selector */}
          <div className="space-y-2">
            <Label htmlFor="ampli-insumo">Insumo</Label>
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger id="ampli-insumo">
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
          </div>

          {/* Info panel */}
          {selected && (
            <div className="rounded-lg border bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800 p-4 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Volumen máximo:</span>{" "}
                  <span className="font-medium">
                    {selected.volumenMaximo} {selected.unidadMedida}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Ampliaciones aplicadas:
                  </span>{" "}
                  <span className="font-medium">
                    {existingAmpliaciones} {selected.unidadMedida}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Capacidad restante:
                  </span>{" "}
                  <span
                    className={`font-medium ${remaining <= 0 ? "text-red-600" : "text-emerald-600"}`}
                  >
                    {remaining} {selected.unidadMedida}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Máximo ampliable: {max20Percent} unidades (20% de volumen
                  original: {selected.volumenMaximo})
                </span>
              </div>
            </div>
          )}

          {/* Monto */}
          <div className="space-y-2">
            <Label htmlFor="ampli-monto">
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
            />
            {exceedsLimit && (
              <p className="flex items-center gap-1 text-sm text-red-600">
                <AlertTriangle className="h-4 w-4" />
                Excede la capacidad restante de {remaining} unidades.
              </p>
            )}
          </div>

          <Separator />

          {/* Justificación */}
          <div className="space-y-2">
            <Label htmlFor="ampli-just">Justificación</Label>
            <Textarea
              id="ampli-just"
              rows={3}
              placeholder="Motivo de la ampliación..."
              value={justificacion}
              onChange={(e) => setJustificacion(e.target.value)}
            />
          </div>

          {/* Autorizador */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ampli-aut-id">ID Autorizador</Label>
              <Input
                id="ampli-aut-id"
                placeholder="AUT-001"
                value={autorizadorId}
                onChange={(e) => setAutorizadorId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ampli-aut-nombre">Nombre Autorizador</Label>
              <Input
                id="ampli-aut-nombre"
                placeholder="Dr. Juan Pérez"
                value={autorizadorNombre}
                onChange={(e) => setAutorizadorNombre(e.target.value)}
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting || !selectedId || !montoNum}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700"
          >
            {submitting ? "Registrando…" : "Registrar Ampliación"}
          </Button>
        </form>
      </CardContent>
    </Card>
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
    <Card className="rounded-xl">
      <CardHeader className="p-6 pb-0">
        <CardTitle className="flex items-center gap-2">
          <ArrowRight className="h-5 w-5 text-amber-600" />
          Reasignación (Vasos Comunicantes)
        </CardTitle>
        <CardDescription>
          Transfiere volumen de un insumo con disponibilidad a otro que lo
          necesite.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Origin / Destination selectors */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-4">
            <div className="space-y-2">
              <Label>Insumo Origen</Label>
              <Select value={origenId} onValueChange={setOrigenId}>
                <SelectTrigger>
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

            <ArrowRight className="h-6 w-6 text-muted-foreground hidden md:block mb-2" />
            <span className="md:hidden flex justify-center text-muted-foreground py-2">
              ↓
            </span>

            <div className="space-y-2">
              <Label>Insumo Destino</Label>
              <Select value={destinoId} onValueChange={setDestinoId}>
                <SelectTrigger>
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
          </div>

          {/* Origin info */}
          {origen && (
            <div className="rounded-lg border bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800 p-4 text-sm space-y-1">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-muted-foreground" />
                <span>
                  Saldo disponible de{" "}
                  <span className="font-medium">{origen.descripcion}</span>:{" "}
                  <span className="font-medium text-emerald-600">
                    {origen.disponible} {origen.unidadMedida}
                  </span>
                </span>
              </div>
            </div>
          )}

          {/* Monto */}
          <div className="space-y-2">
            <Label htmlFor="rea-monto">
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
            />
            {exceedsBalance && (
              <p className="flex items-center gap-1 text-sm text-red-600">
                <AlertTriangle className="h-4 w-4" />
                Excede el saldo disponible ({availableBalance} unidades).
              </p>
            )}
          </div>

          <Separator />

          {/* Justificación */}
          <div className="space-y-2">
            <Label htmlFor="rea-just">Justificación</Label>
            <Textarea
              id="rea-just"
              rows={3}
              placeholder="Motivo de la reasignación..."
              value={justificacion}
              onChange={(e) => setJustificacion(e.target.value)}
            />
          </div>

          {/* Autorizador */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="rea-aut-id">ID Autorizador</Label>
              <Input
                id="rea-aut-id"
                placeholder="AUT-001"
                value={autorizadorId}
                onChange={(e) => setAutorizadorId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rea-aut-nombre">Nombre Autorizador</Label>
              <Input
                id="rea-aut-nombre"
                placeholder="Dr. Juan Pérez"
                value={autorizadorNombre}
                onChange={(e) => setAutorizadorNombre(e.target.value)}
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={
              submitting ||
              !origenId ||
              !destinoId ||
              origenId === destinoId ||
              !montoNum
            }
            className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
          >
            {submitting ? "Registrando…" : "Registrar Reasignación"}
          </Button>
        </form>
      </CardContent>
    </Card>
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
          <Skeleton key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No hay movimientos registrados.
      </p>
    );
  }

  return (
    <div className="rounded-md border overflow-auto max-h-96">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="whitespace-nowrap">Fecha</TableHead>
            <TableHead className="whitespace-nowrap">Tipo</TableHead>
            <TableHead className="whitespace-nowrap">Insumo Origen</TableHead>
            <TableHead className="whitespace-nowrap">Insumo Destino</TableHead>
            <TableHead className="whitespace-nowrap text-right">Monto</TableHead>
            <TableHead className="whitespace-nowrap">Autorizador</TableHead>
            <TableHead className="whitespace-nowrap">Justificación</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="whitespace-nowrap text-sm">
                {formatDate(m.createdAt)}
              </TableCell>
              <TableCell>
                {m.tipoMovimiento === "AMPLIACION_ART80" ? (
                  <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100">
                    Ampliación Art. 80
                  </Badge>
                ) : (
                  <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                    Reasignación
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-sm">
                {m.insumoAfectado?.codigoIdentificador} —{" "}
                {m.insumoAfectado?.descripcion}
              </TableCell>
              <TableCell className="text-sm">
                {m.insumoDestino
                  ? `${m.insumoDestino.codigoIdentificador} — ${m.insumoDestino.descripcion}`
                  : "N/A"}
              </TableCell>
              <TableCell className="text-right text-sm font-medium">
                {m.montoVolumenModificado}
              </TableCell>
              <TableCell className="text-sm">
                <div className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  {m.autorizadorNombre}
                </div>
              </TableCell>
              <TableCell
                className="text-sm text-muted-foreground max-w-[200px] truncate"
                title={m.justificacion}
              >
                {m.justificacion}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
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
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Ajustes Presupuestales
        </h2>
        <p className="text-muted-foreground">
          Gestiona ampliaciones al amparo del Artículo 80 y reasignaciones
          entre partidas.
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="ampliacion" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ampliacion" className="gap-2">
            <Scale className="h-4 w-4" />
            <span className="hidden sm:inline">Ampliación Art. 80</span>
            <span className="sm:hidden">Ampliación</span>
          </TabsTrigger>
          <TabsTrigger value="reasignacion" className="gap-2">
            <ArrowRight className="h-4 w-4" />
            <span className="hidden sm:inline">Reasignación</span>
            <span className="sm:hidden">Reasignación</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ampliacion">
          {loadingInsumos || loadingMovs ? (
            <Card className="rounded-xl">
              <CardHeader className="p-6 pb-0">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ) : (
            <AmpliacionTab
              insumos={insumos}
              movimientos={movimientos}
              onCreated={handleCreated}
            />
          )}
        </TabsContent>

        <TabsContent value="reasignacion">
          {loadingInsumos ? (
            <Card className="rounded-xl">
              <CardHeader className="p-6 pb-0">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ) : (
            <ReasignacionTab insumos={insumos} onCreated={handleCreated} />
          )}
        </TabsContent>
      </Tabs>

      <Separator />

      {/* Historial */}
      <section>
        <h3 className="text-lg font-semibold mb-4">Historial de Movimientos</h3>
        <HistorialTable movimientos={movimientos} loading={loadingMovs} />
      </section>
    </div>
  );
}
