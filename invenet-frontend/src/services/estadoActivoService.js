import api from "../api/axios";

// Obtener todos los estados de activos
export const obtenerEstadosActivo = async () => {
  const response = await api.get("/api/estados-activo");

  return response.data;
};

// Obtener un estado específico
export const obtenerEstadoActivo = async (id) => {
  const response = await api.get(
    `/api/estados-activo/${id}`
  );

  return response.data;
};