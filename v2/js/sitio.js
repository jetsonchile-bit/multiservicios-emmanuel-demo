/* Multiservicios Emmanuel · lógica del sitio (todas las páginas) */
{
/* =====================================================================
   CONFIGURACIÓN: lo único que hay que tocar para ponerlo en producción
   ===================================================================== */
const CONFIG = {
  whatsapp: "56977080686",                 // sin + ni espacios
  telefono: "+56 9 7708 0686",
  instagram: "https://www.instagram.com/mult.emmanuel/",
  // Adónde se envía cada solicitud (Google Apps Script o n8n). Vacío = solo WhatsApp.
  webhook_url: "",
  webhook_tipo: "apps_script",             // "apps_script" | "n8n"
  ga4_id: "",                              // ej: G-XXXXXXX
  meta_pixel_id: "",                       // ej: 1234567890
  tiempo_respuesta: "el mismo día hábil",  // lo que se promete al cliente
  redirigir_a_gracias: false,              // true = usa gracias.html (para medir conversiones por URL)
};

const D = window.CONTENIDO || { servicios: [], publicaciones: [], testimonios: [] };
const BASE = document.body.dataset.base || "";
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (id, cls = "icono") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const SERV = Object.fromEntries(D.servicios.map(s => [s.id, s]));
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const fecha = f => { const [a, m] = String(f || "").split("-"); return a && m ? `${MESES[+m - 1]} ${a}` : ""; };
const miles = n => Number(n || 0).toLocaleString("es-CL");

/* ---------- Medición: cada paso del embudo queda registrado ---------- */
window.dataLayer = window.dataLayer || [];
function track(evento, datos = {}) {
  window.dataLayer.push({ event: evento, ...datos, ts: Date.now() });
  if (window.gtag) gtag("event", evento, datos);
  const meta = { lead_enviado: "Lead", abrir_cotizador: "InitiateCheckout", click_whatsapp: "Contact", click_llamar: "Contact" };
  if (window.fbq && meta[evento]) fbq("track", meta[evento], datos);
}
if (CONFIG.ga4_id) {
  const s = document.createElement("script");
  s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4_id}`;
  document.head.appendChild(s);
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date()); gtag("config", CONFIG.ga4_id);
}
if (CONFIG.meta_pixel_id) {
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq("init", CONFIG.meta_pixel_id); fbq("track", "PageView");
}
const UTM = (() => {
  const p = new URLSearchParams(location.search), o = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "gclid", "fbclid"].forEach(k => { if (p.get(k)) o[k] = p.get(k); });
  try {
    if (Object.keys(o).length) { sessionStorage.setItem("mse_utm", JSON.stringify(o)); return o; }
    return JSON.parse(sessionStorage.getItem("mse_utm") || "{}");
  } catch { return o; }
})();
track("vista_pagina", { pagina: document.body.dataset.pagina || "" });

/* ---------- WhatsApp y teléfono ---------- */
const urlWa = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
document.addEventListener("click", e => {
  const wa = e.target.closest("[data-wa]");
  if (wa) {
    e.preventDefault();
    const servicio = SERV[wa.dataset.wa];
    const texto = servicio
      ? `Hola, vengo de su página web y quiero cotizar: ${servicio.nombre}.`
      : "Hola, vengo de su página web y quiero hacer una consulta.";
    track("click_whatsapp", { origen: wa.dataset.origen || "", servicio: wa.dataset.wa || "" });
    window.open(urlWa(texto), "_blank", "noopener");
  }
  const tel = e.target.closest("[data-tel]");
  if (tel) track("click_llamar", { origen: tel.dataset.tel });
  const ir = e.target.closest("[data-servicio-link]");
  if (ir) track("elegir_servicio", { servicio: ir.dataset.servicioLink });
});

/* ---------- Trabajos (se alimentan solos desde Instagram) ---------- */
const visor = $("#visor");
function abrirVideo(codigo, url) {
  if (!visor) return window.open(url, "_blank", "noopener");
  $("iframe", visor).src = `https://www.instagram.com/reel/${encodeURIComponent(codigo)}/embed`;
  $("[data-abrir-ig]", visor).href = url;
  visor.classList.add("abierto");
  $(".cerrar", visor).focus();
  track("ver_trabajo", { codigo });
}
function cerrarVideo() { if (visor) { visor.classList.remove("abierto"); $("iframe", visor).src = "about:blank"; } }
if (visor) {
  visor.addEventListener("click", e => { if (e.target === visor || e.target.closest(".cerrar")) cerrarVideo(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarVideo(); });
}
$$("[data-trabajos]").forEach(caja => {
  const filtro = caja.dataset.trabajos;
  const max = +caja.dataset.max || 99;
  const lista = D.publicaciones.filter(p => !filtro || (p.servicios || []).includes(filtro)).slice(0, max);
  const seccion = caja.closest("[data-seccion-trabajos]");
  if (!lista.length) { if (seccion) seccion.hidden = true; return; }
  caja.innerHTML = lista.map(p => {
    const sid = filtro || (p.servicios || [])[0];
    const s = SERV[sid] || {};
    const foto = p.portada ? `<img src="${esc(BASE + p.portada)}" alt="" loading="lazy">` : ico(`s-${sid}`, "pictograma");
    const vistas = p.reproducciones ? ` · ${miles(p.reproducciones)} reproducciones` : "";
    return `<button type="button" class="trabajo" data-codigo="${esc(p.shortcode)}" data-url="${esc(p.url)}">
      <span class="miniatura">${foto}<span class="play">${ico("i-play")}</span></span>
      <span><span class="etiqueta">${esc(s.etiqueta || "")}</span><h3>${esc(p.titulo)}</h3>
      <span class="meta">${esc(fecha(p.fecha))}${esc(vistas)}</span><br><span class="ver">Ver video ${ico("i-flecha")}</span></span>
    </button>`;
  }).join("");
  $$(".trabajo", caja).forEach(b => b.addEventListener("click", () => abrirVideo(b.dataset.codigo, b.dataset.url)));
});
$$("[data-opiniones]").forEach(caja => {
  const lista = D.testimonios || [];
  const seccion = caja.closest("[data-seccion-opiniones]");
  if (!lista.length) { if (seccion) seccion.hidden = true; return; }
  caja.innerHTML = lista.map(t => `<figure class="opinion"><blockquote>“${esc(t.texto)}”</blockquote>
    <figcaption>Comentario en Instagram · ${esc(fecha(t.fecha))}<br>Sobre: ${esc(t.publicacion)}</figcaption></figure>`).join("");
});

/* ---------- Cotizador (uno por página de servicio) ---------- */
const URGENCIAS = { urgente: "Urgente (esta semana)", mes: "Este mes", trimestre: "En 1 a 3 meses", cotizando: "Solo cotizando" };
$$("form[data-cotizador]").forEach(form => {
  const sid = form.dataset.cotizador;
  const s = SERV[sid] || { id: sid, nombre: form.dataset.nombre || sid };
  const pasos = $$("[data-paso]", form);
  const error = $(".error", form);
  let paso = 1, abierto = false;

  const mostrar = n => {
    paso = n;
    pasos.forEach(p => p.hidden = p.dataset.paso !== String(n));
    $(".paso-info span", form).textContent = n === "ok" ? "Solicitud enviada" : `Paso ${n} de 2`;
    $(".barra i", form).style.width = n === 1 ? "50%" : "100%";
    error.textContent = "";
    if (n !== 1) { form.scrollIntoView({ block: "start" }); track("paso_cotizador", { servicio: sid, paso: n }); }
  };
  form.addEventListener("focusin", () => { if (!abierto) { abierto = true; track("abrir_cotizador", { servicio: sid }); } });

  const valor = name => {
    const el = form.elements[name];
    if (!el) return "";
    if (el instanceof RadioNodeList) return el.value;
    return (el.value || "").trim();
  };
  const validar = () => {
    if (paso === 1) {
      const req = $$("[data-requerido]", form).find(el => !valor(el.name));
      if (req) return `Completa: ${req.dataset.etiqueta}.`;
      if (!valor("comuna")) return "Elige tu comuna.";
      if (!valor("urgencia")) return "Elige para cuándo lo necesitas.";
    } else {
      if (valor("nombre").length < 2) return "Escribe tu nombre.";
      if (valor("whatsapp").replace(/\D/g, "").length < 8) return "Revisa tu número de WhatsApp.";
      if (valor("email") && !/^\S+@\S+\.\S+$/.test(valor("email"))) return "Revisa tu correo.";
      if (!valor("tipo_cliente")) return "Cuéntanos si es para una casa, condominio, empresa u obra.";
      if (!form.elements.acepta.checked) return "Marca la casilla para que podamos contactarte.";
    }
    return "";
  };

  const construirLead = () => {
    const detalles = {}, etiquetas = {};
    let puntos = 0;
    const vistos = new Set();
    $$("[data-pregunta]", form).forEach(el => {
      if (vistos.has(el.name)) return;
      vistos.add(el.name);
      const v = valor(el.name);
      if (!v) return;
      const id = el.dataset.pregunta;
      detalles[id] = v; etiquetas[id] = el.dataset.etiqueta;
      if (el.dataset.pesoMayor && parseFloat(v) > +el.dataset.pesoMayor) puntos += +el.dataset.pesoPuntos;
      if (el.type === "date" && (new Date(v) - new Date()) / 864e5 <= 7) puntos += 10;
    });
    const lead = {
      id: "MSE-" + Date.now().toString(36).toUpperCase().slice(-6),
      fecha: new Date().toISOString(),
      tipo: "cotizacion",
      servicios: [sid], servicios_nombres: s.nombre,
      detalles, comentario: valor("comentario"),
      comuna: valor("comuna"), tipo_cliente: valor("tipo_cliente"), urgencia: valor("urgencia"),
      nombre: valor("nombre"), whatsapp: valor("whatsapp"), email: valor("email"),
      preferencia: valor("preferencia") || "WhatsApp",
      pagina: location.href.split("?")[0], ...UTM,
    };
    let pts = { urgente: 35, mes: 25, trimestre: 12, cotizando: 5 }[lead.urgencia] || 0;
    pts += { constructora: 25, empresa: 20, condominio: 15, particular: 8 }[lead.tipo_cliente] || 0;
    pts += puntos + (lead.email ? 4 : 0);
    lead.puntaje = Math.min(pts, 100);
    lead.temperatura = lead.puntaje >= 60 ? "caliente" : lead.puntaje >= 35 ? "tibio" : "frío";
    lead._etiquetas = etiquetas;
    return lead;
  };
  const textoWa = l => {
    const lineas = [`Hola Multiservicios Emmanuel, soy ${l.nombre}. Acabo de pedir una cotización en su página web (folio ${l.id}).`, "",
      `• Servicio: ${l.servicios_nombres}`, `• Comuna: ${l.comuna}`, `• Plazo: ${URGENCIAS[l.urgencia] || l.urgencia}`];
    Object.entries(l.detalles).forEach(([k, v]) => lineas.push(`• ${l._etiquetas[k] || k}: ${v}`));
    if (l.comentario) lineas.push(`• Nota: ${l.comentario}`);
    lineas.push("", "Les envío fotos del lugar a continuación.");
    return lineas.join("\n");
  };
  const enviarAlWebhook = async lead => {
    const { _etiquetas, ...limpio } = lead;
    try {
      const guardados = JSON.parse(localStorage.getItem("mse_leads") || "[]"); guardados.push(limpio);
      localStorage.setItem("mse_leads", JSON.stringify(guardados.slice(-50)));
    } catch {}
    if (!CONFIG.webhook_url) return;
    const plano = { ...limpio, servicios: limpio.servicios.join(","), detalles: JSON.stringify(limpio.detalles) };
    try {
      if (CONFIG.webhook_tipo === "n8n") await fetch(CONFIG.webhook_url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plano) });
      else await fetch(CONFIG.webhook_url, { method: "POST", mode: "no-cors", body: JSON.stringify(plano) });
    } catch (e) { console.warn("No se pudo enviar al registro; la solicitud igual sigue por WhatsApp.", e); }
  };

  form.addEventListener("click", e => {
    if (e.target.closest("[data-volver]")) mostrar(1);
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const err = validar();
    if (err) { error.textContent = err; return; }
    if (paso === 1) return mostrar(2);
    const boton = $("[data-paso='2'] button[type=submit]", form);
    boton.disabled = true; boton.textContent = "Enviando…";
    const lead = construirLead();
    await enviarAlWebhook(lead);
    track("lead_enviado", { id: lead.id, servicio: sid, temperatura: lead.temperatura, puntaje: lead.puntaje, value: lead.puntaje });
    const texto = textoWa(lead);
    if (CONFIG.redirigir_a_gracias) {
      location.href = BASE + "gracias.html?" + new URLSearchParams({ id: lead.id, n: lead.nombre.split(" ")[0], wa: texto });
      return;
    }
    const listo = $("[data-paso='ok']", form);
    listo.innerHTML = `<div class="listo">
      <div class="sello">${ico("i-check")}</div>
      <h2>Listo, ${esc(lead.nombre.split(" ")[0])}. Recibimos tu solicitud.</h2>
      <p class="folio">Folio ${esc(lead.id)}</p>
      <p>Te contactaremos ${esc(CONFIG.tiempo_respuesta)} por ${esc(lead.preferencia)}. Si nos envías fotos del lugar, la cotización sale más rápida y más precisa.</p>
      <a class="boton wa" href="${esc(urlWa(texto))}" target="_blank" rel="noopener" data-post-lead>${ico("i-wa")} Enviar fotos por WhatsApp</a>
    </div>`;
    $("[data-post-lead]", listo).addEventListener("click", () => track("click_whatsapp", { origen: "post_lead", servicio: sid }));
    boton.disabled = false; boton.textContent = "Enviar solicitud";
    mostrar("ok");
  });
  mostrar(1);
});

/* ---------- Página de gracias ---------- */
const gracias = $("[data-gracias]");
if (gracias) {
  const q = new URLSearchParams(location.search);
  if (q.get("n")) $("[data-nombre]", gracias).textContent = `, ${q.get("n")}`;
  if (q.get("id")) $("[data-folio]", gracias).textContent = `Folio ${q.get("id")}`;
  $("[data-tiempo]", gracias).textContent = CONFIG.tiempo_respuesta;
  const wa = $("[data-wa-gracias]", gracias);
  wa.href = urlWa(q.get("wa") || "Hola, acabo de pedir una cotización en su página web.");
  wa.addEventListener("click", () => track("click_whatsapp", { origen: "gracias" }));
  track("pagina_gracias", { id: q.get("id") || "" });
}
}
