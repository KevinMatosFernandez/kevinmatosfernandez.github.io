// Guarda solo los archivos del propio panel (pantalla, letra, iconos) para que abra rápido y aunque falle internet.
// Nunca guarda respuestas del servidor: ventas, avisos y sesión van a otra dirección y ni pasan por aquí.
const CAJA = "diez67-pruebas-1", MAXIMO = 90;
// Al instalarse guarda ya la pantalla, para que abra sin internet desde la primera visita. Si no puede, no importa: se guarda al usarla.
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil((async () => {
  const inicio = new URL("./", self.registration.scope).href, r = await fetch(inicio, { cache: "no-cache" }); if (!r.ok) return;
  const c = await caches.open(CAJA), piezas = [...(await r.clone().text()).matchAll(/(?:src|href)="(?:\.?\/)?(assets\/[\w.-]+)"/g)].map(x => inicio + x[1]);
  await c.addAll(piezas); await c.put(inicio, r);
})().catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("diez67-pruebas-") && k !== CAJA) await caches.delete(k); await self.clients.claim(); })()));
async function guardar(clave, r) { if (!r.ok || r.type !== "basic") return; const c = await caches.open(CAJA); await c.put(clave, r); const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - MAXIMO))) if (!x.url.endsWith("/")) await c.delete(x); }
async function pagina(e) {
  const inicio = new URL("./", self.registration.scope).href;
  try {
    const r = await fetch(inicio, { cache: "no-cache", signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw Error(); e.waitUntil(guardar(inicio, r.clone())); return r;
  } catch { return (await caches.match(inicio)) ?? Response.error(); }
}
async function archivo(e) { const g = await caches.match(e.request); if (g) return g; const r = await fetch(e.request); e.waitUntil(guardar(e.request, r.clone())); return r; }
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), base = new URL("./", self.registration.scope).pathname;
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") { if (u.pathname === base || u.pathname === base + "index.html") e.respondWith(pagina(e)); }
  else if (u.pathname.startsWith(base + "assets/")) e.respondWith(archivo(e));
});
// El aviso llega vacío. El texto es siempre el mismo: en la pantalla bloqueada no sale nada del negocio.
self.addEventListener("push", e => e.waitUntil(self.registration.showNotification("DIEZ67 Pruebas", { body: "Hay algo que espera tu respuesta", tag: "decidir", renotify: true, icon: "./icono-192.png", badge: "./insignia-96.png", lang: "es" })));
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil((async () => {
  // El panel de pruebas y el real viven en la misma dirección: solo vale una ventana de este.
  const v = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(c => c.url.startsWith(self.registration.scope));
  if (v) { v.postMessage({ ir: "decidir" }); try { await v.focus(); return; } catch { /* se abre otra */ } }
  await self.clients.openWindow("./?ir=decidir");
})()); });
