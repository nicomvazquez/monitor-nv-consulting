"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/** Prefijo + clave propia por lista: así cada watchlist (acciones argentinas, cripto, etc.) guarda su propio set sin pisarse entre sí. */
function claveStorage(lista: string): string {
  return `monitor:favoritas:${lista}`;
}

/**
 * Cachea el array ya parseado por lista, junto con el string crudo del que
 * salió: `useSyncExternalStore` exige que `getSnapshot` devuelva la MISMA
 * referencia mientras el valor no cambió (lo compara con `Object.is`) — sin
 * este cache, cada llamada a `JSON.parse` arma un array nuevo y React entra
 * en un loop infinito pensando que el storage cambió en cada render.
 */
const cache = new Map<string, { crudo: string | null; valor: string[] }>();

function leer(lista: string): string[] {
  const clave = claveStorage(lista);
  let crudo: string | null;
  try {
    crudo = window.localStorage.getItem(clave);
  } catch {
    crudo = null;
  }

  const cacheado = cache.get(lista);
  if (cacheado && cacheado.crudo === crudo) return cacheado.valor;

  let valor: string[];
  try {
    valor = crudo ? (JSON.parse(crudo) as string[]) : [];
  } catch {
    valor = [];
  }
  cache.set(lista, { crudo, valor });
  return valor;
}

const SNAPSHOT_SERVIDOR: string[] = [];
const listeners = new Set<() => void>();

function suscribir(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function notificarEnEstaPestania() {
  listeners.forEach((listener) => listener());
}

/**
 * Favoritos/watchlist persistidos en `localStorage`, por nombre de lista.
 * Vía `useSyncExternalStore` (no `useEffect`+`setState`): es la forma que
 * React recomienda para suscribirse a un storage externo mutable — evita el
 * doble render de "arranca vacío, después del mount leo el storage real" y,
 * durante el hydrate, usa el snapshot de servidor (siempre vacío, no hay
 * `localStorage` ahí) para que no haya mismatch con el HTML del servidor.
 * El evento nativo `storage` solo avisa a OTRAS pestañas — `alternar` llama
 * a `notificarEnEstaPestania()` para que la pestaña que hizo el cambio
 * también vuelva a renderizar.
 */
export function useFavoritos(lista: string) {
  const getSnapshot = useCallback(() => leer(lista), [lista]);
  const getServerSnapshot = useCallback(() => SNAPSHOT_SERVIDOR, []);
  const favoritosArray = useSyncExternalStore(suscribir, getSnapshot, getServerSnapshot);
  const favoritos = useMemo(() => new Set(favoritosArray), [favoritosArray]);

  const alternar = useCallback(
    (simbolo: string) => {
      const actuales = new Set(leer(lista));
      if (actuales.has(simbolo)) actuales.delete(simbolo);
      else actuales.add(simbolo);
      window.localStorage.setItem(claveStorage(lista), JSON.stringify([...actuales]));
      notificarEnEstaPestania();
    },
    [lista],
  );

  const esFavorito = useCallback((simbolo: string) => favoritos.has(simbolo), [favoritos]);

  return { favoritos, esFavorito, alternar };
}
