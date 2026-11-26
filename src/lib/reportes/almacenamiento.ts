import { get, put } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const usaBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Una clave por fecha de cierre y por "variante" de reporte: el reporte
 * "del día" es el que corresponde al último cierre, sin listar nada.
 * `prefijo` separa el reporte público del privado (ver `reportePrivado.ts`)
 * sin que compartan archivo ni se pisen entre sí.
 */
function nombreArchivo(fechaCierre: Date, prefijo: string): string {
  return `${prefijo}-${fechaCierre.toISOString().slice(0, 10)}.pdf`;
}

// Sin token de Blob (desarrollo local), se guarda en disco. En Vercel el
// disco solo es escribible en el directorio temporal, que no es persistente:
// ahí funciona como cache de la instancia, pero lo que garantiza que el
// reporte quede guardado es el Blob.
function directorioLocal(): string {
  return process.env.VERCEL ? path.join(tmpdir(), "reportes") : path.join(process.cwd(), ".reportes");
}

async function leer(fechaCierre: Date, prefijo: string): Promise<Buffer | null> {
  const nombre = nombreArchivo(fechaCierre, prefijo);

  if (usaBlob()) {
    const resultado = await get(`reportes/${nombre}`, { access: "private", useCache: false });
    if (!resultado || resultado.statusCode !== 200) return null;
    return Buffer.from(await new Response(resultado.stream).arrayBuffer());
  }

  try {
    return await readFile(path.join(directorioLocal(), nombre));
  } catch {
    return null;
  }
}

async function guardar(fechaCierre: Date, prefijo: string, pdf: Buffer): Promise<void> {
  const nombre = nombreArchivo(fechaCierre, prefijo);

  if (usaBlob()) {
    await put(`reportes/${nombre}`, pdf, {
      access: "private",
      contentType: "application/pdf",
      allowOverwrite: true,
      addRandomSuffix: false,
    });
    return;
  }

  await mkdir(directorioLocal(), { recursive: true });
  await writeFile(path.join(directorioLocal(), nombre), pdf);
}

export const leerReporte = (fechaCierre: Date) => leer(fechaCierre, "reporte-cierre");
export const guardarReporte = (fechaCierre: Date, pdf: Buffer) => guardar(fechaCierre, "reporte-cierre", pdf);

/** Mismo mecanismo que el reporte público, con su propio archivo (ver `reportePrivado.ts`). */
export const leerReportePrivado = (fechaCierre: Date) => leer(fechaCierre, "reporte-privado");
export const guardarReportePrivado = (fechaCierre: Date, pdf: Buffer) => guardar(fechaCierre, "reporte-privado", pdf);
