"use client";

import { Fragment, useState } from "react";
import type { ReactNode } from "react";

/** Mismo patrón de pastillas que el selector de panel en `TablaAccionesCompleta` — acá sin ruta propia: ambas vistas ya se pidieron server-side, el toggle solo decide cuál mostrar. */
export function MacroTabs({ local, internacional }: { local: ReactNode; internacional: ReactNode }) {
  const [vista, setVista] = useState<"local" | "internacional">("local");

  return (
    <div className="flex flex-col gap-3">
      <div className="inline-flex w-fit gap-1 rounded-xl border border-border bg-card/40 p-1">
        <button
          type="button"
          onClick={() => setVista("local")}
          className={
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors " +
            (vista === "local" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground")
          }
        >
          Local
        </button>
        <button
          type="button"
          onClick={() => setVista("internacional")}
          className={
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors " +
            (vista === "internacional" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground")
          }
        >
          Internacional
        </button>
      </div>

      <Fragment key={vista}>{vista === "local" ? local : internacional}</Fragment>
    </div>
  );
}
