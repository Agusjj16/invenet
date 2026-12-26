import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  AlertCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  Plus,
  RefreshCw,
  Search,
  X,
  Printer,
  SlidersHorizontal,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFeedback } from "../context/FeedbackContext";

import {
  obtenerActivos,
  darDeBajaActivo,
  obtenerMarcasActivos,
} from "../services/activoService";

import {
  obtenerUbicaciones,
} from "../services/ubicacionService";

import {
  obtenerEstadosActivo,
} from "../services/estadoActivoService";

import { imprimirInventario } from "../utils/imprimirInventario";

import ActivosTable from "../components/ActivosTable";

// =====================================================
// ESTILOS COMPARTIDOS
// =====================================================

const botonSecundario =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const botonPrincipal =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";

const estiloSelect =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60";

// =====================================================
// COMPONENTE: BOTÓN DE PAGINACIÓN
// =====================================================

function BotonPaginacion({
  children,
  onClick,
  disabled,
  icono: Icono,
  iconoDerecha = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {!iconoDerecha && Icono && <Icono size={16} />}

      {children}

      {iconoDerecha && Icono && <Icono size={16} />}
    </button>
  );
}

// =====================================================
// COMPONENTE: FILTRO SELECT
// =====================================================

function FiltroSelect({
  id,
  etiqueta,
  valor,
  onChange,
  opciones = [],
  placeholder,
  disabled = false,
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-semibold text-slate-600"
      >
        {etiqueta}
      </label>

      <select
        id={id}
        value={valor}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={estiloSelect}
      >
        <option value="">
          {placeholder}
        </option>

        {opciones.map((opcion) => (
          <option
            key={opcion.valor}
            value={opcion.valor}
          >
            {opcion.nombre}
          </option>
        ))}
      </select>
    </div>
  );
}

// =====================================================
// NORMALIZAR RESPUESTAS DE CATÁLOGOS
// =====================================================

function obtenerLista(respuesta) {
  if (Array.isArray(respuesta)) {
    return respuesta;
  }

  if (Array.isArray(respuesta?.data)) {
    return respuesta.data;
  }

  return [];
}

// =====================================================
// PÁGINA PRINCIPAL
// =====================================================

export default function Activos() {

  // =====================================================
  // CONTEXTOS Y NAVEGACIÓN
  // =====================================================

  const { user } = useAuth();
  const { toast, confirmar } = useFeedback();

  const location = useLocation();
  const navigate = useNavigate();

  // =====================================================
  // ESTADOS DEL INVENTARIO
  // =====================================================

  const [activos, setActivos] = useState([]);
  const [paginacion, setPaginacion] = useState(null);

  const [pagina, setPagina] = useState(1);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // =====================================================
  // ESTADOS DE BÚSQUEDA Y FILTROS
  // =====================================================

  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] =
    useState("");

  const [estadoId, setEstadoId] = useState("");
  const [ubicacionId, setUbicacionId] = useState("");
  const [marca, setMarca] = useState("");

  // =====================================================
  // CATÁLOGOS
  // =====================================================

  const [estados, setEstados] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [marcas, setMarcas] = useState([]);

  const [cargandoFiltros, setCargandoFiltros] =
    useState(true);

  const [errorFiltros, setErrorFiltros] = useState("");

  // =====================================================
  // OPERACIONES
  // =====================================================

  const [procesandoBaja, setProcesandoBaja] =
    useState(false);

  const [imprimiendo, setImprimiendo] = useState(false);

  // =====================================================
  // REFERENCIAS
  // =====================================================

  const mensajeProcesadoRef = useRef(null);
  const procesandoBajaRef = useRef(false);

  const solicitudActivosRef = useRef(0);
  const solicitudFiltrosRef = useRef(0);

  // =====================================================
  // PERMISOS
  // =====================================================

  const permisos =
    user?.rol?.permisos ?? user?.permisos ?? [];

  const tienePermiso = (nombre) =>
    permisos.some((permiso) =>
      typeof permiso === "string"
        ? permiso === nombre
        : permiso?.nombre === nombre
    );

  const esAdministrador =
    user?.rol?.nombre === "Administrador";

  const puedeCrear =
    tienePermiso("activos.crear") || esAdministrador;

  const puedeEditar =
    tienePermiso("activos.editar") || esAdministrador;

  const puedeDarDeBaja =
    tienePermiso("activos.desactivar") ||
    esAdministrador;

  // =====================================================
  // MENSAJES RECIBIDOS DESDE OTRAS PANTALLAS
  // =====================================================

  useEffect(() => {
    const mensaje = location.state?.mensajeExito;

    if (!mensaje) return;

    if (mensajeProcesadoRef.current === location.key) {
      return;
    }

    mensajeProcesadoRef.current = location.key;

    toast.success(mensaje);

    const estadoActual = location.state ?? {};

    const { mensajeExito, ...estadoRestante } =
      estadoActual;

    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        replace: true,
        state: estadoRestante,
      }
    );
  }, [
    location.key,
    location.pathname,
    location.search,
    location.hash,
    location.state,
    navigate,
    toast,
  ]);

  // =====================================================
  // CARGAR OPCIONES DE FILTRADO
  // =====================================================

  const cargarFiltros = useCallback(async () => {
    const solicitud = ++solicitudFiltrosRef.current;

    setCargandoFiltros(true);
    setErrorFiltros("");

    try {
      const [
        respuestaEstados,
        respuestaUbicaciones,
        respuestaMarcas,
      ] = await Promise.all([
        obtenerEstadosActivo(),
        obtenerUbicaciones(),
        obtenerMarcasActivos(),
      ]);

      if (solicitud !== solicitudFiltrosRef.current) {
        return;
      }

      // No incluir el estado de baja porque existe
      // un listado independiente para esos activos.

      setEstados(
        obtenerLista(respuestaEstados).filter(
          (estado) => estado.nombre !== "Dado de baja"
        )
      );

      setUbicaciones(
        obtenerLista(respuestaUbicaciones)
      );

      setMarcas(
        obtenerLista(respuestaMarcas).filter(
          (item) =>
            typeof item === "string" &&
            item.trim() !== ""
        )
      );

    } catch (err) {

      if (solicitud !== solicitudFiltrosRef.current) {
        return;
      }

      console.error(
        "Error al cargar los filtros:",
        err
      );

      setErrorFiltros(
        "No se pudieron cargar las opciones de filtrado."
      );

    } finally {

      if (solicitud === solicitudFiltrosRef.current) {
        setCargandoFiltros(false);
      }
    }
  }, []);

  useEffect(() => {
    cargarFiltros();

    return () => {
      solicitudFiltrosRef.current++;
    };
  }, [cargarFiltros]);

  // =====================================================
  // BÚSQUEDA CON DEBOUNCE
  // =====================================================

  useEffect(() => {
    const temporizador = setTimeout(() => {
      const texto = busqueda.trim();

      if (texto !== busquedaAplicada) {
        setPagina(1);
        setBusquedaAplicada(texto);
      }
    }, 350);

    return () => clearTimeout(temporizador);

  }, [busqueda, busquedaAplicada]);

  const busquedaPendiente =
    busqueda.trim() !== busquedaAplicada;

  // =====================================================
  // PARÁMETROS DE CONSULTA
  // =====================================================

  const parametrosFiltros = useMemo(() => {
    const parametros = {};

    if (busquedaAplicada) {
      parametros.buscar = busquedaAplicada;
    }

    if (estadoId) {
      parametros.estado_id = estadoId;
    }

    if (ubicacionId) {
      parametros.ubicacion_id = ubicacionId;
    }

    if (marca) {
      parametros.marca = marca;
    }

    return parametros;

  }, [
    busquedaAplicada,
    estadoId,
    ubicacionId,
    marca,
  ]);

  // =====================================================
  // CARGAR ACTIVOS
  // =====================================================

  const cargarActivos = useCallback(async () => {
    const solicitud = ++solicitudActivosRef.current;

    setCargando(true);
    setError("");

    try {
      const respuesta = await obtenerActivos({
        ...parametrosFiltros,
        page: pagina,
      });

      // Ignorar respuestas de consultas anteriores.
      if (solicitud !== solicitudActivosRef.current) {
        return;
      }

      const ultimaPagina = Math.max(
        1,
        Number(respuesta.last_page ?? 1)
      );

      // Corregir página si dejó de existir.
      if (pagina > ultimaPagina) {
        setPagina(ultimaPagina);
        return;
      }

      setActivos(respuesta.data ?? []);
      setPaginacion(respuesta);

    } catch (err) {

      if (solicitud !== solicitudActivosRef.current) {
        return;
      }

      console.error(
        "Error al cargar activos:",
        err
      );

      setError(
        err.response?.data?.message ||
        "No se pudo cargar el inventario. Intentá nuevamente."
      );

      setActivos([]);
      setPaginacion(null);

    } finally {

      if (solicitud === solicitudActivosRef.current) {
        setCargando(false);
      }
    }

  }, [pagina, parametrosFiltros]);

  useEffect(() => {
    cargarActivos();

    return () => {
      solicitudActivosRef.current++;
    };

  }, [cargarActivos]);

  // =====================================================
  // ACTUALIZAR INVENTARIO
  // =====================================================

  const actualizarInventario = async () => {
    await Promise.all([
      cargarActivos(),
      cargarFiltros(),
    ]);
  };

  // =====================================================
  // CAMBIAR FILTROS
  // =====================================================

  const cambiarFiltro = (setter, valor) => {
    setPagina(1);
    setter(valor);
  };

  const limpiarBusqueda = () => {
    setBusqueda("");
    setBusquedaAplicada("");
    setPagina(1);
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setBusquedaAplicada("");

    setEstadoId("");
    setUbicacionId("");
    setMarca("");

    setPagina(1);
  };

  const hayFiltros =
    Boolean(busqueda.trim()) ||
    Boolean(busquedaAplicada) ||
    Boolean(estadoId) ||
    Boolean(ubicacionId) ||
    Boolean(marca);

  // =====================================================
  // BAJA DE ACTIVOS
  // =====================================================

  const solicitarBaja = async (activo) => {

    if (
      !puedeDarDeBaja ||
      !activo ||
      procesandoBajaRef.current
    ) {
      return;
    }

    procesandoBajaRef.current = true;

    const codigo =
      activo.codigo_inventario || `#${activo.id}`;

    try {

      // Confirmación global.

      const confirmado = await confirmar({
        titulo: "Dar de baja el activo",

        mensaje:
          `Estás por dar de baja el activo ${codigo}.\n\n` +
          "El activo dejará de aparecer en el inventario activo, " +
          "pero su información e historial se conservarán.\n\n" +
          "¿Querés continuar?",

        textoConfirmar: "Confirmar baja",
        textoCancelar: "Cancelar",
        variante: "danger",
      });

      if (!confirmado) return;

      setProcesandoBaja(true);

      // Ejecutar baja.

      await darDeBajaActivo(activo.id);

      toast.success(
        `El activo ${codigo} fue dado de baja correctamente.`
      );

      // Actualizar listado y opciones de filtrado.

      await actualizarInventario();

    } catch (err) {

      console.error(
        "Error al dar de baja el activo:",
        err
      );

      toast.error(
        err.response?.data?.message ||
        "No se pudo dar de baja el activo. Intentá nuevamente."
      );

    } finally {

      procesandoBajaRef.current = false;
      setProcesandoBaja(false);
    }
  };

  // =====================================================
  // IMPRESIÓN DEL INVENTARIO
  // =====================================================

  const handleImprimirInventario = async () => {

    if (
      !esAdministrador ||
      imprimiendo ||
      cargando ||
      busquedaPendiente
    ) {
      return;
    }

    const ventana = window.open("", "_blank");

    if (!ventana) {
      toast.error(
        "El navegador bloqueó la ventana de impresión."
      );

      return;
    }

    ventana.document.write(
      "<!DOCTYPE html><html><head><title>Preparando informe</title></head>" +
      "<body><p>Preparando informe de inventario...</p></body></html>"
    );

    ventana.document.close();

    setImprimiendo(true);

    try {

      const todosLosActivos = [];

      let paginaConsulta = 1;
      let ultimaPaginaConsulta = 1;

      // Consultar todas las páginas que coincidan
      // con los filtros seleccionados.

      do {

        const respuesta = await obtenerActivos({
          ...parametrosFiltros,
          page: paginaConsulta,
          por_pagina: 100,
        });

        todosLosActivos.push(
          ...(respuesta.data ?? [])
        );

        ultimaPaginaConsulta = Number(
          respuesta.last_page ?? 1
        );

        paginaConsulta++;

      } while (
        paginaConsulta <= ultimaPaginaConsulta
      );

      if (todosLosActivos.length === 0) {
        ventana.close();

        toast.error(
          "No hay activos para imprimir."
        );

        return;
      }

      const nombreAdministrador = [
        user?.nombre,
        user?.apellido,
      ]
        .filter(Boolean)
        .join(" ") || "Administrador";

      imprimirInventario(
        ventana,
        todosLosActivos,
        nombreAdministrador
      );

    } catch (err) {

      console.error(
        "Error al imprimir inventario:",
        err
      );

      ventana.close();

      toast.error(
        "No se pudo preparar el informe de inventario."
      );

    } finally {

      setImprimiendo(false);
    }
  };

  // =====================================================
  // OPCIONES DE LOS FILTROS
  // =====================================================

  const opcionesEstados = estados.map((estado) => ({
    valor: String(estado.id),
    nombre: estado.nombre,
  }));

  const opcionesUbicaciones = ubicaciones.map(
    (ubicacion) => ({
      valor: String(ubicacion.id),
      nombre: ubicacion.nombre,
    })
  );

  const opcionesMarcas = marcas.map((item) => ({
    valor: item,
    nombre: item,
  }));

  // =====================================================
  // PAGINACIÓN
  // =====================================================

  const totalRegistros = Number(
    paginacion?.total ?? 0
  );

  const paginaActual = Number(
    paginacion?.current_page ?? pagina
  );

  const ultimaPagina = Number(
    paginacion?.last_page ?? 1
  );

  const desde = Number(
    paginacion?.from ?? 0
  );

  const hasta = Number(
    paginacion?.to ?? 0
  );

  const consultando =
    cargando || busquedaPendiente;

  const bloquearFiltros =
    procesandoBaja || imprimiendo;

  // =====================================================
  // RENDERIZADO
  // =====================================================

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-10">

      {/* =============================================
    CAJA 1 - ENCABEZADO INSTITUCIONAL RESPONSIVE
============================================= */}

<header className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

  {/* BARRA SUPERIOR */}

  <div className="h-1 bg-blue-700" />

  <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-5 lg:p-6 2xl:flex-row 2xl:flex-wrap 2xl:items-center 2xl:justify-between">

    {/* TÍTULO */}

    <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">

      {/* ICONO */}

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 sm:h-14 sm:w-14 sm:rounded-2xl">

        <Database
          strokeWidth={1.7}
          className="h-6 w-6 sm:h-7 sm:w-7"
        />

      </div>

      {/* INFORMACIÓN */}

      <div className="min-w-0">

        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700 sm:text-xs">
          Gestión institucional
        </p>

        <h1 className="break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
          Gestión de activos
        </h1>

        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-500 sm:mt-2 sm:text-sm">
          Consultá y administrá los activos del inventario institucional.
        </p>

      </div>

    </div>

    {/* BOTONES DE ACCIÓN */}

    <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap 2xl:w-auto 2xl:justify-end">

      {/* ACTUALIZAR */}

      <button
        type="button"
        onClick={actualizarInventario}
        disabled={
          consultando ||
          cargandoFiltros ||
          bloquearFiltros
        }
        className={`${botonSecundario} min-h-11 w-full justify-center xl:w-auto`}
      >
        <RefreshCw
          size={17}
          className={`shrink-0 ${
            cargando || cargandoFiltros
              ? "animate-spin"
              : ""
          }`}
        />

        <span>
          {cargando
            ? "Actualizando..."
            : "Actualizar"}
        </span>

      </button>

      {/* ACTIVOS DADOS DE BAJA */}

      {puedeDarDeBaja && (
        <Link
          to="/activos/bajas"
          className={`${botonSecundario} min-h-11 w-full justify-center xl:w-auto`}
        >
          <Archive
            size={17}
            className="shrink-0"
          />

          <span>Activos dados de baja</span>
        </Link>
      )}

      {/* REGISTRO MÚLTIPLE */}

      {puedeCrear && (
        <Link
          to="/activos/lote"
          className={`${botonSecundario} min-h-11 w-full justify-center xl:w-auto`}
        >
          <Layers
            size={17}
            className="shrink-0"
          />

          <span>Registro múltiple</span>
        </Link>
      )}

      {/* NUEVO ACTIVO */}

      {puedeCrear && (
        <Link
          to="/activos/nuevo"
          className={`${botonPrincipal} min-h-11 w-full justify-center xl:w-auto`}
        >
          <Plus
            size={18}
            className="shrink-0"
          />

          <span>Nuevo activo</span>
        </Link>
      )}

    </div>

  </div>

</header>

      {/* =============================================
          CAJA 2 - INVENTARIO DE ACTIVOS
      ============================================= */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* =============================================
            ENCABEZADO DEL LISTADO
        ============================================= */}

        <div className="border-b border-slate-100 p-5 sm:p-6">

          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

            {/* TÍTULO DEL LISTADO */}

            <div className="flex min-w-0 items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">

                <Database
                  size={21}
                  strokeWidth={1.8}
                />

              </div>

              <div className="min-w-0">

                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Inventario de activos
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Consultá, editá y administrá los equipos registrados.
                </p>

              </div>

            </div>

            {/* TOTAL, PÁGINA E IMPRESIÓN */}

            <div className="flex flex-wrap items-center gap-3 xl:justify-end">

              <span className="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">

                {consultando
                  ? "Consultando..."
                  : `${totalRegistros.toLocaleString("es-AR")} ${
                      totalRegistros === 1
                        ? "activo"
                        : "activos"
                    }`}

              </span>

              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">

                Página {paginaActual} de {ultimaPagina}

              </span>

              {esAdministrador && (
                <button
                  type="button"
                  onClick={handleImprimirInventario}
                  disabled={
                    consultando ||
                    imprimiendo ||
                    procesandoBaja ||
                    !!error ||
                    totalRegistros === 0
                  }
                  title={
                    hayFiltros
                      ? "Imprimir todos los resultados filtrados"
                      : "Imprimir listado completo de activos"
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Printer
                    size={17}
                    className={
                      imprimiendo
                        ? "animate-pulse"
                        : ""
                    }
                  />

                  {imprimiendo
                    ? "Preparando informe..."
                    : "Imprimir listado"}

                </button>
              )}

            </div>

          </div>

          {/* =============================================
              BÚSQUEDA Y FILTROS
          ============================================= */}

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4">

            {/* ENCABEZADO DE FILTROS */}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

              <div className="flex items-center gap-2">

                <SlidersHorizontal
                  size={17}
                  className="text-slate-500"
                />

                <h3 className="text-sm font-semibold text-slate-800">
                  Búsqueda y filtros
                </h3>

              </div>

              {hayFiltros && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  disabled={bloquearFiltros}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 hover:text-blue-900 disabled:opacity-50"
                >
                  <X size={15} />

                  Limpiar filtros
                </button>
              )}

            </div>

            {/* CONTROLES DE FILTRADO */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">

              {/* BÚSQUEDA GENERAL */}

              <div className="min-w-0">

                <label
                  htmlFor="buscar-activo"
                  className="mb-2 block text-xs font-semibold text-slate-600"
                >
                  Buscar activo
                </label>

                <div className="relative">

                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="buscar-activo"
                    type="text"
                    value={busqueda}
                    onChange={(event) =>
                      setBusqueda(event.target.value)
                    }
                    maxLength={100}
                    disabled={bloquearFiltros}
                    placeholder="Código, marca, modelo..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                  />

                  {busqueda && (
                    <button
                      type="button"
                      onClick={limpiarBusqueda}
                      disabled={bloquearFiltros}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>
                  )}

                </div>

              </div>

              {/* FILTRO POR ESTADO */}

              <FiltroSelect
                id="filtro-estado"
                etiqueta="Estado"
                valor={estadoId}
                onChange={(valor) =>
                  cambiarFiltro(setEstadoId, valor)
                }
                opciones={opcionesEstados}
                placeholder="Todos los estados"
                disabled={
                  cargandoFiltros ||
                  bloquearFiltros ||
                  !!errorFiltros
                }
              />

              {/* FILTRO POR UBICACIÓN */}

              <FiltroSelect
                id="filtro-ubicacion"
                etiqueta="Ubicación"
                valor={ubicacionId}
                onChange={(valor) =>
                  cambiarFiltro(setUbicacionId, valor)
                }
                opciones={opcionesUbicaciones}
                placeholder="Todas las ubicaciones"
                disabled={
                  cargandoFiltros ||
                  bloquearFiltros ||
                  !!errorFiltros
                }
              />

              {/* FILTRO POR MARCA */}

              <FiltroSelect
                id="filtro-marca"
                etiqueta="Marca"
                valor={marca}
                onChange={(valor) =>
                  cambiarFiltro(setMarca, valor)
                }
                opciones={opcionesMarcas}
                placeholder="Todas las marcas"
                disabled={
                  cargandoFiltros ||
                  bloquearFiltros ||
                  !!errorFiltros
                }
              />

            </div>

            {/* CARGA DE FILTROS */}

            {cargandoFiltros && (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">

                <RefreshCw
                  size={13}
                  className="animate-spin"
                />

                Cargando opciones de filtrado...

              </div>
            )}

            {/* ERROR DE FILTROS */}

            {errorFiltros && (
              <div
                role="alert"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5"
              >

                <div className="flex items-center gap-2 text-xs text-amber-800">

                  <AlertCircle
                    size={15}
                    className="shrink-0"
                  />

                  {errorFiltros}

                </div>

                <button
                  type="button"
                  onClick={cargarFiltros}
                  disabled={cargandoFiltros}
                  className="text-xs font-semibold text-amber-800 underline"
                >
                  Reintentar
                </button>

              </div>
            )}

          </div>

          {/* RESULTADOS DE LA CONSULTA */}

          {hayFiltros && !consultando && !error && (
            <p
              aria-live="polite"
              className="mt-3 text-xs text-slate-500"
            >

              <span className="font-semibold text-slate-700">

                {totalRegistros.toLocaleString("es-AR")}{" "}

                {totalRegistros === 1
                  ? "resultado encontrado"
                  : "resultados encontrados"}

              </span>{" "}

              en el inventario.

            </p>
          )}

        </div>

        {/* =============================================
            ERROR DE CONSULTA
        ============================================= */}

        {error && (
          <div
            role="alert"
            className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-6"
          >

            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold text-red-800">
                No se pudo cargar el inventario
              </p>

              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>

            </div>

            <button
              type="button"
              onClick={cargarActivos}
              disabled={consultando}
              className="shrink-0 text-sm font-semibold text-red-700 underline transition hover:text-red-900 disabled:opacity-50"
            >
              Reintentar
            </button>

          </div>
        )}

        {/* =============================================
            TABLA DE ACTIVOS
        ============================================= */}

        {consultando ? (

          /* ESTADO DE CARGA */

          <div className="flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12">

            <RefreshCw
              size={28}
              className="animate-spin text-blue-700"
            />

            <p className="text-sm font-medium text-slate-600">
              Consultando inventario...
            </p>

          </div>

        ) : !error ? (

          activos.length > 0 ? (

            /* TABLA CON REGISTROS */

            <ActivosTable
              activos={activos}
              puedeEditar={puedeEditar}
              puedeDarDeBaja={puedeDarDeBaja}
              onDarDeBaja={
                procesandoBaja || imprimiendo
                  ? undefined
                  : solicitarBaja
              }
            />

          ) : (

            /* ESTADO VACÍO */

            <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">

              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">

                {hayFiltros
                  ? <Search size={28} />
                  : <Database size={28} />}

              </div>

              <h3 className="mt-5 text-base font-semibold text-slate-900">

                {hayFiltros
                  ? "No se encontraron resultados"
                  : "No hay activos registrados"}

              </h3>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">

                {hayFiltros
                  ? "No hay activos que coincidan con los criterios seleccionados. Probá modificando o limpiando los filtros."
                  : "Todavía no hay equipos disponibles para mostrar."}

              </p>

              {hayFiltros && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  disabled={bloquearFiltros}
                  className={`mt-5 ${botonSecundario}`}
                >

                  <X size={16} />

                  Limpiar filtros

                </button>
              )}

            </div>

          )

        ) : null}

        {/* =============================================
            PAGINACIÓN INFERIOR
        ============================================= */}

        {!consultando && !error && paginacion && (

          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-slate-50/50 px-5 py-5 sm:flex-row sm:items-center sm:px-6">

            {/* INFORMACIÓN DE REGISTROS */}

            <div>

              <p className="text-sm font-medium text-slate-700">

                Mostrando{" "}

                <span className="font-bold">
                  {desde}–{hasta}
                </span>{" "}

                de{" "}

                <span className="font-bold">

                  {totalRegistros.toLocaleString("es-AR")}

                </span>{" "}

                {totalRegistros === 1
                  ? "activo"
                  : "activos"}

              </p>

              <p className="mt-1 text-xs text-slate-400">

                {hayFiltros
                  ? "Registros que coinciden con los filtros aplicados"
                  : "Registros del inventario institucional"}

              </p>

            </div>

            {/* CONTROLES DE PAGINACIÓN */}

            <div className="flex flex-wrap items-center gap-2">

              <BotonPaginacion
                icono={ChevronLeft}
                disabled={
                  paginaActual <= 1 ||
                  consultando ||
                  bloquearFiltros
                }
                onClick={() =>
                  setPagina((anterior) =>
                    Math.max(1, anterior - 1)
                  )
                }
              >
                Anterior
              </BotonPaginacion>

              <div className="flex min-w-20 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2.5">

                <span className="text-sm font-semibold text-slate-700">

                  {paginaActual} / {ultimaPagina}

                </span>

              </div>

              <BotonPaginacion
                icono={ChevronRight}
                iconoDerecha
                disabled={
                  paginaActual >= ultimaPagina ||
                  consultando ||
                  bloquearFiltros
                }
                onClick={() =>
                  setPagina((anterior) =>
                    Math.min(
                      ultimaPagina,
                      anterior + 1
                    )
                  )
                }
              >
                Siguiente
              </BotonPaginacion>

            </div>

          </div>

        )}

      </section>

    </div>
  );
}