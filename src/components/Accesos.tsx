import { useEffect, useState } from "react";
import { MapPin, Waypoints, FlaskConical, TriangleAlert } from "lucide-react";
import type { Datos } from "../lib/datos";
import type { Linea, Marca } from "./Mapa";
import { textoDist } from "../lib/geo";
import { enlaceGoogle, enlaceWaze } from "../lib/navegar";
import { sugerirCaminos, rutaCorta, type Sugerido } from "../lib/recorrido";

/** «AGUADA CANEPA» → «Aguada Canepa», «PAN AMERICAN ENERGY SL» → «Pan American Energy SL» */
const titulo = (t: string) => t.toLowerCase().replace(/(^|[\s(.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(S\.A\.|S\.r\.l\.|Sl|Sa|Ute|Ypf)\b/gi, (m) => m.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y) /g, (m) => m.toLowerCase());

/**
 * Posibles accesos por camino (prueba): calcula hasta 3 salidas a ruta por caminos de yacimiento
 * hasta un pozo, una instalación o una coordenada buscada, y las dibuja en el mapa.
 */
export default function Accesos({ datos, lat, lon, clave, lugar, rutaRecta, onLinea }: {
  datos: Datos; lat: number; lon: number;
  /** Cambia cuando cambia el lugar: borra el cálculo anterior */
  clave: string;
  lugar: string;
  /** Ruta más cercana en línea recta, para comparar */
  rutaRecta: { d: number; nombre: string } | null;
  onLinea: (desde: Marca, tipo: Linea["tipo"], traza?: number[][]) => void;
}) {
  const [opciones, setOpciones] = useState<Sugerido[] | null | "calculando" | "nada">(null);
  const [elegida, setElegida] = useState(0);
  const sug: Sugerido | null | "calculando" | "nada" = Array.isArray(opciones) ? opciones[elegida] ?? null : opciones;
  useEffect(() => { setOpciones(null); setElegida(0); }, [clave]);
  const calcular = () => {
    setOpciones("calculando");
    setTimeout(() => {
      const r = sugerirCaminos(datos, lat, lon);
      setOpciones(r.length ? r : "nada"); setElegida(0);
      if (r[0]) onLinea({ lat: r[0].salida.lat, lon: r[0].salida.lon }, "sugerido", r[0].traza);
    }, 30);
  };
  return (
          <div className="rounded-lg border-2 border-dashed border-[#16a34a] bg-panel p-3 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#16a34a]"><Waypoints className="w-4 h-4" /> Posibles accesos (sugerencia)<span className="ml-auto flex items-center gap-1 normal-case tracking-normal font-normal text-tenue"><FlaskConical className="w-3.5 h-3.5" /> en prueba</span></p>
            {sug === null && <button onClick={calcular} className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#16a34a] text-white font-semibold text-[15px]"><Waypoints className="w-5 h-5" /> Ver posibles accesos por camino</button>}
            {sug === "calculando" && <p className="text-[14px] text-tenue">Calculando el camino…</p>}
            {sug === "nada" && <p className="text-[14px]">No encontré un camino cargado que una una ruta con este {lugar} (o el camino más cercano queda a más de 3 km).</p>}
            {sug && typeof sug === "object" && rutaRecta && rutaRecta.d <= sug.sinCamino && (
              <p className="text-[14px]">El {lugar} queda a {textoDist(rutaRecta.d)} de {rutaRecta.nombre}, más cerca que cualquier camino cargado: usá la salida de la ruta de abajo.</p>
            )}
            {sug && typeof sug === "object" && !(rutaRecta && rutaRecta.d <= sug.sinCamino) && (
              <>
                <div className="rounded-md border border-amber-500 bg-amber-500/10 p-2 flex gap-2 text-[13px] leading-snug">
                  <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <p><b>Esto es una sugerencia, no una indicación.</b> Se calcula con los caminos cargados en OpenStreetMap: no conoce el estado del camino, tranqueras, controles de acceso ni permisos de cada operadora. <b>Antes de salir, confirmá con la operadora o tu supervisor qué ingreso está habilitado.</b></p>
                </div>
                {Array.isArray(opciones) && opciones.length > 1 && (
                  <div className="flex flex-col gap-1">
                    <p className="text-[12px] text-tenue">Posibles ingresos (tocá uno para verlo):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {opciones.map((o, i) => (
                        <button key={i} onClick={() => { setElegida(i); onLinea({ lat: o.salida.lat, lon: o.salida.lon }, "sugerido", o.traza); }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[13px] font-semibold ${i === elegida ? "bg-[#16a34a] border-[#16a34a] text-white" : "border-linea"}`}>
                          {rutaCorta(o.salida.nombre)} · {textoDist(o.porCamino + o.sinCamino)}{o.otrasOperadoras.length ? " ⚠" : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-[15px] leading-snug">Posible ingreso por <b>{sug.salida.nombre}</b>: unos <b>{textoDist(sug.porCamino)}</b> por caminos de yacimiento{sug.sinCamino > 30 ? <>, más <b>{textoDist(sug.sinCamino)}</b> sin camino cargado</> : ""}. <span className="text-tenue text-[13px]">La distancia no indica el tiempo de viaje.</span></p>
                {sug.otrasOperadoras.length > 0 && (
                  <div className="rounded-md border border-amber-500 bg-amber-500/10 p-2 flex gap-2 text-[13px] leading-snug">
                    <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <p>Este recorrido pasa por áreas de {[...new Set(sug.otrasOperadoras.map((o) => titulo(o.operador)))].map((op, i, l) => <span key={op}>{i ? (i === l.length - 1 ? " y " : ", ") : ""}<b>{op}</b></span>)} ({sug.otrasOperadoras.map((o) => titulo(o.area)).join(", ")}). Necesitás autorización de ingreso de cada una.</p>
                  </div>
                )}
                <p className="text-[12px] text-tenue">Salida: {sug.salida.lat.toFixed(5)}, {sug.salida.lon.toFixed(5)}{rutaRecta ? ` · en línea recta la ruta queda a ${textoDist(rutaRecta.d)}` : ""}</p>
                <button onClick={() => onLinea({ lat: sug.salida.lat, lon: sug.salida.lon }, "sugerido", sug.traza)} className="flex items-center justify-center gap-2 py-2 rounded-lg border border-[#16a34a] text-[#16a34a] text-[14px] font-semibold"><MapPin className="w-4 h-4" /> Centrar recorrido en el mapa</button>
                <p className="text-[12px] text-tenue -mb-1">Ir hasta la salida de la ruta con:</p>
                <div className="flex gap-2">
                  <a href={enlaceWaze(sug.salida.lat, sug.salida.lon)} target="_blank" rel="noopener" className="flex-1 py-2 rounded-lg border border-linea text-[14px] font-semibold text-center">Waze</a>
                  <a href={enlaceGoogle(sug.salida.lat, sug.salida.lon)} target="_blank" rel="noopener" className="flex-1 py-2 rounded-lg border border-linea text-[14px] font-semibold text-center">Google Maps</a>
                </div>
                <p className="text-[12px] text-tenue leading-snug">Desde la salida seguí el recorrido verde en el mapa de PicadaGPS (funciona sin señal).</p>
              </>
            )}
          </div>
  );
}
