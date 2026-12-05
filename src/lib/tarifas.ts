/** Tarifas del Plan Empresa: tramos por cantidad de usuarios, en US$ por usuario por mes (las carga el administrador). */
export interface Tramo { hasta: number | null; usd: number }

export const TARIFAS_INICIALES: Tramo[] = [{ hasta: 10, usd: 5 }, { hasta: 25, usd: 4.5 }, { hasta: 50, usd: 4 }, { hasta: null, usd: 3.5 }];

/** El tramo que corresponde a n usuarios (todos los usuarios pagan el precio de ese tramo) */
export function tramoDe(n: number, t: Tramo[]): Tramo {
  return t.find((x) => x.hasta == null || n <= x.hasta) ?? t[t.length - 1];
}

/** Precio de la empresa por mes, trimestre y año (el año con descuento) */
export function precioEmpresa(n: number, t: Tramo[], descuentoAnual: number) {
  const tr = tramoDe(Math.max(1, n), t);
  const mes = Math.max(1, n) * tr.usd;
  return { tramo: tr, mes, trimestre: mes * 3, anio: mes * 12 * (1 - descuentoAnual / 100) };
}

export const usd = (v: number) => `US$ ${v.toLocaleString("es-AR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** «1 a 10 usuarios», «11 a 25», «más de 50» */
export function rangoTramo(t: Tramo[], i: number) {
  const desde = i === 0 ? 1 : (t[i - 1].hasta ?? 0) + 1;
  return t[i].hasta == null ? `${desde} o más usuarios` : desde === t[i].hasta ? `${desde} usuario${desde > 1 ? "s" : ""}` : `${desde} a ${t[i].hasta} usuarios`;
}
