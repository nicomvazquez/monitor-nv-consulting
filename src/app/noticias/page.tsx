import type { Metadata } from "next";
import { FeedNoticiasController } from "@/components/noticias/FeedNoticiasController";
import { getFeedNoticias, type FeedNoticias } from "@/lib/noticias/datos";

export const metadata: Metadata = {
  title: "Noticias",
  description: "Noticias de mercados, economía, finanzas y cripto de la última semana, con filtros por tema, medio y cobertura.",
};

async function fetchDatos(): Promise<{ datos: FeedNoticias | null; error: string | null }> {
  try {
    return { datos: await getFeedNoticias(), error: null };
  } catch (cause) {
    console.error("[noticias-pagina]", cause);
    return { datos: null, error: "No se pudieron cargar las noticias. Probá recargar la página en unos minutos." };
  }
}

export default async function NoticiasPage() {
  const { datos, error } = await fetchDatos();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Noticias del mercado</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Fuente: Google Noticias. El número de medios indica cuántos publican el mismo hecho.</p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 max-sm:px-2.5 max-sm:py-2">
          {error}
        </p>
      )}

      {datos && datos.grupos.length === 0 && <p className="text-sm text-muted-foreground">No hay noticias recientes para mostrar.</p>}

      {datos && datos.grupos.length > 0 && <FeedNoticiasController datos={datos} />}
    </main>
  );
}
