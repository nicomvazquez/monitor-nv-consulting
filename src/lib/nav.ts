import { Bank, Calculator, ChartLineUp, CurrencyBtc, Globe, House, Newspaper, Table } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";

/**
 * Fuente única de la navegación del sitio: la usan tanto `MenuLateral` (menú
 * desplegable) como `Footer`, para que agregar o renombrar una sección no
 * implique acordarse de tocar los dos lugares (el footer quedó desactualizado
 * una vez justamente por eso).
 */
export interface Enlace {
  href: string;
  label: string;
  descripcion: string;
  Icono: Icon;
}

/** Inicio, Noticias y Macro van sueltos arriba de todo (no son parte de ninguna categoría). */
export const ENLACES_PRINCIPALES: Enlace[] = [
  { href: "/", label: "Inicio", descripcion: "Dólares, cripto, acciones y bonos en vivo", Icono: House },
  { href: "/resumen-del-dia", label: "Resumen del día", descripcion: "Cómo viene el día: dólares, acciones, bonos y cripto en un vistazo", Icono: ChartLineUp },
  { href: "/noticias", label: "Noticias", descripcion: "Lo más cubierto del día, curado", Icono: Newspaper },
  { href: "/macro", label: "Macro", descripcion: "Indicadores de Argentina y EE.UU., riesgo país y VIX", Icono: Bank },
];

/** El resto de las secciones, agrupadas por categoría. */
export const GRUPOS: { categoria: string; enlaces: Enlace[] }[] = [
  {
    categoria: "Acciones",
    enlaces: [
      { href: "/acciones-argentinas", label: "Acciones argentinas", descripcion: "Mapa de calor, Panel Líder y General, con fundamentals", Icono: Table },
      {
        href: "/acciones-internacionales",
        label: "Acciones internacionales",
        descripcion: "Mapa de calor del S&P 500 y CEDEARs, con fundamentals de la empresa original",
        Icono: Globe,
      },
    ],
  },
  {
    categoria: "Renta fija",
    enlaces: [
      { href: "/bonos", label: "Bonos", descripcion: "Soberanos y LECAPs, con curva de rendimientos", Icono: Table },
      { href: "/calculadora", label: "Calculadora", descripcion: "TIR, duration y cashflow por bono", Icono: Calculator },
    ],
  },
  {
    categoria: "Cripto",
    enlaces: [
      { href: "/tokenomics", label: "Radar Macro", descripcion: "Liquidez global, derivados y contexto AR", Icono: CurrencyBtc },
      { href: "/criptomonedas", label: "Criptomonedas", descripcion: "Screener de las 30 más importantes, con precio en vivo", Icono: Table },
    ],
  },
];
