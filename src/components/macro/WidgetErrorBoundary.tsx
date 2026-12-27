"use client";

import { Component, type ReactNode } from "react";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

/**
 * Los error boundaries de React solo se pueden escribir como clase. Uno por
 * widget (no uno solo para todo el panel) para que un fallo de render en,
 * por ejemplo, el anillo de pobreza no tire abajo el resto de las columnas.
 */
export class WidgetErrorBoundary extends Component<{ nombre: string; children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[macro:widget:${this.props.nombre}]`, error);
  }

  render() {
    if (this.state.fallo) {
      return <ErrorMessage>No se pudo mostrar &quot;{this.props.nombre}&quot;.</ErrorMessage>;
    }
    return this.props.children;
  }
}
