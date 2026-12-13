import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  Monitor,
  RefreshCw,
  Wrench,
  Layers,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { obtenerDashboard } from "../services/dashboardService";
import EstadoActivosChart from "../components/EstadoActivosChart";

// =====================================================
// CONFIGURACIÓN VISUAL
// =====================================================

const colores = {
  blue: "bg-blue-50 text-blue-700",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  slate: "bg-slate-100 text-slate-600",
};

const formatearNumero = (valor) =>
  Number(valor ?? 0).toLocaleString("es-AR");

function formatearDuracion(horas) {
  if (horas === null || horas === undefined) {
    return "Sin datos";
  }

  const cantidad = Number(horas);

  const opciones = {
    maximumFractionDigits: 1,
  };

  if (cantidad < 24) {
    return `${cantidad.toLocaleString(
      "es-AR",
      opciones
    )} h`;
  }

  return `${(cantidad / 24).toLocaleString(
    "es-AR",
    opciones
  )} días`;
}

// =====================================================
// COMPONENTES AUXILIARES
// =====================================================

function Indicador({
  titulo,
  valor,
  icono: Icono,
  color = "blue",
  descripcion,
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          {titulo}
        </p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            colores[color] ?? colores.blue
          }`}
        >
          <Icono size={20} strokeWidth={1.8} />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
        {formatearNumero(valor)}
      </p>

      {descripcion && (
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {descripcion}
        </p>
      )}
    </article>
  );
}

function EncabezadoSeccion({ titulo, descripcion }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold tracking-tight text-slate-900">
        {titulo}
      </h2>

      {descripcion && (
        <p className="mt-1 text-sm text-slate-500">
          {descripcion}
        </p>
      )}
    </div>
  );
}

function EncabezadoPanel({
  titulo,
  descripcion,
  icono: Icono,
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
        <Icono size={20} strokeWidth={1.8} />
      </div>

      <div>
        <h3 className="text-base font-bold text-slate-900">
          {titulo}
        </h3>

        {descripcion && (
          <p className="mt-1 text-sm text-slate-500">
            {descripcion}
          </p>
        )}
      </div>
    </div>
  );
}

function BarraResumen({
  titulo,
  valor,
  total,
  color = "bg-blue-600",
}) {
  const cantidad = Number(valor ?? 0);

  const porcentaje =
    Number(total) > 0
      ? Math.min(
          100,
          Math.max(0, (cantidad / Number(total)) * 100)
        )
      : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-600">
          {titulo}
        </span>

        <span className="text-sm font-bold tabular-nums text-slate-900">
          {formatearNumero(cantidad)}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  );
}

// =====================================================
// INVENTARIO POR CATEGORÍA
// =====================================================

function CategoriasChart({ categorias = [] }) {
  const total = categorias.reduce(
    (acumulado, item) =>
      acumulado + Number(item.total ?? 0),
    0
  );

  return (
    <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <EncabezadoPanel
        titulo="Inventario por categoría"
        descripcion="Composición de los activos vigentes."
        icono={Layers}
      />

      {categorias.length === 0 ? (
        <div className="flex min-h-48 items-center justify-center">
          <p className="text-sm text-slate-500">
            No hay activos registrados.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {categorias.map((item) => (
            <BarraResumen
              key={item.categoria}
              titulo={item.categoria}
              valor={item.total}
              total={total}
              color="bg-blue-600"
            />
          ))}
        </div>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4">
        <p className="text-xs leading-relaxed text-slate-500">
          Las barras representan la proporción de cada
          categoría respecto del inventario vigente.
        </p>
      </div>
    </article>
  );
}

// =====================================================
// RESUMEN DE REPORTES Y ÓRDENES
// =====================================================

function PanelResumen({
  titulo,
  descripcion,
  icono,
  total,
  etiquetaTotal,
  filas,
  etiquetaAbiertos,
  abiertos,
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <EncabezadoPanel
        titulo={titulo}
        descripcion={descripcion}
        icono={icono}
      />

      <div className="mb-6 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
        <span className="text-sm font-medium text-slate-600">
          {etiquetaTotal}
        </span>

        <span className="text-2xl font-bold text-slate-900">
          {formatearNumero(total)}
        </span>
      </div>

      <div className="space-y-5">
        {filas.map((fila) => (
          <BarraResumen
            key={fila.titulo}
            titulo={fila.titulo}
            valor={fila.valor}
            total={total}
            color={fila.color}
          />
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-sm font-medium text-slate-600">
          {etiquetaAbiertos}
        </span>

        <span className="text-lg font-bold text-slate-900">
          {formatearNumero(abiertos)}
        </span>
      </div>
    </article>
  );
}

// =====================================================
// EVOLUCIÓN MENSUAL
// =====================================================

function EvolucionMensual({ datos = [] }) {
  const ancho = 720;
  const alto = 260;

  const margen = {
    superior: 20,
    inferior: 45,
    izquierdo: 42,
    derecho: 25,
  };

  const anchoUtil =
    ancho - margen.izquierdo - margen.derecho;

  const altoUtil =
    alto - margen.superior - margen.inferior;

  const maximo = Math.max(
    0,
    ...datos.flatMap((item) => [
      Number(item.reportes ?? 0),
      Number(item.finalizadas ?? 0),
    ])
  );

  const escalaMaxima = Math.max(
    4,
    Math.ceil(maximo / 4) * 4
  );

  const obtenerX = (indice) =>
    margen.izquierdo +
    (indice / Math.max(1, datos.length - 1)) * anchoUtil;

  const obtenerY = (valor) =>
    margen.superior +
    altoUtil -
    (Number(valor ?? 0) / escalaMaxima) * altoUtil;

  const puntos = (campo) =>
    datos
      .map(
        (item, indice) =>
          `${obtenerX(indice)},${obtenerY(item[campo])}`
      )
      .join(" ");

  if (datos.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        No hay información disponible.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />

          <span className="text-xs text-slate-600">
            Reportes registrados
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />

          <span className="text-xs text-slate-600">
            Órdenes finalizadas
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${ancho} ${alto}`}
          className="h-auto w-full min-w-[500px]"
          role="img"
          aria-label="Evolución mensual de reportes y órdenes finalizadas"
        >
          {/* LÍNEAS DE REFERENCIA */}

          {Array.from({ length: 5 }, (_, indice) => {
            const valor = (escalaMaxima / 4) * indice;
            const y = obtenerY(valor);

            return (
              <g key={indice}>
                <line
                  x1={margen.izquierdo}
                  x2={ancho - margen.derecho}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />

                <text
                  x={margen.izquierdo - 12}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                >
                  {valor}
                </text>
              </g>
            );
          })}

          {/* MESES */}

          {datos.map((item, indice) => (
            <text
              key={item.periodo}
              x={obtenerX(indice)}
              y={alto - 15}
              textAnchor="middle"
              fontSize="11"
              fill="#64748b"
            >
              {item.mes}
            </text>
          ))}

          {/* SERIES */}

          <polyline
            points={puntos("reportes")}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <polyline
            points={puntos("finalizadas")}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* PUNTOS Y VALORES */}

          {datos.map((item, indice) => (
            <g key={item.periodo}>
              <circle
                cx={obtenerX(indice)}
                cy={obtenerY(item.reportes)}
                r="4"
                fill="#2563eb"
                stroke="white"
                strokeWidth="1.5"
              >
                <title>
                  {`${item.mes}: ${item.reportes} reportes`}
                </title>
              </circle>

              <circle
                cx={obtenerX(indice)}
                cy={obtenerY(item.finalizadas)}
                r="4"
                fill="#059669"
                stroke="white"
                strokeWidth="1.5"
              >
                <title>
                  {`${item.mes}: ${item.finalizadas} órdenes finalizadas`}
                </title>
              </circle>
            </g>
          ))}
        </svg>
      </div>

      {/* VALORES EXACTOS */}

      <details className="mt-4 border-t border-slate-100 pt-4">
        <summary className="cursor-pointer text-xs font-medium text-blue-700">
          Consultar valores mensuales
        </summary>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-3">Mes</th>
                <th className="p-3">Reportes</th>
                <th className="p-3">Finalizadas</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {datos.map((item) => (
                <tr key={item.periodo}>
                  <td className="p-3">{item.mes}</td>
                  <td className="p-3">{item.reportes}</td>
                  <td className="p-3">{item.finalizadas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// =====================================================
// DASHBOARD PRINCIPAL
// =====================================================

export default function Dashboard() {
  const { user } = useAuth();

  const esAdministrador =
    user?.rol?.nombre === "Administrador";

  const [dashboard, setDashboard] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState("");

  const cargarDashboard = useCallback(
    async (esActualizacion = false) => {
      if (esActualizacion) {
        setActualizando(true);
      } else {
        setCargando(true);
      }

      setError("");

      try {
        const datos = await obtenerDashboard();

        setDashboard(datos);
      } catch (err) {
        console.error("Error al cargar dashboard:", err);

        setError(
          "No se pudieron cargar las estadísticas. Intentá nuevamente."
        );
      } finally {
        setCargando(false);
        setActualizando(false);
      }
    },
    []
  );

  useEffect(() => {
    if (esAdministrador) {
      cargarDashboard();
    }
  }, [esAdministrador, cargarDashboard]);

  // =====================================================
  // CONTROL DE ACCESO
  // =====================================================

  if (!user) {
    return null;
  }

  if (!esAdministrador) {
    return <Navigate to="/inicio" replace />;
  }

  // =====================================================
  // PANTALLA DE CARGA
  // =====================================================

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <RefreshCw
          size={28}
          className="animate-spin text-blue-700"
        />

        <p className="mt-4 text-sm font-medium text-slate-600">
          Cargando estadísticas...
        </p>
      </div>
    );
  }

  const activos = dashboard?.activos ?? {};
  const reportes = dashboard?.reportes ?? {};
  const ordenes = dashboard?.ordenes ?? {};
  const mantenimiento = dashboard?.mantenimiento ?? {};

  // =====================================================
  // INTERFAZ
  // =====================================================

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-7 pb-10">

      {/* ENCABEZADO */}

      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <LayoutDashboard
              size={24}
              strokeWidth={1.8}
            />
          </div>

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-700">
              INVENET · ESCOM Nº44
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Panel de control
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              Resumen del inventario y mantenimiento
              informático.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <button
            type="button"
            disabled={actualizando}
            onClick={() => cargarDashboard(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={
                actualizando ? "animate-spin" : ""
              }
            />

            {actualizando ? "Actualizando..." : "Actualizar"}
          </button>

          {dashboard?.actualizado_en && (
            <p className="text-xs text-slate-500">
              Actualizado:{" "}
              {new Date(
                dashboard.actualizado_en
              ).toLocaleString("es-AR")}
            </p>
          )}
        </div>
      </header>

      {/* MENSAJE DE ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="shrink-0" />

          <span>{error}</span>
        </div>
      )}

      {dashboard && (
        <>
          {/* ESTADO DEL INVENTARIO */}

          <section>
            <EncabezadoSeccion
              titulo="Estado del inventario"
              descripcion="Situación actual de los activos informáticos."
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador
                titulo="Activos vigentes"
                valor={activos.total}
                icono={Monitor}
                color="blue"
                descripcion="Equipos registrados que no fueron dados de baja."
              />

              <Indicador
                titulo="Operativos"
                valor={activos.operativos}
                icono={CheckCircle2}
                color="green"
                descripcion="Equipos registrados en estado operativo."
              />

              <Indicador
                titulo="Con anomalías"
                valor={activos.con_anomalias}
                icono={AlertTriangle}
                color="red"
                descripcion="Equipos que requieren atención."
              />

              <Indicador
                titulo="En reparación"
                valor={activos.en_reparacion}
                icono={Wrench}
                color="amber"
                descripcion="Equipos en el circuito de reparación."
              />
            </div>
          </section>

          {/* ANÁLISIS DEL INVENTARIO */}

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <EstadoActivosChart
              estados={activos.por_estado ?? []}
              total={activos.total}
              dadosDeBaja={activos.dados_de_baja}
              operatividad={
                activos.porcentaje_operatividad ?? null
              }
            />

            <CategoriasChart
              categorias={activos.por_categoria ?? []}
            />
          </section>

          {/* GESTIÓN DEL MANTENIMIENTO */}

          <section>
            <EncabezadoSeccion
              titulo="Gestión del mantenimiento"
              descripcion="Seguimiento de las anomalías y las intervenciones técnicas."
            />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <PanelResumen
                titulo="Reportes de anomalías"
                descripcion="Distribución según su estado actual."
                icono={ClipboardList}
                total={reportes.total}
                etiquetaTotal="Total de reportes"
                etiquetaAbiertos="Reportes abiertos"
                abiertos={reportes.abiertos}
                filas={[
                  {
                    titulo: "Pendientes",
                    valor: reportes.pendientes,
                    color: "bg-amber-500",
                  },
                  {
                    titulo: "En revisión",
                    valor: reportes.en_revision,
                    color: "bg-slate-400",
                  },
                  {
                    titulo: "Derivados a reparación",
                    valor: reportes.derivados,
                    color: "bg-blue-600",
                  },
                  {
                    titulo: "Cerrados",
                    valor: reportes.cerrados,
                    color: "bg-emerald-600",
                  },
                ]}
              />

              <PanelResumen
                titulo="Órdenes de reparación"
                descripcion="Seguimiento del trabajo técnico."
                icono={Wrench}
                total={ordenes.total}
                etiquetaTotal="Total de órdenes"
                etiquetaAbiertos="Órdenes abiertas"
                abiertos={ordenes.abiertas}
                filas={[
                  {
                    titulo: "Pendientes de recepción",
                    valor: ordenes.por_recibir,
                    color: "bg-amber-500",
                  },
                  {
                    titulo: "Pendientes de inicio",
                    valor: ordenes.por_iniciar,
                    color: "bg-slate-400",
                  },
                  {
                    titulo: "En proceso",
                    valor: ordenes.en_proceso,
                    color: "bg-blue-600",
                  },
                  {
                    titulo: "Finalizadas",
                    valor: ordenes.finalizadas,
                    color: "bg-emerald-600",
                  },
                ]}
              />
            </div>
          </section>

          {/* ANÁLISIS DEL MANTENIMIENTO */}

          <section>
            <EncabezadoSeccion
              titulo="Análisis del mantenimiento"
              descripcion="Evolución de las anomalías y reparaciones."
            />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">

              {/* EVOLUCIÓN MENSUAL */}

              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
                <EncabezadoPanel
                  titulo="Evolución mensual"
                  descripcion="Reportes registrados y órdenes finalizadas durante los últimos seis meses."
                  icono={Activity}
                />

                <EvolucionMensual
                  datos={
                    mantenimiento.evolucion_mensual ?? []
                  }
                />
              </article>

              {/* TIEMPO PROMEDIO */}

              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <EncabezadoPanel
                  titulo="Tiempo promedio"
                  descripcion="Duración de las reparaciones."
                  icono={Clock3}
                />

                <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                  {formatearDuracion(
                    mantenimiento.promedio_horas_reparacion
                  )}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-slate-500">
                  Tiempo transcurrido desde el inicio
                  hasta la finalización de la reparación.
                </p>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <p className="text-xs font-medium text-slate-500">
                    Reparaciones evaluadas
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatearNumero(
                      mantenimiento.reparaciones_evaluadas
                    )}
                  </p>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Calculado sobre el historial de órdenes
                  finalizadas con fechas válidas.
                </p>
              </article>
            </div>
          </section>
        </>
      )}
    </div>
  );
}