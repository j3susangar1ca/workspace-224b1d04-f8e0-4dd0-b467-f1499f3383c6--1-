"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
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
} from "lucide-react";
import { toast } from "sonner";

// ---- Summary Cards ----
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
          <Skeleton key={i} className="h-24 w-full" />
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
      color: "text-amber-600",
      borderColor: "border-l-amber-500",
    },
    {
      label: "Monto total pendiente",
      value: formatCurrency(resumen.montoTotalPendiente),
      icon: FileCheck,
      color: "text-rose-600",
      borderColor: "border-l-rose-500",
    },
    {
      label: "Folios afectados",
      value: resumen.totalFolios,
      icon: ClipboardCheck,
      color: "text-teal-600",
      borderColor: "border-l-teal-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((c) => (
        <div key={c.label} className={`border-l-4 ${c.borderColor} rounded-xl`}>
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-lg bg-muted p-2 ${c.color}`}
                >
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{c.label}</p>
                  <p className="text-xl font-bold">{c.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}

// ---- Expandable Grupo Card ----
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

  const totalItems = grupo.transacciones.length;

  return (
    <Card className={`rounded-xl ${checked ? "ring-2 ring-emerald-500" : ""}`}>
      <CardHeader
        className="cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-3">
          <Checkbox
            checked={checked}
            onCheckedChange={() => onToggle(grupo.cirugiaId)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Seleccionar grupo ${grupo.folioQuirofano}`}
            className="mt-1"
          />
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <CardTitle className="text-base">
                Folio: {grupo.folioQuirofano}
              </CardTitle>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                {expanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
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

      {expanded && (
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
                {grupo.transacciones.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">
                      {t.insumo?.codigoIdentificador} —{" "}
                      {t.insumo?.descripcion}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {t.cantidadConsumida} {t.insumo?.unidadMedida}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {formatCurrency(t.insumo?.precioUnitario ?? 0)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatCurrency(
                        (t.cantidadConsumida || 0) *
                          (t.insumo?.precioUnitario ?? 0)
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="bg-amber-50 text-amber-700 border-amber-200"
                      >
                        Pendiente
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ---- Conciliados Table ----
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
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (consumos.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <Lock className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm">No hay registros conciliados aún.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-2.5">
        <Lock className="h-4 w-4 shrink-0" />
        <span>
          Los registros conciliados son inmutables y no pueden ser modificados.
        </span>
      </div>
      <div className="rounded-md border overflow-auto max-h-96">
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
            {consumos.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm font-medium">
                  {c.cirugia?.folioQuirofano ?? "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {c.cirugia?.nombrePaciente ?? "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {c.insumo?.codigoIdentificador} — {c.insumo?.descripcion}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {c.cantidadConsumida} {c.insumo?.unidadMedida}
                </TableCell>
                <TableCell className="text-right text-sm font-medium">
                  {formatCurrency(
                    (c.cantidadConsumida || 0) *
                      (c.insumo?.precioUnitario ?? 0)
                  )}
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  {formatDate(c.updatedAt)}
                </TableCell>
                <TableCell>
                  <Lock className="h-4 w-4 text-muted-foreground" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

// ---- Main Component ----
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
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Auditoría y Conciliación
        </h2>
        <p className="text-muted-foreground">
          Revisa, concilia y cierra los consumos de insumos médicos por
          cirugía.
        </p>
      </div>

      {/* Section 1: Pendientes */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="text-lg font-semibold">
            Consumos Pendientes de Conciliación
          </h3>
          {selectedCount > 0 && (
            <Button
              onClick={handleConciliar}
              disabled={conciliando}
              className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {conciliando
                ? "Conciliando…"
                : `Conciliar Seleccionados (${selectedCount})`}
            </Button>
          )}
        </div>

        <SummaryCards
          resumen={pendientes?.resumen ?? null}
          loading={loadingPendientes}
        />

        <div className="mt-6 space-y-4">
          {loadingPendientes ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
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
            <div className="text-center py-10 text-muted-foreground">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No hay consumos pendientes de conciliación.</p>
            </div>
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
