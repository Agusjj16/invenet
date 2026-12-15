export default function EstadoReporteBadge({ estado }) {
  const configuracion = {
    Pendiente: {
      clases: "border-amber-200 bg-amber-50 text-amber-800",
    },
    "En revisión": {
      clases: "border-yellow-200 bg-yellow-50 text-yellow-700",
    },
    "Derivado a reparación": {
      clases: "border-red-200 bg-red-50 text-red-700",
    },
    Cerrado: {
      clases: "border-emerald-200 bg-emerald-50 text-emerald-700",
    },
  };

  const nombre = estado || "Sin estado";

  const estilo = configuracion[nombre] ?? {
    clases: "border-slate-200 bg-slate-50 text-slate-700",
    punto: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${estilo.clases}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${estilo.punto}`}
      />

      {nombre}
    </span>
  );
}
