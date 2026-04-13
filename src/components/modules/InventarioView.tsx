"use client";

import { useState, useEffect } from "react";
import { getInsumos } from "@/lib/api";
import type { InsumoConDisponibilidad } from "@/lib/types";
import { formatCurrency } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Package, Search, AlertTriangle, CheckCircle } from "lucide-react";

function getSemaforoInfo(disponible: number, volumenMaximo: number) {
  const pct = volumenMaximo > 0 ? (disponible / volumenMaximo) * 100 : 0;
  if (pct <= 10 || disponible === 0) {
    return {
      label: "Rojo",
      color:
        "bg-red-500/15 text-red-600 border-red-200 dark:text-red-400 dark:border-red-800",
    };
  }
  if (pct <= 30) {
    return {
      label: "Amarillo",
      color:
        "bg-yellow-500/15 text-yellow-600 border-yellow-200 dark:text-yellow-400 dark:border-yellow-800",
    };
  }
  return {
    label: "Verde",
    color:
      "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800",
  };
}

export default function InventarioView() {
  const [insumos, setInsumos] = useState<InsumoConDisponibilidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const data = await getInsumos();
        if (!cancelled) setInsumos(data);
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = insumos.filter(
    (i) =>
      i.codigoIdentificador.toLowerCase().includes(search.toLowerCase()) ||
      i.descripcion.toLowerCase().includes(search.toLowerCase())
  );

  const totalInsumos = insumos.length;
  const enRojo = insumos.filter(
    (i) => getSemaforoInfo(i.disponible, i.volumenMaximo).label === "Rojo"
  ).length;
  const enVerde = insumos.filter(
    (i) => getSemaforoInfo(i.disponible, i.volumenMaximo).label === "Verde"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Package className="h-6 w-6 text-teal-600" />
          Inventario de Insumos
        </h2>
        <p className="text-muted-foreground">
          Consulta el inventario completo de insumos médicos de alta especialidad
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border-l-4 border-l-teal-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-muted p-2 text-teal-600">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total insumos</p>
                  <p className="text-xl font-bold">{totalInsumos}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="border-l-4 border-l-emerald-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-muted p-2 text-emerald-600">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Stock normal</p>
                  <p className="text-xl font-bold">{enVerde}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="border-l-4 border-l-red-500 rounded-xl">
          <Card className="rounded-xl rounded-tl-none rounded-bl-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-muted p-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Stock crítico</p>
                  <p className="text-xl font-bold">{enRojo}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Search and table */}
      <Card className="rounded-xl">
        <CardHeader className="p-6 pb-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base">Catálogo de Insumos</CardTitle>
              <CardDescription className="text-xs">
                {filtered.length} de {totalInsumos} insumos
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por código o descripción..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="rounded-md border overflow-auto max-h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="whitespace-nowrap">Código</TableHead>
                    <TableHead className="whitespace-nowrap">Descripción</TableHead>
                    <TableHead className="whitespace-nowrap text-center hidden md:table-cell">
                      Unidad
                    </TableHead>
                    <TableHead className="whitespace-nowrap text-right">Precio Unitario</TableHead>
                    <TableHead className="whitespace-nowrap text-center">
                      Disponible
                    </TableHead>
                    <TableHead className="whitespace-nowrap text-center hidden sm:table-cell">
                      Máximo
                    </TableHead>
                    <TableHead className="whitespace-nowrap">Semaforo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No se encontraron insumos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((ins) => {
                      const sem = getSemaforoInfo(ins.disponible, ins.volumenMaximo);
                      return (
                        <TableRow key={ins.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {ins.codigoIdentificador}
                          </TableCell>
                          <TableCell className="text-sm max-w-[250px] truncate">
                            {ins.descripcion}
                          </TableCell>
                          <TableCell className="text-sm text-center hidden md:table-cell">
                            {ins.unidadMedida}
                          </TableCell>
                          <TableCell className="text-sm text-right font-medium">
                            {formatCurrency(ins.precioUnitario)}
                          </TableCell>
                          <TableCell className="text-sm text-center font-semibold">
                            {ins.disponible}
                          </TableCell>
                          <TableCell className="text-sm text-center hidden sm:table-cell text-muted-foreground">
                            {ins.volumenMaximo}
                          </TableCell>
                          <TableCell>
                            <Badge className={sem.color}>{sem.label}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
