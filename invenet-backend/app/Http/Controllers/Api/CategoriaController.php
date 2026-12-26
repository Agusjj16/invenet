<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activo;
use App\Models\Categoria;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use App\Services\CodigoInventarioService;

class CategoriaController extends Controller
{
    // Catálogo activo para formularios de activos
    public function index()
    {
        return response()->json(
            Categoria::where('activo', true)
                ->orderBy('nombre')
                ->get()
        );
    }

    public function proximosCodigos(
        Request $request,
        Categoria $categoria,
        CodigoInventarioService $codigoService
    ) {
        $datos = $request->validate([
            'cantidad' => [
                'sometimes',
                'integer',
                'min:1',
                'max:100',
            ],
        ]);

        if (!$categoria->activo) {
            return response()->json([
                'message' => 'La categoría seleccionada no está activa.',
            ], 422);
        }

        $cantidad = $datos['cantidad'] ?? 1;

        return response()->json([
            'categoria_id' => $categoria->id,
            'prefijo' => $categoria->prefijo,
            'ultimo_correlativo' => $categoria->ultimo_correlativo,
            'codigos' => $codigoService->previsualizar(
                $categoria,
                $cantidad
            ),
        ]);
    }

    // Catálogo completo para administración
    public function todas()
    {
        return response()->json(
            Categoria::orderBy('nombre')->get()
        );
    }

    public function show(Categoria $categoria)
    {
        return response()->json(
            $categoria->load('caracteristicas')
        );
    }

    public function store(Request $request)
    {
        // Normalizar el prefijo de la categoría.
        if (is_string($request->input('prefijo'))) {
            $request->merge([
                'prefijo' => strtoupper(
                    trim($request->input('prefijo'))
                ),
            ]);
        }

        $datos = $request->validate([
            'nombre' => [
                'required',
                'string',
                'max:100',
                Rule::unique('categorias', 'nombre'),
            ],

            'prefijo' => [
                'required',
                'string',
                'max:10',
                'regex:/\A[A-Z0-9]+\z/',
                Rule::unique('categorias', 'prefijo'),
            ],

            'descripcion' => [
                'nullable',
                'string',
                'max:255',
            ],

            'ultimo_correlativo' => ['missing'],
        ]);

        $categoria = Categoria::create($datos);

        return response()->json([
            'message' => 'Categoría creada correctamente.',
            'categoria' => $categoria->fresh(),
        ], 201);
    }

    public function update(
    Request $request,
    Categoria $categoria
    ) {
        // Normalizar el prefijo recibido.
        if (is_string($request->input('prefijo'))) {
            $request->merge([
                'prefijo' => strtoupper(
                    trim($request->input('prefijo'))
                ),
            ]);
        }

        $datos = $request->validate([
            'nombre' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('categorias', 'nombre')
                    ->ignore($categoria->id),
            ],

            'prefijo' => [
                'sometimes',
                'required',
                'string',
                'max:10',
                'regex:/\A[A-Z0-9]+\z/',
                Rule::unique('categorias', 'prefijo')
                    ->ignore($categoria->id),
            ],

            'descripcion' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            // El correlativo es administrado por el sistema.
            'ultimo_correlativo' => ['missing'],
        ]);

        return DB::transaction(function () use (
            $categoria,
            $datos
        ) {
            // Bloquear la categoría durante la modificación.
            $categoria = Categoria::whereKey($categoria->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Actualizar únicamente los datos permitidos.
            $categoria->update($datos);

            return response()->json([
                'message' => 'Categoría actualizada correctamente.',
                'categoria' => $categoria->fresh(),
            ]);
        }, 3);
    }

    // Desactivar solo si no tiene activos asociados
    public function destroy(Categoria $categoria)
    {
        return DB::transaction(function () use ($categoria) {
            $categoria = Categoria::whereKey($categoria->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!$categoria->activo) {
                return response()->json([
                    'message' => 'La categoría ya está desactivada.',
                ], 422);
            }

            $cantidadActivos = Activo::withTrashed()
                ->where('categoria_id', $categoria->id)
                ->count();

            if ($cantidadActivos > 0) {
                return response()->json([
                    'message' =>
                        "No se puede desactivar esta categoría porque tiene {$cantidadActivos} activo(s) asociado(s), incluidos los dados de baja.",
                ], 422);
            }

            $categoria->update([
                'activo' => false,
            ]);

            return response()->json([
                'message' => 'Categoría desactivada correctamente.',
                'categoria' => $categoria->fresh(),
            ]);
        });
    }

    // Reactivar una categoría desactivada
    public function reactivar(Categoria $categoria)
    {
        if ($categoria->activo) {
            return response()->json([
                'message' => 'La categoría ya está activa.',
            ], 422);
        }

        $categoria->update([
            'activo' => true,
        ]);

        return response()->json([
            'message' => 'Categoría reactivada correctamente.',
            'categoria' => $categoria->fresh(),
        ]);
    }
}
