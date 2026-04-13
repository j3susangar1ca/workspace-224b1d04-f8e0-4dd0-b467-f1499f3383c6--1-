"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useSpring, useTransform } from "framer-motion";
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

/* ────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────── */

function getSemaforoInfo(disponible: number, volumenMaximo: number) {
  const pct = volumenMaximo > 0 ? (disponible / volumenMaximo) * 100 : 0;
  if (pct <= 10 || disponible === 0) {
    return {
      label: "Rojo" as const,
      color:
        "bg-red-500/15 text-red-600 border-red-200 dark:text-red-400 dark:border-red-800",
      dot: "bg-red-500",
    };
  }
  if (pct <= 30) {
    return {
      label: "Amarillo" as const,
      color:
        "bg-yellow-500/15 text-yellow-600 border-yellow-200 dark:text-yellow-400 dark:border-yellow-800",
      dot: "bg-amber-500",
    };
  }
  return {
    label: "Verde" as const,
    color:
      "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800",
    dot: "bg-emerald-500",
  };
}

/* ────────────────────────────────────────────
   Animated Counter Hook
   ──────────────────────────────────────────── */

function useAnimatedCounter(target: number, duration = 800) {
  const spring = useSpring(0, {
    duration,
    bounce: 0,
  });

  useEffect(() => {
    spring.set(target);
  }, [spring, target]);

  return spring;
}

function AnimatedNumber({ value }: { value: number }) {
  const animated = useAnimatedCounter(value);
  const display = useTransform(animated, (v) => Math.round(v));
  const ref = useRef<HTMLSpanElement>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (ref.current) {
      unsubscribeRef.current = display.on("change", (v) => {
        if (ref.current) {
          ref.current.textContent = String(v);
        }
      });
    }
    return () => {
      unsubscribeRef.current?.();
    };
  }, [display]);

  return <span ref={ref}>{0}</span>;
}

/* ────────────────────────────────────────────
   Stat Card
   ──────────────────────────────────────────── */

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradientFrom: string;
  gradientTo: string;
  borderColor: string;
  delay: number;
}

const statCardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      delay,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  }),
};

function StatCard({ title, value, icon, gradientFrom, gradientTo, borderColor, delay }: StatCardProps) {
  return (
    <motion.div
      custom={delay}
      initial="hidden"
      animate="visible"
      variants={statCardVariants}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`relative overflow-hidden rounded-2xl border-l-[3px] ${borderColor} card-elevated`}
    >
      {/* Subtle gradient background overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.07]"
        style={{
          background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
        }}
      />
      <Card className="relative border-0 shadow-none bg-card/80 backdrop-blur-sm rounded-2xl rounded-tl-[13px] rounded-bl-[13px]">
        <CardContent className="py-5 px-5">
          <div className="flex items-center gap-4">
            {/* Icon container with gradient background */}
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
              }}
            >
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground truncate">
                {title}
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                <AnimatedNumber value={value} />
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ────────────────────────────────────────────
   Table Row Animation
   ──────────────────────────────────────────── */

const tableRowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.35,
      delay: Math.min(i * 0.03, 0.6),
      ease: "easeOut",
    },
  }),
};

/* ────────────────────────────────────────────
   Container Variants
   ──────────────────────────────────────────── */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

/* ────────────────────────────────────────────
   Main Component
   ──────────────────────────────────────────── */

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
    <motion.div
      className="space-y-7"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* ── Header ───────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm">
            <Package className="h-5 w-5" />
          </div>
          Inventario de Insumos
        </h2>
        <p className="text-muted-foreground mt-1 ml-[46px]">
          Consulta el inventario completo de insumos médicos de alta especialidad
        </p>
      </motion.div>

      {/* ── Summary Cards ──────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total insumos"
          value={totalInsumos}
          icon={<Package className="h-5 w-5" />}
          gradientFrom="#14b8a6"
          gradientTo="#0d9488"
          borderColor="border-l-teal-500"
          delay={0.1}
        />
        <StatCard
          title="Stock normal"
          value={enVerde}
          icon={<CheckCircle className="h-5 w-5" />}
          gradientFrom="#10b981"
          gradientTo="#059669"
          borderColor="border-l-emerald-500"
          delay={0.2}
        />
        <StatCard
          title="Stock crítico"
          value={enRojo}
          icon={<AlertTriangle className="h-5 w-5" />}
          gradientFrom="#ef4444"
          gradientTo="#dc2626"
          borderColor="border-l-red-500"
          delay={0.3}
        />
      </div>

      {/* ── Search & Table ──────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
      >
        <Card className="rounded-2xl card-elevated overflow-hidden border-0">
          <CardHeader className="px-6 pt-6 pb-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold">
                  Catálogo de Insumos
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {filtered.length} de {totalInsumos} insumos
                </CardDescription>
              </div>
              {/* Search with animated focus glow */}
              <motion.div
                className="relative w-full sm:w-80"
                whileFocus={{ scale: 1.01 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Buscar por código o descripción…"
                  className="pl-9 rounded-xl border-border/60 bg-muted/30 transition-all duration-300 focus-visible:ring-[3px] focus-visible:ring-teal-500/20 focus-visible:border-teal-400/50 focus-visible:bg-card"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </motion.div>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-4">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border overflow-auto max-h-[520px]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider">
                        Código
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider">
                        Descripción
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider hidden md:table-cell">
                        Unidad
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-right text-xs font-semibold uppercase tracking-wider">
                        Precio Unitario
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider">
                        Disponible
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider hidden sm:table-cell">
                        Máximo
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider">
                        Semáforo
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence mode="popLayout">
                      {filtered.length === 0 ? (
                        <motion.tr
                          key="empty"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          <TableCell
                            colSpan={7}
                            className="text-center py-12 text-muted-foreground"
                          >
                            <div className="flex flex-col items-center gap-2">
                              <Search className="h-8 w-8 text-muted-foreground/40" />
                              <p>No se encontraron insumos.</p>
                            </div>
                          </TableCell>
                        </motion.tr>
                      ) : (
                        filtered.map((ins, i) => {
                          const sem = getSemaforoInfo(ins.disponible, ins.volumenMaximo);
                          return (
                            <motion.tr
                              key={ins.id}
                              custom={i}
                              initial="hidden"
                              animate="visible"
                              exit={{ opacity: 0, x: -8 }}
                              variants={tableRowVariants}
                              whileHover={{
                                backgroundColor: "rgba(13, 148, 136, 0.04)",
                                x: 2,
                                transition: { duration: 0.15 },
                              }}
                              className="table-row-hover cursor-default"
                            >
                              <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                                {ins.codigoIdentificador}
                              </TableCell>
                              <TableCell className="text-sm max-w-[260px] truncate font-medium">
                                {ins.descripcion}
                              </TableCell>
                              <TableCell className="text-sm text-center text-muted-foreground hidden md:table-cell">
                                {ins.unidadMedida}
                              </TableCell>
                              <TableCell className="text-sm text-right font-semibold tabular-nums">
                                {formatCurrency(ins.precioUnitario)}
                              </TableCell>
                              <TableCell className="text-sm text-center font-bold tabular-nums">
                                {ins.disponible}
                              </TableCell>
                              <TableCell className="text-sm text-center hidden sm:table-cell text-muted-foreground tabular-nums">
                                {ins.volumenMaximo}
                              </TableCell>
                              <TableCell>
                                <motion.div
                                  whileHover={{ scale: 1.06 }}
                                  transition={{
                                    type: "spring",
                                    stiffness: 500,
                                    damping: 25,
                                  }}
                                >
                                  <Badge
                                    variant="outline"
                                    className={`${sem.color} badge-hover font-medium gap-1.5`}
                                  >
                                    <span
                                      className={`inline-block h-1.5 w-1.5 rounded-full ${sem.dot} shrink-0`}
                                    />
                                    {sem.label}
                                  </Badge>
                                </motion.div>
                              </TableCell>
                            </motion.tr>
                          );
                        })
                      )}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
