import { useEffect, useState } from "react";
import { obtenerProximosCodigos } from "../services/activoService";

export default function useCodigosInventario(
  categoriaId,
  cantidad = 1
) {
  const [version, setVersion] = useState(0);

  const [resultado, setResultado] = useState({
    clave: null,
    codigos: [],
    error: null,
  });

  const clave = `${categoriaId}-${cantidad}-${version}`;

  useEffect(() => {
    if (!categoriaId || cantidad < 1 || cantidad > 100) {
      return;
    }

    let vigente = true;

    const consultarCodigos = async () => {
      try {
        const respuesta = await obtenerProximosCodigos(
          categoriaId,
          cantidad
        );

        if (!vigente) return;

        setResultado({
          clave,
          codigos: respuesta.codigos ?? [],
          error: null,
        });
      } catch (error) {
        if (!vigente) return;

        setResultado({
          clave,
          codigos: [],
          error: "No se pudo consultar el próximo código.",
        });
      }
    };

    consultarCodigos();

    return () => {
      vigente = false;
    };
  }, [categoriaId, cantidad, clave]);

  const actualizado = resultado.clave === clave;

  return {
    codigos:
      categoriaId && actualizado ? resultado.codigos : [],

    cargando:
      Boolean(categoriaId) && !actualizado,

    error:
      actualizado ? resultado.error : null,

    recargar: () => setVersion((anterior) => anterior + 1),
  };
}