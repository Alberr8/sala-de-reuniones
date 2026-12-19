import { SEATS, type Lang, type Room } from "./types";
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

type SeedPerson = { name: string; role: string; present: boolean; lines: string[] };

const SEED_TEXT: Record<Lang, { base: string; description: string; carry: string[]; people: SeedPerson[] }> = {
  es: {
    base: "Daily lanzamiento Navidad",
    description: "Sincronización diaria del lanzamiento entre automatización (SFMC), creatividad, datos y calidad: qué está hecho, qué toca hoy y qué bloquea.",
    carry: ["Lucía: enviar el HTML final del email de lanzamiento (pendiente desde ayer)", "Validar con legal el texto de envío gratuito"],
    people: [
      { name: "Alberto", role: "SFMC / automatizaciones", present: true, lines: [
        "Hecho ayer: Journey de lanzamiento montado en Journey Builder, con entrada por la Data Extension Clientes_Activos.",
        "Hecho ayer: segmento de compradores 2025 refrescado, 96.000 contactos.",
        "Hoy: envío de prueba a la lista seed de 12 direcciones y revisión en Litmus en cuanto llegue el HTML.",
        "Hoy: dejar programado el recordatorio del 18/12.",
        "Bloqueo: sin el HTML final no puedo hacer QA; necesito 3 días laborables antes del primer envío."] },
      { name: "Lucía", role: "Diseño y contenido", present: false, lines: [
        "Hecho ayer: banner principal terminado, versión animada (GIF de 900 KB) y estática de respaldo.",
        "Hecho ayer: el cliente eligió el asunto 'Tus regalos, a tiempo y sin estrés 🎁'.",
        "Hoy: entregar el HTML final del email de lanzamiento antes de las 13:00.",
        "Hoy: primeras ideas del email de 'gracias' del 27/12.",
        "Bloqueo: legal todavía no ha validado el texto de envío gratuito; sin eso el HTML lleva un texto provisional."] },
      { name: "Marta", role: "Datos y segmentación", present: false, lines: [
        "Hecho ayer: auditoría de la Data Extension Clientes_Activos, 1.800 duplicados eliminados.",
        "Hecho ayer: informe de aperturas de la campaña anterior: 31 % de apertura, 4,2 % de clics.",
        "Hoy: preparar el grupo de control del 10 % para medir el lanzamiento.",
        "Hoy: revisar con Alberto que el segmento de compradores 2025 excluye las bajas de noviembre.",
        "Bloqueo: falta el permiso de lectura a la tabla de bajas del CRM; lo tiene que dar sistemas."] },
      { name: "Javier", role: "Calidad y producción", present: false, lines: [
        "Hecho ayer: checklist de QA del lanzamiento preparada (enlaces, textos legales, modo oscuro, versión móvil).",
        "Hecho ayer: pruebas de la plantilla en Outlook, Gmail y Apple Mail sin errores.",
        "Hoy: pasar la checklist al HTML final en cuanto lo entregue Lucía.",
        "Hoy: confirmar la ventana de envío del 18/12 con el cliente.",
        "Bloqueo: ninguno por ahora; depende del HTML final."] },
    ],
  },
  en: {
    base: "Christmas launch daily",
    description: "Daily launch sync across automation (SFMC), creative, data and QA: what is done, what is on today and what is blocking.",
    carry: ["Lucía: send the final HTML of the launch email (open since yesterday)", "Get legal sign-off on the free-shipping copy"],
    people: [
      { name: "Alberto", role: "SFMC / automation", present: true, lines: [
        "Done yesterday: launch journey built in Journey Builder, entering from the Active_Customers data extension.",
        "Done yesterday: 2025 buyers segment refreshed, 96,000 contacts.",
        "Today: test send to the 12-address seed list and a Litmus check as soon as the HTML arrives.",
        "Today: schedule the 18/12 reminder.",
        "Blocker: without the final HTML I cannot do QA; I need 3 working days before the first send."] },
      { name: "Lucía", role: "Design and content", present: false, lines: [
        "Done yesterday: main banner finished, animated version (900 KB GIF) and a static fallback.",
        "Done yesterday: the client picked the subject line 'Your gifts, on time and stress-free 🎁'.",
        "Today: deliver the final HTML of the launch email before 13:00.",
        "Today: first ideas for the 27/12 'thank you' email.",
        "Blocker: legal has not yet approved the free-shipping copy; until then the HTML carries placeholder text."] },
      { name: "Marta", role: "Data and segmentation", present: false, lines: [
        "Done yesterday: audit of the Active_Customers data extension, 1,800 duplicates removed.",
        "Done yesterday: open report for the previous campaign: 31% open rate, 4.2% click rate.",
        "Today: set up the 10% control group to measure the launch.",
        "Today: check with Alberto that the 2025 buyers segment excludes November's unsubscribes.",
        "Blocker: read access to the CRM unsubscribe table is missing; IT has to grant it."] },
      { name: "Javier", role: "QA and production", present: false, lines: [
        "Done yesterday: launch QA checklist ready (links, legal copy, dark mode, mobile version).",
        "Done yesterday: template tested in Outlook, Gmail and Apple Mail with no errors.",
        "Today: run the checklist on the final HTML as soon as Lucía delivers it.",
        "Today: confirm the 18/12 send window with the client.",
        "Blocker: none for now; depends on the final HTML."] },
    ],
  },
};

/** Example daily for showing the format: four teams, items carried over from yesterday. Invented data. */
export function seedDaily(id: string, date = new Date(), lang: Lang = "es"): Room {
  const now = date.toISOString();
  const x = SEED_TEXT[lang];
  const claude = (name: string) => (lang === "en" ? `${name}'s Claude` : `Claude de ${name}`);
  return {
    id,
    title: dailyTitle(x.base, lang, date),
    description: x.description,
    format: "daily",
    carryOver: {
      fromRoomId: "",
      fromTitle: dailyTitle(x.base, lang, new Date(date.getTime() - 86_400_000)),
      items: x.carry,
    },
    agenda: [...DAILY_AGENDA[lang]],
    participants: x.people.map((p, i) => ({
      seat: SEATS[i],
      humanName: p.name,
      humanPresent: p.present,
      claudeName: claude(p.name),
      claudeRole: p.role,
      contextText: p.lines.join("\n"),
      files: [],
    })),
    status: "not_started",
    lang,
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
