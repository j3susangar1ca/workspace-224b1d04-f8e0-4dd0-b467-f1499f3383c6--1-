import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

const INSUMOS_DATA = [
  {
    codigoIdentificador: "CLV-ORT-001",
    descripcion: "Prótesis Total de Rodilla TC-Cementada (Cromo-Cobalto)",
    precioUnitario: 45000.00,
    volumenMinimo: 2,
    volumenMaximo: 20,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-ORT-002",
    descripcion: "Prótesis Total de Cadera No Cementada (Titanio)",
    precioUnitario: 52000.00,
    volumenMinimo: 2,
    volumenMaximo: 15,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-CAR-001",
    descripcion: "Stent Coronario Liberador de Fármacos (Sirolimus)",
    precioUnitario: 18000.00,
    volumenMinimo: 5,
    volumenMaximo: 50,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-CAR-002",
    descripcion: "Catéter Balón de Angioplastia (3.0x15mm)",
    precioUnitario: 8500.00,
    volumenMinimo: 5,
    volumenMaximo: 40,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-NEU-001",
    descripcion: "Válvula Cardíaca Mecánica Bicúspide (Aórtica)",
    precioUnitario: 68000.00,
    volumenMinimo: 1,
    volumenMaximo: 8,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-NEU-002",
    descripcion: "Clip de Aneurisma Cerebral (Titanio, 10mm)",
    precioUnitario: 32000.00,
    volumenMinimo: 2,
    volumenMaximo: 10,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-OF-001",
    descripcion: "Placa Osteosíntesis Reconstrucción Mandibular (Titanio)",
    precioUnitario: 15000.00,
    volumenMinimo: 3,
    volumenMaximo: 25,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-OFT-001",
    descripcion: "Lente Intraocular Premium Multifocal (Hidrofóbico)",
    precioUnitario: 12000.00,
    volumenMinimo: 5,
    volumenMaximo: 60,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-TRA-001",
    descripcion: "Hemofiltro de Alta Cutoff para Hemodiálisis",
    precioUnitario: 9800.00,
    volumenMinimo: 4,
    volumenMaximo: 30,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-GEN-001",
    descripcion: "Malla Quirúrgica Preformada para Herniorrafia (Polipropileno)",
    precioUnitario: 3500.00,
    volumenMinimo: 10,
    volumenMaximo: 100,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-GEN-002",
    descripcion: "Kit de Suturas Mecánicas (GIA 60mm Lineal Cortante)",
    precioUnitario: 7200.00,
    volumenMinimo: 5,
    volumenMaximo: 45,
    unidadMedida: "KIT",
  },
  {
    codigoIdentificador: "CLV-ORT-003",
    descripcion: "Tornillo Pediculado Poliaxial Titanium (6.5x45mm)",
    precioUnitario: 4500.00,
    volumenMinimo: 10,
    volumenMaximo: 80,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-NEU-003",
    descripcion: "Electrodo para Estimulación Cerebral Profunda (DBS)",
    precioUnitario: 125000.00,
    volumenMinimo: 1,
    volumenMaximo: 5,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-CAR-003",
    descripcion: "Prótesis Valvular Transcatéter TAVI (Aórtica)",
    precioUnitario: 285000.00,
    volumenMinimo: 1,
    volumenMaximo: 6,
    unidadMedida: "PIEZA",
  },
  {
    codigoIdentificador: "CLV-QUE-001",
    descripcion: "Sellante de Fibrina Biológico (2mL)",
    precioUnitario: 5200.00,
    volumenMinimo: 8,
    volumenMaximo: 50,
    unidadMedida: "FRASCO",
  },
];

const CIRUGIAS_DATA = [
  {
    folioQuirofano: "QF-2025-0001",
    fechaEvento: new Date("2025-01-15T08:30:00"),
    registroHospitalarioPaciente: "HGR-2025-001234",
    nombrePaciente: "María Elena García López",
    rudMedico: "MED-7823",
    nombreMedico: "Dr. Roberto Hernández Pérez",
    especialidad: "Ortopedia y Traumatología",
    estatus: "CONCLUIDA",
  },
  {
    folioQuirofano: "QF-2025-0002",
    fechaEvento: new Date("2025-01-18T10:00:00"),
    registroHospitalarioPaciente: "HGR-2025-001567",
    nombrePaciente: "José Luis Martínez Ruiz",
    rudMedico: "MED-3456",
    nombreMedico: "Dra. Ana Patricia Soto Mendoza",
    especialidad: "Cirugía Cardiovascular",
    estatus: "CONCLUIDA",
  },
  {
    folioQuirofano: "QF-2025-0003",
    fechaEvento: new Date("2025-01-22T14:00:00"),
    registroHospitalarioPaciente: "HGR-2025-001890",
    nombrePaciente: "Carmen Guadalupe Díaz Flores",
    rudMedico: "MED-9102",
    nombreMedico: "Dr. Fernando Castillo Vega",
    especialidad: "Neurocirugía",
    estatus: "CONCLUIDA",
  },
  {
    folioQuirofano: "QF-2025-0004",
    fechaEvento: new Date("2025-02-01T09:00:00"),
    registroHospitalarioPaciente: "HGR-2025-002123",
    nombrePaciente: "Antonio Ramírez Torres",
    rudMedico: "MED-5678",
    nombreMedico: "Dr. Luis Miguel Ortega Sánchez",
    especialidad: "Cirugía General",
    estatus: "CONCLUIDA",
  },
  {
    folioQuirofano: "QF-2025-0005",
    fechaEvento: new Date("2025-02-05T11:30:00"),
    registroHospitalarioPaciente: "HGR-2025-002456",
    nombrePaciente: "Patricia Espinoza Cruz",
    rudMedico: "MED-1234",
    nombreMedico: "Dra. Laura Gutiérrez Navarro",
    especialidad: "Oftalmología",
    estatus: "CONCLUIDA",
  },
  {
    folioQuirofano: "QF-2025-0006",
    fechaEvento: new Date("2025-02-10T07:45:00"),
    registroHospitalarioPaciente: "HGR-2025-002789",
    nombrePaciente: "Miguel Ángel Flores Medina",
    rudMedico: "MED-7823",
    nombreMedico: "Dr. Roberto Hernández Pérez",
    especialidad: "Ortopedia y Traumatología",
    estatus: "ACTIVA",
  },
  {
    folioQuirofano: "QF-2025-0007",
    fechaEvento: new Date("2025-02-12T13:00:00"),
    registroHospitalarioPaciente: "HGR-2025-003012",
    nombrePaciente: "Rosa Isabel Vargas Molina",
    rudMedico: "MED-3456",
    nombreMedico: "Dra. Ana Patricia Soto Mendoza",
    especialidad: "Cirugía Cardiovascular",
    estatus: "ACTIVA",
  },
  {
    folioQuirofano: "QF-2025-0008",
    fechaEvento: new Date("2025-02-15T08:00:00"),
    registroHospitalarioPaciente: "HGR-2025-003345",
    nombrePaciente: "Francisco Javier Reyes Moreno",
    rudMedico: "MED-4321",
    nombreMedico: "Dr. Eduardo Paredes Luna",
    especialidad: "Cirugía Maxilofacial",
    estatus: "ACTIVA",
  },
];

const CONSUMOS_DATA = [
  // Cirugía 1 - Prótesis de Rodilla
  { cirugiaFolio: "QF-2025-0001", insumoCodigo: "CLV-ORT-001", cantidad: 1, estatus: "CONCILIADO" },
  { cirugiaFolio: "QF-2025-0001", insumoCodigo: "CLV-QUE-001", cantidad: 2, estatus: "CONCILIADO" },
  // Cirugía 2 - Stent Coronario
  { cirugiaFolio: "QF-2025-0002", insumoCodigo: "CLV-CAR-001", cantidad: 2, estatus: "CONCILIADO" },
  { cirugiaFolio: "QF-2025-0002", insumoCodigo: "CLV-CAR-002", cantidad: 1, estatus: "CONCILIADO" },
  { cirugiaFolio: "QF-2025-0002", insumoCodigo: "CLV-QUE-001", cantidad: 1, estatus: "CONCILIADO" },
  // Cirugía 3 - Clip de Aneurisma
  { cirugiaFolio: "QF-2025-0003", insumoCodigo: "CLV-NEU-002", cantidad: 1, estatus: "CONCILIADO" },
  { cirugiaFolio: "QF-2025-0003", insumoCodigo: "CLV-QUE-001", cantidad: 3, estatus: "CONCILIADO" },
  // Cirugía 4 - Malla Hernia
  { cirugiaFolio: "QF-2025-0004", insumoCodigo: "CLV-GEN-001", cantidad: 2, estatus: "CONCILIADO" },
  { cirugiaFolio: "QF-2025-0004", insumoCodigo: "CLV-GEN-002", cantidad: 1, estatus: "CONCILIADO" },
  // Cirugía 5 - Lente Intraocular
  { cirugiaFolio: "QF-2025-0005", insumoCodigo: "CLV-OFT-001", cantidad: 2, estatus: "CONCILIADO" },
  // Cirugía 6 - Prótesis de Cadera (ACTIVA - pendiente)
  { cirugiaFolio: "QF-2025-0006", insumoCodigo: "CLV-ORT-002", cantidad: 1, estatus: "PENDIENTE" },
  { cirugiaFolio: "QF-2025-0006", insumoCodigo: "CLV-QUE-001", cantidad: 2, estatus: "PENDIENTE" },
  // Cirugía 7 - TAVI (ACTIVA - pendiente)
  { cirugiaFolio: "QF-2025-0007", insumoCodigo: "CLV-CAR-003", cantidad: 1, estatus: "PENDIENTE" },
  // Cirugía 8 - Placa Mandibular (ACTIVA - pendiente)
  { cirugiaFolio: "QF-2025-0008", insumoCodigo: "CLV-OF-001", cantidad: 1, estatus: "PENDIENTE" },
  { cirugiaFolio: "QF-2025-0008", insumoCodigo: "CLV-QUE-001", cantidad: 1, estatus: "PENDIENTE" },
];

const MOVIMIENTOS_DATA = [
  {
    tipoMovimiento: "AMPLIACION_ART80",
    insumoCodigo: "CLV-CAR-001",
    insumoDestinoCodigo: null,
    montoVolumenModificado: 10,
    justificacion: "Incremento en demanda de procedimientos cardiovasculares debido a programa de detección oportuna del segundo semestre.",
    autorizadorId: "AUT-001",
    autorizadorNombre: "Dr. Carlos Mendoza Rivero - Director Médico",
  },
  {
    tipoMovimiento: "AMPLIACION_ART80",
    insumoCodigo: "CLV-ORT-001",
    insumoDestinoCodigo: null,
    montoVolumenModificado: 4,
    justificacion: "Ampliación autorizada por exceso en demanda de reemplazos articulares de enero a marzo 2025.",
    autorizadorId: "AUT-001",
    autorizadorNombre: "Dr. Carlos Mendoza Rivero - Director Médico",
  },
  {
    tipoMovimiento: "REASIGNACION",
    insumoCodigo: "CLV-NEU-002",
    insumoDestinoCodigo: "CLV-NEU-003",
    montoVolumenModificado: 2,
    justificacion: "Reasignación de volumen de Clip de Aneurisma a Electrodo DBS por cambio en perfil de procedimientos neuroquirúrgicos aprobado por Comité de Insumos.",
    autorizadorId: "AUT-002",
    autorizadorNombre: "Lic. Patricia Domínguez Salazar - Administradora Hospitalaria",
  },
  {
    tipoMovimiento: "REASIGNACION",
    insumoCodigo: "CLV-GEN-001",
    insumoDestinoCodigo: "CLV-QUE-001",
    montoVolumenModificado: 15,
    justificacion: "Transferencia de saldo de Malla Quirúrgica a Sellante de Fibrina por sobrestock del primero y urgencia del segundo en cirugías cardiovasculares.",
    autorizadorId: "AUT-002",
    autorizadorNombre: "Lic. Patricia Domínguez Salazar - Administradora Hospitalaria",
  },
];

async function main() {
  console.log("🌱 Iniciando siembra de datos...");

  // Limpiar datos existentes
  await db.transaccionConsumo.deleteMany();
  await db.movimientoAdministrativo.deleteMany();
  await db.cirugia.deleteMany();
  await db.insumo.deleteMany();

  // 1. Crear Insumos
  console.log("📦 Creando catálogo de insumos...");
  const insumos = new Map<string, string>();
  for (const data of INSUMOS_DATA) {
    const insumo = await db.insumo.create({ data });
    insumos.set(data.codigoIdentificador, insumo.id);
    console.log(`  ✓ ${data.codigoIdentificador}: ${data.descripcion.substring(0, 50)}...`);
  }

  // 2. Crear Cirugías
  console.log("\n🏥 Creando eventos quirúrgicos...");
  const cirugias = new Map<string, string>();
  for (const data of CIRUGIAS_DATA) {
    const cirugia = await db.cirugia.create({ data });
    cirugias.set(data.folioQuirofano, cirugia.id);
    console.log(`  ✓ ${data.folioQuirofano}: ${data.nombrePaciente}`);
  }

  // 3. Crear Transacciones de Consumo
  console.log("\n💊 Creando transacciones de consumo...");
  for (const data of CONSUMOS_DATA) {
    const insumoId = insumos.get(data.insumoCodigo)!;
    const cirugiaId = cirugias.get(data.cirugiaFolio)!;
    await db.transaccionConsumo.create({
      data: {
        insumoId,
        cirugiaId,
        cantidadConsumida: data.cantidad,
        estatusConciliacion: data.estatus,
      },
    });
    console.log(`  ✓ ${data.insumoCodigo} x${data.cantidad} → ${data.cirugiaFolio} [${data.estatus}]`);
  }

  // 4. Crear Movimientos Administrativos
  console.log("\n📋 Creando movimientos administrativos...");
  for (const data of MOVIMIENTOS_DATA) {
    await db.movimientoAdministrativo.create({
      data: {
        tipoMovimiento: data.tipoMovimiento,
        insumoAfectadoId: insumos.get(data.insumoCodigo)!,
        insumoDestinoId: data.insumoDestinoCodigo ? insumos.get(data.insumoDestinoCodigo)! : null,
        montoVolumenModificado: data.montoVolumenModificado,
        justificacion: data.justificacion,
        autorizadorId: data.autorizadorId,
        autorizadorNombre: data.autorizadorNombre,
      },
    });
    console.log(`  ✓ ${data.tipoMovimiento}: ${data.insumoCodigo} → ${data.insumoDestinoCodigo ?? "N/A"} (${data.montoVolumenModificado})`);
  }

  // Resumen
  const totalInsumos = await db.insumo.count();
  const totalCirugias = await db.cirugia.count();
  const totalConsumos = await db.transaccionConsumo.count();
  const totalMovimientos = await db.movimientoAdministrativo.count();

  console.log("\n✅ Siembra completada exitosamente:");
  console.log(`  📦 Insumos: ${totalInsumos}`);
  console.log(`  🏥 Cirugías: ${totalCirugias}`);
  console.log(`  💊 Consumos: ${totalConsumos}`);
  console.log(`  📋 Movimientos: ${totalMovimientos}`);
}

main()
  .catch((e) => {
    console.error("❌ Error durante la siembra:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
