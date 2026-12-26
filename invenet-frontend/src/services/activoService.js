import api from "../api/axios";

// Listar activos
export const obtenerActivos = async (params = {}) => {
  const response = await api.get("/api/activos", {
    params,
  });

  return response.data;
};

// Obtener marcas disponibles
export const obtenerMarcasActivos = async () => {
  const response = await api.get("/api/activos/marcas");

  return response.data;
};

// Obtener detalle
export const obtenerActivo = async (id) => {
  const response = await api.get(`/api/activos/${id}`);

  return response.data;
};

// Registrar activo
export const crearActivo = async (datos) => {
  const response = await api.post("/api/activos", datos);

  return response.data;
};

// Registrar activos por lote
export const crearActivosLote = async (activos) => {
  const response = await api.post("/api/activos/lote", {
    activos,
  });

  return response.data;
};

// Actualizar activo
export const actualizarActivo = async (id, datos) => {
  const response = await api.put(
    `/api/activos/${id}`,
    datos
  );

  return response.data;
};

// Dar de baja activo
export const darDeBajaActivo = async (id) => {
  const response = await api.delete(`/api/activos/${id}`);

  return response.data;
};

// Listar activos dados de baja
export const obtenerActivosDadosDeBaja = async (params = {}) => {
  const response = await api.get("/api/activos/dados-de-baja", {
    params,
  });

  return response.data;
};

// Consultar detalle de un activo dado de baja
export const obtenerActivoDadoDeBaja = async (id) => {
  const response = await api.get(
    `/api/activos/dados-de-baja/${id}`
  );

  return response.data;
};

// Consultar historial individual de un activo
export const obtenerHistorialActivo = async (id) => {
  const response = await api.get(
    `/api/activos/${id}/historial`
  );

  return response.data;
};

// Consultar activos disponibles para reportar anomalías
export const obtenerActivosReportables = async (params = {}) => {
  const response = await api.get("/api/activos/reportables", {
    params,
  });

  return response.data;
};

// Consultar los próximos códigos de inventario.
export const obtenerProximosCodigos = async (
  categoriaId,
  cantidad = 1
) => {
  const response = await api.get(
    `/api/categorias/${categoriaId}/proximos-codigos`,
    {
      params: { cantidad },
    }
  );

  return response.data;
};