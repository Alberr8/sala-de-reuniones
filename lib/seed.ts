import type { Room } from "./types";
import { DAILY_AGENDA, dailyTitle } from "./daily";

/** Example room so the app is usable on first launch. All data is invented. */
export function seedRoom(id: string): Room {
  const now = new Date().toISOString();
  return {
    id,
    title: "Lanzamiento campaña Navidad",
    description:
      "Preparar el envío de la campaña de Navidad: público, calendario, piezas creativas y pruebas antes de salir.",
    agenda: [
      "Público objetivo y segmentación",
      "Calendario de envíos y automatizaciones",
      "Piezas creativas y asunto del email",
      "Pruebas, QA y criterio de salida",
    ],
    participants: [
      {
        seat: "A",
        humanName: "Alberto",
        humanPresent: true,
        claudeName: "Claude de Alberto",
        claudeRole: "SFMC / automatizaciones",
        contextText: [
          "Proyecto: envíos de email marketing en Salesforce Marketing Cloud (SFMC).",
          "- Data Extension maestra: Clientes_Activos (412.000 registros, 38% abrió algo en los últimos 90 días).",
          "- Segmento 'compradores 2025' ya existe: 96.000 contactos.",
          "- Journey Builder: la entrada por Data Extension se refresca cada noche a las 02:00 (hora de Madrid).",
          "- Límite operativo: no más de 2 envíos masivos por semana a la misma persona (regla de frecuencia).",
          "- El dominio de envío tiene buena reputación; los volúmenes por encima de 150.000/hora han dado retrasos en otras campañas.",
          "- QA habitual: envío de prueba a lista seed de 12 direcciones + revisión en Litmus.",
          "- Plazo técnico: necesito el HTML final 3 días laborables antes del primer envío.",
        ].join("\n"),
        files: [],
      },
      {
        seat: "B",
        humanName: "Lucía",
        humanPresent: false,
        claudeName: "Claude de Lucía",
        claudeRole: "Diseño y contenido",
        contextText: [
          "Proyecto: creatividades y textos de la campaña de Navidad.",
          "- Concepto creativo aprobado: 'Regalos que llegan a tiempo'. Tono cálido, cercano, sin urgencia agresiva.",
          "- Piezas: email de lanzamiento (12/12), recordatorio de última fecha de entrega (18/12) y email de 'gracias' (27/12).",
          "- Tengo 3 propuestas de asunto para el lanzamiento; la favorita del cliente es 'Tus regalos, a tiempo y sin estrés 🎁'.",
          "- El banner principal tiene una versión animada (GIF de 900 KB) y una estática de respaldo.",
          "- Branding: rojo #C0392B y crema #F6EFE4; tipografía de marca no disponible en email, usamos Georgia de respaldo.",
          "- Pendiente: textos legales de envío gratuito (los revisa el equipo legal el 9/12).",
          "- No conozco el tamaño de los segmentos ni las reglas de frecuencia del CRM.",
        ].join("\n"),
        files: [],
      },
    ],
    status: "not_started",
    lang: "es",
    currentIndex: 0,
    turnInPoint: 0,
    messages: [],
    minutes: [],
    activity: { kind: "idle" },
    pendingAction: null,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Example daily for showing the format: two teams, one item carried over from yesterday. Invented data. */
export function seedDaily(id: string, date = new Date()): Room {
  const now = date.toISOString();
  return {
    id,
    title: dailyTitle("Daily lanzamiento Navidad", "es", date),
    description: "Sincronización diaria del lanzamiento entre automatización (SFMC), creatividad, datos y calidad: qué está hecho, qué toca hoy y qué bloquea.",
    format: "daily",
    carryOver: {
      fromRoomId: "",
      fromTitle: dailyTitle("Daily lanzamiento Navidad", "es", new Date(date.getTime() - 86_400_000)),
      items: ["Lucía: enviar el HTML final del email de lanzamiento (pendiente desde ayer)", "Validar con legal el texto de envío gratuito"],
    },
    agenda: [...DAILY_AGENDA.es],
    participants: [
      {
        seat: "A",
        humanName: "Alberto",
        humanPresent: true,
        claudeName: "Claude de Alberto",
        claudeRole: "SFMC / automatizaciones",
        contextText: [
          "Hecho ayer: Journey de lanzamiento montado en Journey Builder, con entrada por la Data Extension Clientes_Activos.",
          "Hecho ayer: segmento de compradores 2025 refrescado, 96.000 contactos.",
          "Hoy: envío de prueba a la lista seed de 12 direcciones y revisión en Litmus en cuanto llegue el HTML.",
          "Hoy: dejar programado el recordatorio del 18/12.",
          "Bloqueo: sin el HTML final no puedo hacer QA; necesito 3 días laborables antes del primer envío.",
        ].join("\n"),
        files: [],
      },
      {
        seat: "B",
        humanName: "Lucía",
        humanPresent: false,
        claudeName: "Claude de Lucía",
        claudeRole: "Diseño y contenido",
        contextText: [
          "Hecho ayer: banner principal terminado, versión animada (GIF de 900 KB) y estática de respaldo.",
          "Hecho ayer: el cliente eligió el asunto 'Tus regalos, a tiempo y sin estrés 🎁'.",
          "Hoy: entregar el HTML final del email de lanzamiento antes de las 13:00.",
          "Hoy: primeras ideas del email de 'gracias' del 27/12.",
          "Bloqueo: legal todavía no ha validado el texto de envío gratuito; sin eso el HTML lleva un texto provisional.",
        ].join("\n"),
        files: [],
      },
      {
        seat: "C",
        humanName: "Marta",
        humanPresent: false,
        claudeName: "Claude de Marta",
        claudeRole: "Datos y segmentación",
        contextText: [
          "Hecho ayer: auditoría de la Data Extension Clientes_Activos, 1.800 duplicados eliminados.",
          "Hecho ayer: informe de aperturas de la campaña anterior: 31 % de apertura, 4,2 % de clics.",
          "Hoy: preparar el grupo de control del 10 % para medir el lanzamiento.",
          "Hoy: revisar con Alberto que el segmento de compradores 2025 excluye las bajas de noviembre.",
          "Bloqueo: falta el permiso de lectura a la tabla de bajas del CRM; lo tiene que dar sistemas.",
        ].join("\n"),
        files: [],
      },
      {
        seat: "D",
        humanName: "Javier",
        humanPresent: false,
        claudeName: "Claude de Javier",
        claudeRole: "Calidad y producción",
        contextText: [
          "Hecho ayer: checklist de QA del lanzamiento preparada (enlaces, textos legales, modo oscuro, versión móvil).",
          "Hecho ayer: pruebas de la plantilla en Outlook, Gmail y Apple Mail sin errores.",
          "Hoy: pasar la checklist al HTML final en cuanto lo entregue Lucía.",
          "Hoy: confirmar la ventana de envío del 18/12 con el cliente.",
          "Bloqueo: ninguno por ahora; depende del HTML final.",
        ].join("\n"),
        files: [],
      },
    ],
    status: "not_started",
    lang: "es",
    currentIndex: 0,
    turnInPoint: 0,
    messages: [],
    minutes: [],
    activity: { kind: "idle" },
    pendingAction: null,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
}
