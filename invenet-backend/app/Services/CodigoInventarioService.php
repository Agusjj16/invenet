<?php

namespace App\Services;

use App\Models\Activo;
use App\Models\Categoria;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use LogicException;

class CodigoInventarioService
{
    // =====================================================
    // GENERAR CÓDIGO DE INVENTARIO
    // =====================================================

    public function generar(int $categoriaId): string
    {
        // La generación debe realizarse dentro
        // de una transacción.

        if (DB::transactionLevel() === 0) {
            throw new LogicException(
                'La generación del código requiere una transacción.'
            );
        }

        // Bloquear la categoría para evitar
        // registros simultáneos.

        $categoria = Categoria::whereKey($categoriaId)
            ->lockForUpdate()
            ->firstOrFail();

        // Verificar que la categoría esté activa.

        if (!$categoria->activo) {
            throw ValidationException::withMessages([
                'categoria_id' =>
                    'La categoría seleccionada no está activa.',
            ]);
        }

        // Buscar el siguiente correlativo disponible.

        $correlativo = $this->buscarCorrelativoDisponible(
            $categoria->prefijo,
            $categoria->ultimo_correlativo
        );

        // Generar el código definitivo.

        $codigo = $this->formatear(
            $categoria->prefijo,
            $correlativo
        );

        // Actualizar el correlativo de la categoría.

        $categoria->ultimo_correlativo = $correlativo;

        $categoria->save();

        return $codigo;
    }

    // =====================================================
    // PREVISUALIZAR CÓDIGOS DE INVENTARIO
    // =====================================================

    public function previsualizar(
        Categoria $categoria,
        int $cantidad = 1
    ): array {
        // Verificar que la categoría esté activa.

        if (!$categoria->activo) {
            throw ValidationException::withMessages([
                'categoria_id' =>
                    'La categoría seleccionada no está activa.',
            ]);
        }

        // Validar la cantidad solicitada.

        if ($cantidad < 1 || $cantidad > 100) {
            throw ValidationException::withMessages([
                'cantidad' =>
                    'La cantidad debe estar entre 1 y 100.',
            ]);
        }

        $codigos = [];

        $correlativo = $categoria->ultimo_correlativo;

        // Buscar los próximos códigos disponibles
        // sin modificar el correlativo almacenado.

        for ($i = 0; $i < $cantidad; $i++) {

            $correlativo = $this->buscarCorrelativoDisponible(
                $categoria->prefijo,
                $correlativo
            );

            $codigos[] = $this->formatear(
                $categoria->prefijo,
                $correlativo
            );
        }

        return $codigos;
    }

    // =====================================================
    // BUSCAR CORRELATIVO DISPONIBLE
    // =====================================================

    private function buscarCorrelativoDisponible(
        string $prefijo,
        int $ultimoCorrelativo
    ): int {
        $correlativo = $ultimoCorrelativo;

        do {
            // Incrementar el correlativo.

            $correlativo++;

            // Construir el código candidato.

            $codigo = $this->formatear(
                $prefijo,
                $correlativo
            );

            // Comprobar si el código ya existe,
            // incluyendo los activos dados de baja.

            $existe = Activo::withTrashed()
                ->where('codigo_inventario', $codigo)
                ->exists();

        } while ($existe);

        return $correlativo;
    }

    // =====================================================
    // FORMATEAR CÓDIGO DE INVENTARIO
    // =====================================================

    private function formatear(
        string $prefijo,
        int $correlativo
    ): string {
        return sprintf(
            '%s-%04d',
            $prefijo,
            $correlativo
        );
    }
}