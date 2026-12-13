import { Link } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PackageCheck,
  RefreshCw,
  Search,
  Wrench,
} from "lucide-react";

const iconos = {
  registrado: ClipboardList,
  revision: Search,
  derivado: Wrench,
  recibido: PackageCheck,
  reparacion: Wrench,
  cerrado: CheckCircle2,
};

function formatearFecha(fecha) {
  if (!fecha) return null;

  const date = new Date(fecha);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function EtapaSeguimiento({ etapa, ultima }) {
  const completada = etapa.situacion === "completado";
  const actual = etapa.situacion === "actual";
  const pendiente = etapa.situacion === "pendiente";

  const cerrada =
    etapa.clave === "cerrado" && actual;

  const Icono =
    completada || cerrada
      ? Check
      : iconos[etapa.clave] ?? Clock3;

  const fecha = formatearFecha(etapa.fecha);

  const estiloIcono =
    completada || cerrada
      ? "border-emerald-600 bg-emerald-600 text-white"
      : actual
        ? "border-blue-600 bg-blue-600 text-white ring-4 ring-blue-100"
        : "border-slate-200 bg-slate-100 text-slate-400";

  return (
    <li className="relative flex gap-5">

      {!ultima && (
        <div
          aria-hidden="true"
          className={`absolute bottom-0 left-[19px] top-10 w-0.5 ${
            completada
              ? "bg-emerald-500"
              : "bg-slate-200"
          }`}
        />
      )}

      <div
        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${estiloIcono}`}
      >
        <Icono size={19} strokeWidth={2} />
      </div>

      <div className={`min-w-0 flex-1 ${ultima ? "" : "pb-8"}`}>
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`text-sm font-semibold sm:text-base ${
              pendiente
                ? "text-slate-400"
                : cerrada
                  ? "text-emerald-700"
                  : actual
                    ? "text-blue-700"
                    : "text-slate-800"
            }`}
          >
            {etapa.titulo}
          </h3>

          {actual && !cerrada && (
            <span className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700">
              Estado actual
            </span>
          )}
        </div>

        {!pendiente && (
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {etapa.descripcion}
          </p>
        )}

        {pendiente && (
          <p className="mt-1 text-xs text-slate-400">
            Pendiente
          </p>
        )}

        {fecha && !pendiente && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Clock3 size={13} />
            {fecha}
          </p>
        )}
      </div>
    </li>
  );
}

export default function SeguimientoDocente({
  reporte,
  onActualizar,
  actualizando = false,
}) {
  const etapas = Array.isArray(reporte?.seguimiento)
    ? reporte.seguimiento
    : [];

  const etapaActual = etapas.find(
    (etapa) => etapa.situacion === "actual"
  );

  const cerrado =
    reporte?.estado?.nombre === "Cerrado";

  const IconoActual = cerrado
    ? CheckCircle2
    : iconos[etapaActual?.clave] ?? Clock3;

  const fechaReporte = formatearFecha(
    reporte?.fecha_reporte
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-10">

      {/* VOLVER AL LISTADO */}

      <Link
        to="/reportes"
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
        <ArrowLeft size={17} />
        Volver a mis reportes
        </Link>

      {/* ENCABEZADO */}

      <header className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-1 bg-blue-700" />

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ClipboardList
                  size={24}
                  strokeWidth={1.8}
                />
              </div>

              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-blue-700">
                  INVENET · ESCOM Nº44
                </p>

                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Seguimiento del reporte #{reporte?.id}
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Consultá el progreso de la anomalía informada.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onActualizar}
              disabled={actualizando}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  actualizando ? "animate-spin" : ""
                }
              />

              {actualizando
                ? "Actualizando..."
                : "Actualizar"}
            </button>
          </div>

          {fechaReporte && (
            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
              <CalendarDays size={16} />

              Registrado el {fechaReporte}
            </div>
          )}
        </div>
      </header>

      {/* ESTADO ACTUAL */}

      <section
        className={`rounded-2xl border p-5 sm:p-6 ${
          cerrado
            ? "border-emerald-200 bg-emerald-50"
            : "border-blue-200 bg-blue-50"
        }`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white ${
              cerrado
                ? "text-emerald-700"
                : "text-blue-700"
            }`}
          >
            <IconoActual
              size={25}
              strokeWidth={1.8}
            />
          </div>

          <div>
            <p
              className={`text-xs font-bold uppercase tracking-wider ${
                cerrado
                  ? "text-emerald-700"
                  : "text-blue-700"
              }`}
            >
              Estado actual
            </p>

            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {etapaActual?.titulo ??
                reporte?.estado?.nombre ??
                "Sin información"}
            </h2>

            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {etapaActual?.descripcion ??
                "Consultá el progreso de tu reporte."}
            </p>
          </div>
        </div>
      </section>

      {/* SEGUIMIENTO VERTICAL */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Progreso del reporte
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Conocé las etapas de gestión de tu reporte.
          </p>
        </div>

        <div className="p-5 sm:p-8">
          {etapas.length > 0 ? (
            <ol>
              {etapas.map((etapa, indice) => (
                <EtapaSeguimiento
                  key={etapa.clave}
                  etapa={etapa}
                  ultima={indice === etapas.length - 1}
                />
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">
              No hay información de seguimiento disponible.
            </p>
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6">
          <p className="text-xs leading-relaxed text-slate-500">
            El seguimiento se actualiza a medida que avanza
            la gestión de tu reporte. No necesitás realizar
            ninguna acción adicional.
          </p>
        </div>
      </section>
    </div>
  );
}