// Retira el guardado del panel viejo que vivía en esta dirección: borra lo suyo, se da de baja y deja pasar todo.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("diez67-direccion-")) await caches.delete(k);
  await self.registration.unregister();
  for (const v of await self.clients.matchAll({ type: "window" })) if (new URL(v.url).pathname === "/") await v.navigate("/market/").catch(() => {});
})()));
