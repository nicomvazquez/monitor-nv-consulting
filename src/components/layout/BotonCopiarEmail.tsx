"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react/dist/ssr";

export function BotonCopiarEmail({ email }: { email: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sin permiso de portapapeles (poco común): el email sigue visible y seleccionable a mano, no hace falta avisar nada.
    }
  };

  return (
    <button
      type="button"
      onClick={copiar}
      className="group flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {email}
      {copiado ? (
        <span className="flex items-center gap-1 text-[0.7rem] text-emerald-400">
          <Check size={13} weight="bold" aria-hidden="true" />
          Copiado
        </span>
      ) : (
        <Copy size={13} weight="regular" className="text-muted-foreground/50 group-hover:text-accent" aria-hidden="true" />
      )}
    </button>
  );
}
