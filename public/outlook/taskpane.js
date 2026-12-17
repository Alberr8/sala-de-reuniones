/* Panel del complemento de Outlook «Reunión con Claude». Office.js, sin dependencias. */
(function () {
  const $ = (id) => document.getElementById(id);
  const ROOM_LINK = /https?:\/\/[^\s<>"']+\/rooms\/[a-z0-9]{8}/i;
  const KEY = "sala:clave";

  function show(id) {
    for (const s of ["loading", "outside", "compose", "read"]) $(s).hidden = s !== id;
  }

  function fmt(d) {
    if (!d) return "";
    return new Date(d).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  }

  /** item.x.getAsync(...) as a promise; null if Outlook refuses. */
  function get(obj, ...args) {
    return new Promise((resolve) => {
      if (!obj || typeof obj.getAsync !== "function") return resolve(null);
      obj.getAsync(...args, (r) => resolve(r.status === Office.AsyncResultStatus.Succeeded ? r.value : null));
    });
  }

  function bodyText(item) {
    return get(item.body, Office.CoercionType.Text).then((t) => t || "");
  }

  function setLink(a, url) {
    a.href = url;
    a.onclick = (e) => {
      // Outlook desktop opens the system browser; elsewhere the link opens normally.
      if (Office.context.ui && typeof Office.context.ui.openBrowserWindow === "function") {
        e.preventDefault();
        Office.context.ui.openBrowserWindow(url);
      }
    };
  }

  /** Same names the room will use: "Riesgo, Alberto" → "Alberto Riesgo", "marta.gil@x.com" → "Marta Gil". */
  function niceName(name, email) {
    let n = (name || "").replace(/\s*\(.*?\)\s*/g, " ").trim();
    if (!n && email) n = email.split("@")[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
    const m = n.match(/^([^,]+),\s*(.+)$/);
    return m ? `${m[2]} ${m[1]}` : n;
  }

  function savedKey() {
    try { return localStorage.getItem(KEY) || ""; } catch { return ""; }
  }

  async function compose(item) {
    show("compose");
    const [subject, start, end, required, optional, text] = await Promise.all([
      get(item.subject), get(item.start), get(item.end), get(item.requiredAttendees), get(item.optionalAttendees), bodyText(item),
    ]);
    const organizer = (Office.context.mailbox.userProfile && Office.context.mailbox.userProfile.displayName) || "";
    const attendees = [...(required || []), ...(optional || [])].map((a) => ({ name: a.displayName || "", email: a.emailAddress || "" }));
    $("subject").textContent = subject || "(sin asunto)";
    $("when").textContent = fmt(start);

    const names = [...new Set([niceName(organizer), ...attendees.map((a) => niceName(a.name, a.email))].filter(Boolean))];
    $("people").replaceChildren(...names.slice(0, 6).map((n) => Object.assign(document.createElement("span"), { textContent: n })));
    $("peopleNote").textContent = names.length > 6
      ? `Una sala admite 6 personas: entran las 6 primeras (${names.length} en la convocatoria).`
      : names.length < 2 ? "Añade a los invitados a la reunión antes de crear la sala." : "";

    const existing = text.match(ROOM_LINK);
    if (existing) {
      $("already").hidden = false;
      setLink($("alreadyLink"), existing[0]);
    }

    const status = await fetch("/outlook/status").then((r) => r.json()).catch(() => ({ keyRequired: false }));
    if (status.keyRequired) {
      $("keyBox").hidden = false;
      $("key").value = savedKey();
    }

    $("form").onsubmit = async (e) => {
      e.preventDefault();
      $("error").textContent = "";
      const btn = $("create");
      btn.disabled = true;
      btn.textContent = "Creando la sala…";
      try {
        const key = $("key").value.trim();
        const minutes = start && end ? Math.round((new Date(end) - new Date(start)) / 60000) : null;
        const res = await fetch("/api/outlook/room", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(key ? { "x-sala-clave": key } : {}) },
          body: JSON.stringify({
            title: subject,
            body: text,
            start: start ? new Date(start).toISOString() : null,
            minutes,
            organizer,
            attendees,
            format: new FormData($("form")).get("format"),
            lang: (Office.context.displayLanguage || "es").toLowerCase().startsWith("en") ? "en" : "es",
          }),
        });
        if (res.status === 401) throw new Error("Clave de acceso incorrecta.");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "No se pudo crear la sala.");
        try { if (key) localStorage.setItem(KEY, key); } catch { /* sin almacenamiento: se pedirá otra vez */ }
        await addLink(item, data.url);
        $("form").hidden = true;
        $("already").hidden = true;
        $("done").hidden = false;
        setLink($("doneLink"), data.url);
      } catch (err) {
        $("error").textContent = err.message || String(err);
      } finally {
        btn.disabled = false;
        btn.textContent = "Crear sala y añadir el enlace";
      }
    };
  }

  /** Puts the room link at the top of the invitation, as HTML when the body is HTML. */
  function addLink(item, url) {
    return new Promise((resolve, reject) => {
      item.body.getTypeAsync((t) => {
        const html = t.status === Office.AsyncResultStatus.Succeeded && t.value === Office.CoercionType.Html;
        const content = html
          ? `<p style="font-family:Segoe UI,sans-serif"><b>🤖 Reunión con Claude</b><br>Entrar en la sala: <a href="${url}">${url}</a><br><span style="color:#6b6159">Antes de la reunión, cada persona prepara en la sala el contexto de su Claude.</span></p><hr>`
          : `🤖 Reunión con Claude\nEntrar en la sala: ${url}\nAntes de la reunión, cada persona prepara en la sala el contexto de su Claude.\n\n`;
        item.body.prependAsync(content, { coercionType: html ? Office.CoercionType.Html : Office.CoercionType.Text }, (r) =>
          r.status === Office.AsyncResultStatus.Succeeded ? resolve() : reject(new Error("La sala está creada, pero Outlook no dejó añadir el enlace: " + url)),
        );
      });
    });
  }

  async function read(item) {
    show("read");
    $("h").textContent = "Sala de Claude";
    $("rSubject").textContent = item.subject || "";
    $("rWhen").textContent = fmt(item.start);
    const text = await bodyText(item);
    const link = text.match(ROOM_LINK);
    $("rFound").hidden = !link;
    $("rNone").hidden = !!link;
    if (link) setLink($("rLink"), link[0]);
  }

  function start() {
    const item = Office.context && Office.context.mailbox && Office.context.mailbox.item;
    if (!item) return show("outside");
    // In compose mode the fields are objects with getAsync; in read mode they are plain values.
    if (typeof item.subject === "object" && item.subject && typeof item.subject.getAsync === "function") compose(item);
    else read(item);
  }

  if (typeof Office === "undefined") show("outside");
  else Office.onReady(start);
  // Outside Outlook, onReady can take a while: never leave the panel on "loading".
  setTimeout(() => {
    const inOutlook = typeof Office !== "undefined" && Office.context && Office.context.mailbox;
    if (!$("loading").hidden && !inOutlook) show("outside");
  }, 4000);
})();
