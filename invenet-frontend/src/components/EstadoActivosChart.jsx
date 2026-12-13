import { Archive, Monitor } from "lucide-react";

const colores = {
  Operativo: "#059669",
  "Con anomalía": "#dc2626",
  "En reparación": "#d97706",
  "Dado de baja": "#94a3b8",
};

const ordenEstados = [
  "Operativo",
  "Con anomalía",
  "En reparación",
];

const formatearNumero = (valor) =>
  Number(valor ?? 0).toLocaleString("es-AR");

export default function EstadoActivosChart({
  estados = [],
  total = 0,
  dadosDeBaja = 0,
  operatividad = null,
}) {
  const totalNumerico = Number(total ?? 0);

  const estadosOrdenados = [
    ...ordenEstados.map((estado) => ({
      estado,
      total: Number(
        estados.find((item) => item.estado === estado)
          ?.total ?? 0
      ),
    })),

    ...estados.filter(
      (item) => !ordenEstados.includes(item.estado)
    ),
  ];

  let acumulado = 0;

  const segmentos = estadosOrdenados
    .filter((item) => Number(item.total) > 0)
    .map((item) => {
      const inicio = acumulado;

      const porcentaje =
        totalNumerico > 0
          ? (Number(item.total) / totalNumerico) * 100
          : 0;

      acumulado += porcentaje;

      return `${
        colores[item.estado] ?? "#64748b"
      } ${inicio}% ${acumulado}%`;
    });

  const fondoGrafico =
    totalNumerico > 0 && segmentos.length > 0
      ? `conic-gradient(${segmentos.join(", ")})`
      : "#e2e8f0";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      {/* ENCABEZADO */}

      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Monitor size={20} strokeWidth={1.8} />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            Distribución por estado
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Situación actual de los activos vigentes.
          </p>
        </div>
      </div>

      {/* GRÁFICO */}

      <div className="flex flex-1 items-center justify-center py-8">
        <div
          className="relative flex h-48 w-48 items-center justify-center rounded-full sm:h-52 sm:w-52"
          style={{ background: fondoGrafico }}
          role="img"
          aria-label={
            operatividad === null
              ? "Sin datos de operatividad"
              : `${operatividad}% de activos operativos`
          }
        >
          <div className="flex h-[78%] w-[78%] flex-col items-center justify-center rounded-full bg-white">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {operatividad === null
                ? "—"
                : `${Number(operatividad).toLocaleString(
                    "es-AR",
                    {
                      maximumFractionDigits: 1,
                    }
                  )}%`}
            </span>

            <span className="mt-1 text-xs font-medium text-slate-500">
              Operatividad
            </span>
          </div>
        </div>
      </div>

      {/* REFERENCIAS */}

      <div className="space-y-4">
        {estadosOrdenados.map((item) => {
          const porcentaje =
            totalNumerico > 0
              ? (Number(item.total) / totalNumerico) * 100
              : 0;

          return (
            <div
              key={item.estado}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      colores[item.estado] ?? "#64748b",
                  }}
                />

                <span className="text-sm text-slate-600">
                  {item.estado}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-bold tabular-nums text-slate-900">
                  {formatearNumero(item.total)}
                </span>

                <span className="w-14 text-right text-xs tabular-nums text-slate-500">
                  {totalNumerico > 0
                    ? `${porcentaje.toLocaleString(
                        "es-AR",
                        {
                          maximumFractionDigits: 1,
                        }
                      )}%`
                    : "—"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ACTIVOS DADOS DE BAJA */}

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Archive size={18} />
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700">
              Activos dados de baja
            </p>

            <p className="text-xs text-slate-500">
              Fuera del inventario vigente
            </p>
          </div>
        </div>

        <span className="text-xl font-bold text-slate-900">
          {formatearNumero(dadosDeBaja)}
        </span>
      </div>
    </article>
  );
}