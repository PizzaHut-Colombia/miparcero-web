export const businessRubros = {
  pizzeria: {
    id: "pizzeria",
    label: "Pizzería & Restaurante",
    shopName: "Napoli Woodfire Pizza",
    botName: "NapoliBot IA",
    welcome:
      "¡Hola! Soy NapoliBot de Napoli Woodfire Pizza 🍕. Dime qué pizza o promo quieres pedir hoy y tu dirección para enviarlo a cocina.",
    quickPrompts: [
      "Ver menú y precios",
      "Quiero 1 Pizza Familiar Pepperoni para Cra 5 # 12-30",
      "Promo 2 medianas + gaseosa a domicilio Calle 8 # 4-15",
    ],
    initialOrders: [
      {
        id: "ORD-104",
        customer: "Laura Gómez",
        items: "1x Pizza Familiar Hawaiana + Limonada Coco",
        address: "Cra 7 # 14-22, Barrio Centro",
        total: 53500,
        status: "En proceso",
        time: "Hace 6 min",
      },
      {
        id: "ORD-103",
        customer: "Carlos Mendoza",
        items: "Promo 2 Pizzas Medianas + Gaseosa 1.5L",
        address: "Calle 10 # 3-45, Villa del Río",
        total: 62000,
        status: "Enviado",
        time: "Hace 18 min",
      },
    ],
  },
  ferreteria: {
    id: "ferreteria",
    label: "Ferretería / Tienda",
    shopName: "Ferretería El Constructor",
    botName: "Asistente Constructor IA",
    welcome:
      "¡Hola! Soy el asistente de Ferretería El Constructor 🛠️. Consulta materiales, precios o pide envío a obra.",
    quickPrompts: [
      "¿Cuánto valen 5 bultos de cemento y 1 galón de pintura?",
      "Pedir 3 bultos de cemento a Calle 4 # 9-10",
    ],
    initialOrders: [
      {
        id: "PED-208",
        customer: "Ing. Javier Ruiz",
        items: "10x Bultos Cemento Gris 50kg",
        address: "Obra Los Pinos, Lote 4",
        total: 320000,
        status: "Confirmado",
        time: "Hace 10 min",
      },
    ],
  },
  consultorio: {
    id: "consultorio",
    label: "Consultorio / Servicios",
    shopName: "Clínica Dental Sonrisa",
    botName: "Asistente Citas IA",
    welcome:
      "¡Hola! Soy el asistente de Clínica Dental Sonrisa 🦷. Puedo informarte tarifas o agendar tu cita.",
    quickPrompts: [
      "¿Qué precio tiene una limpieza dental?",
      "Quiero agendar valoración mañana 10am, soy Andrés",
    ],
    initialOrders: [
      {
        id: "CIT-302",
        customer: "Mariana Díaz",
        items: "Valoración + Limpieza Ultrasónica",
        address: "Cita Presencial • 3:00 PM",
        total: 95000,
        status: "Confirmado",
        time: "Hace 12 min",
      },
    ],
  },
};

export const orderStages = ["Nuevo", "Confirmado", "En proceso", "Enviado", "Entregado"];

export const statusCustomerNotifications = {
  Confirmado: "✅ ¡Tu pedido ha sido *Confirmado* por el negocio! Ya pasó a orden de despacho.",
  "En proceso": "👨‍🍳 ¡Tu pedido ya está *En proceso / preparación*! En breve estará listo.",
  Enviado: "🛵 ¡Tu pedido fue *Enviado* y va en camino hacia tu dirección!",
  Entregado: "🎉 ¡Tu pedido fue *Entregado*! Gracias por comprar con nosotros.",
};

export function formatCOP(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}
