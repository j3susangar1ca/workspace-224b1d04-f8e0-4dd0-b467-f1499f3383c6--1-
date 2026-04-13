"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Scissors,
  Scale,
  ClipboardCheck,
  Hospital,
  Package,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DashboardView from "@/components/modules/DashboardView";
import CapturaView from "@/components/modules/CapturaView";
import AjustesView from "@/components/modules/AjustesView";
import AuditoriaView from "@/components/modules/AuditoriaView";
import InventarioView from "@/components/modules/InventarioView";

const MODULES = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { value: "inventario", label: "Inventario", icon: Package },
  { value: "captura", label: "Captura Quirófano", icon: Scissors },
  { value: "ajustes", label: "Ajustes Legales", icon: Scale },
  { value: "auditoria", label: "Cierre y Auditoría", icon: ClipboardCheck },
] as const;

type ModuleKey = (typeof MODULES)[number]["value"];

export default function HomePage() {
  const [activeModule, setActiveModule] = useState<ModuleKey>("dashboard");

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-gray-50 dark:from-gray-950 dark:to-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
        <div className="flex items-center justify-between px-4 md:px-6 h-16">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 text-primary-foreground">
              <Hospital className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">
                Control Presupuestal
              </h1>
              <p className="text-xs text-muted-foreground leading-tight">
                Insumos Médicos de Alta Especialidad
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 px-3 py-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sistema Activo
            </span>
          </div>
        </div>

        {/* Module Navigation */}
        <div className="border-t px-4 md:px-6">
          <Tabs
            value={activeModule}
            onValueChange={(v) => setActiveModule(v as ModuleKey)}
            className="w-full"
          >
            <TabsList className="w-full justify-start h-12 bg-transparent p-0 gap-0">
              {MODULES.map((mod) => (
                <TabsTrigger
                  key={mod.value}
                  value={mod.value}
                  className="relative flex items-center gap-2 rounded-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none transition-colors hover:text-foreground"
                >
                  <mod.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{mod.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        {activeModule === "dashboard" && <DashboardView />}
        {activeModule === "inventario" && <InventarioView />}
        {activeModule === "captura" && <CapturaView />}
        {activeModule === "ajustes" && <AjustesView />}
        {activeModule === "auditoria" && <AuditoriaView />}
      </main>

      {/* Footer */}
      <footer className="border-t py-4 px-4 md:px-6 mt-auto">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>
            Sistema de Control Presupuestal de Insumos Médicos &mdash; Hospital
            Público General
          </p>
          <p>&copy; {new Date().getFullYear()} &mdash; Presupuesto Finito Relacional</p>
        </div>
      </footer>
    </div>
  );
}
