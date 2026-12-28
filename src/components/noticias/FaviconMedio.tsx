"use client";

import { useState } from "react";
import { Newspaper } from "@phosphor-icons/react/dist/ssr";

/**
 * Favicon real del medio (no un ícono inventado): se pide al servicio público de favicons de
 * Google a partir del dominio real que trajo el RSS (`<source url>`). Si no hay dominio, o si la
 * imagen falla, cae a un ícono neutro — nunca a la inicial gigante de color que se reemplaza en
 * este rediseño.
 */
export function FaviconMedio({ dominio, tamanio = 16 }: { dominio?: string; tamanio?: number }) {
  const [fallo, setFallo] = useState(false);

  if (!dominio || fallo) {
    return <Newspaper size={tamanio} weight="regular" className="flex-none text-muted-foreground/50" aria-hidden="true" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- favicon externo chico, no amerita el pipeline de next/image
    <img
      src={`https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(dominio)}`}
      alt=""
      width={tamanio}
      height={tamanio}
      className="flex-none rounded-sm"
      onError={() => setFallo(true)}
    />
  );
}
