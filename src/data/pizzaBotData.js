export const businessRubros = {
  pizzeria: {
    id: "pizzeria",
    label: "Pizzería & Restaurante",
    shopName: "Napoli Woodfire Pizza",
    welcome: "¡Hola! Bienvenido a Napoli Woodfire Pizza 🍕. ¿Qué te provoca pedir hoy?",
    quickPrompts: [
      "Ver menú y precios",
      "Quiero 1 Pizza Familiar Pepperoni a domicilio",
      "Promo 2 medianas + gaseosa",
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
    ],
  },
  ferreteria: {
    id: "ferreteria",
    label: "Ferretería / Tienda",
    shopName: "Ferretería El Constructor",
    welcome: "¡Hola! Bienvenido a Ferretería El Constructor 🛠️. ¿Qué materiales necesitas hoy?",
    quickPrompts: [
      "Cotizar 5 bultos de cemento",
      "Pedir envío a obra",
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
    welcome: "¡Hola! Bienvenido a Clínica Dental Sonrisa 🦷. ¿En qué podemos ayudarte?",
    quickPrompts: [
      "Precios de limpieza dental",
      "Agendar valoración",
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
