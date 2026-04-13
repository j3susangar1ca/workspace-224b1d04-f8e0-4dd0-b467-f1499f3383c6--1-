"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Scissors,
  Scale,
  ClipboardCheck,
  Hospital,
  Package,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import DashboardView from "@/components/modules/DashboardView";
import CapturaView from "@/components/modules/CapturaView";
import AjustesView from "@/components/modules/AjustesView";
import AuditoriaView from "@/components/modules/AuditoriaView";
import InventarioView from "@/components/modules/InventarioView";

const MODULES = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard, accent: "from-teal-500 to-emerald-500" },
  { value: "inventario", label: "Inventario", icon: Package, accent: "from-violet-500 to-purple-500" },
  { value: "captura", label: "Captura Quirófano", icon: Scissors, accent: "from-amber-500 to-orange-500" },
  { value: "ajustes", label: "Ajustes Legales", icon: Scale, accent: "from-cyan-500 to-sky-500" },
  { value: "auditoria", label: "Cierre y Auditoría", icon: ClipboardCheck, accent: "from-rose-500 to-pink-500" },
] as const;

type ModuleKey = (typeof MODULES)[number]["value"];

// ── Animation Variants ──────────────────────────────────────
const pageVariants = {
  initial: { opacity: 0, y: 12, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit: { opacity: 0, y: -8, filter: "blur(2px)", transition: { duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] } },
};

const headerIconVariants = {
  idle: { rotate: 0, scale: 1 },
  tap: { rotate: [0, -10, 10, -5, 5, 0], scale: [1, 1.1, 1], transition: { duration: 0.5 } },
};

const navIndicatorVariants = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: { scaleX: 1, opacity: 1, transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } },
};

export default function HomePage() {
  const [activeModule, setActiveModule] = useState<ModuleKey>("dashboard");
  const mainRef = useRef<HTMLDivElement>(null);
  const activeIdx = MODULES.findIndex((m) => m.value === activeModule);

  return (
    <div className="min-h-screen flex flex-col bg-mesh noise-overlay">
      {/* ── Header ────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 glass border-b border-white/10 dark:border-white/5">
        <div className="flex items-center justify-between px-4 md:px-8 h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <motion.div
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-500/25"
              variants={headerIconVariants}
              whileHover="idle"
              whileTap="tap"
            >
              <Hospital className="h-5 w-5" />
            </motion.div>
            <div className="flex flex-col">
              <h1 className="text-base font-bold tracking-tight leading-none">
                Control Presupuestal
              </h1>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                Insumos Médicos de Alta Especialidad
              </p>
            </div>
          </div>

          {/* Status */}
          <div className="hidden md:flex items-center gap-3">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
            >
              <Badge
                variant="outline"
                className="gap-1.5 bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50 px-3 py-1 font-medium text-xs"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                Sistema Activo
              </Badge>
            </motion.div>
          </div>
        </div>

        {/* ── Navigation ──────────────────────────────────── */}
        <nav className="px-4 md:px-8 relative">
          <div className="flex items-center gap-1 h-12 overflow-x-auto scrollbar-none">
            {MODULES.map((mod, idx) => {
              const isActive = activeModule === mod.value;
              return (
                <button
                  key={mod.value}
                  onClick={() => setActiveModule(mod.value)}
                  className={`
                    relative flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium
                    transition-all duration-200 whitespace-nowrap shrink-0
                    ${isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }
                  `}
                >
                  <motion.div
                    className="flex items-center gap-2"
                    initial={false}
                    animate={isActive ? { scale: 1 } : { scale: 1 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <mod.icon className={`h-4 w-4 transition-colors duration-200 ${isActive ? "text-teal-600 dark:text-teal-400" : ""}`} />
                    <span className="hidden sm:inline">{mod.label}</span>
                  </motion.div>

                  {/* Active indicator pill */}
                  {isActive && (
                    <motion.div
                      className="absolute inset-0 rounded-lg bg-foreground/[0.04] dark:bg-foreground/[0.06]"
                      layoutId="nav-active"
                      variants={navIndicatorVariants}
                      initial="hidden"
                      animate="visible"
                      style={{ zIndex: -1 }}
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          {/* Bottom accent line with animated gradient */}
          <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        </nav>
      </header>

      {/* ── Main Content ──────────────────────────────────── */}
      <main ref={mainRef} className="flex-1 p-4 md:p-8 max-w-[1600px] w-full mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeModule}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {activeModule === "dashboard" && <DashboardView />}
            {activeModule === "inventario" && <InventarioView />}
            {activeModule === "captura" && <CapturaView />}
            {activeModule === "ajustes" && <AjustesView />}
            {activeModule === "auditoria" && <AuditoriaView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Footer ────────────────────────────────────────── */}
      <footer className="border-t glass-subtle mt-auto">
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Sistema de Control Presupuestal de Insumos Médicos &mdash; Hospital Público General
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500" />
            <span>&copy; {new Date().getFullYear()} &mdash; Presupuesto Finito Relacional</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
