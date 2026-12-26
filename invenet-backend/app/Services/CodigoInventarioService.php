<?php

namespace App\Services;

use App\Models\Categoria;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use LogicException;

class CodigoInventarioService
{
    public function generar(int $categoriaId): string
    {
        // La generación debe realizarse dentro de una transacción.
        if (DB::transactionLevel() === 0) {
            throw new LogicException(
                'La generación del código requiere una transacción.'
            );
        }

        // Bloquear la categoría para evitar registros simultáneos.
        $categoria = Categoria::whereKey($categoriaId)
            ->lockForUpdate()
            ->firstOrFail();

        if (!$categoria->activo) {
            throw ValidationException::withMessages([
                'categoria_id' => 'La categoría seleccionada no está activa.',
            ]);
        }

        // Incrementar el correlativo.
        $categoria->ultimo_correlativo =
            $categoria->ultimo_correlativo + 1;

        // Generar el código.
        $codigo = $this->formatear(
            $categoria->prefijo,
            $categoria->ultimo_correlativo
        );

        // Actualizar el correlativo de la categoría.
        $categoria->save();

        return $codigo;
    }

    public function previsualizar(
        Categoria $categoria,
        int $cantidad = 1
    ): array {
        $codigos = [];

        for ($i = 1; $i <= $cantidad; $i++) {
            $codigos[] = $this->formatear(
                $categoria->prefijo,
                $categoria->ultimo_correlativo + $i
            );
        }

        return $codigos;
    }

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