export const quoteTemplates = [
  {
    id: "obra",
    label: "Ferretería & Obra",
    issuerName: "Depósito y Ferretería El Constructor S.A.S.",
    issuerNit: "NIT 901.482.310-4 • Flandes, Tolima",
    clientName: "Constructora Altos del Río",
    clientContact: "Ing. Andrés Felipe Rojas",
    projectTitle: "Suministro de Materiales Etapa 1 - Cimentación",
    validityDays: 15,
    applyIva: true,
    notes: "Entrega puesta en obra en Flandes o Girardot sin costo adicional. Pago 50% anticipo y 50% contra entrega.",
    items: [
      { id: 1, description: "Cemento Gris Uso General 50kg", qty: 40, unitPrice: 32500 },
      { id: 2, description: "Varilla Corrugada 1/2\" x 6m Grado 60", qty: 25, unitPrice: 28900 },
      { id: 3, description: "Alambre Negro Recocido Calibre 18 (Rollo 25kg)", qty: 2, unitPrice: 115000 },
    ],
  },
  {
    id: "servicios",
    label: "Agencia & Software",
    issuerName: "MIPARCERO. Soluciones Digitales",
    issuerNit: "NIT 1.110.548.920-1 • Colombia",
    clientName: "Clínica Odontológica Sonrisa Real",
    clientContact: "Dra. Carolina Méndez",
    projectTitle: "Ecosistema Web + Agente IA de Agendamiento WhatsApp",
    validityDays: 10,
    applyIva: false,
    notes: "Incluye despliegue en la nube, capacitación al equipo de recepción y soporte técnico prioritario por 30 días.",
    items: [
      { id: 1, description: "Landing Page Profesional de Alta Conversión", qty: 1, unitPrice: 850000 },
      { id: 2, description: "Agente IA Conversacional entrenado con tarifas", qty: 1, unitPrice: 650000 },
      { id: 3, description: "Configuración Dominio + Certificado SSL", qty: 1, unitPrice: 120000 },
    ],
  },
];

export function formatCOP(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}
