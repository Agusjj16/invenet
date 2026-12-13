<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->rol?->nombre !== 'Administrador') {
            return response()->json([
                'message' => 'No tiene permiso para acceder al dashboard.',
            ], 403);
        }

        return response()->json([
            'usuario' => [
                'nombre' => $usuario->nombre,
                'apellido' => $usuario->apellido,
                'rol' => $usuario->rol->nombre,
            ],

            'activos' => $this->estadisticasActivos(),
            'reportes' => $this->estadisticasReportes(),
            'ordenes' => $this->estadisticasOrdenes(),
            'mantenimiento' => $this->estadisticasMantenimiento(),

            'actualizado_en' => now()->toIso8601String(),
        ]);
    }

    // =====================================================
    // ESTADÍSTICAS DE ACTIVOS
    // =====================================================

    private function estadisticasActivos(): array
    {
        $totalActivos = Activo::count();

        $dadosDeBaja = Activo::onlyTrashed()->count();

        $activosPorEstado = Activo::query()
            ->join(
                'estados_activo',
                'activos.estado_id',
                '=',
                'estados_activo.id'
            )
            ->selectRaw(
                'estados_activo.nombre as estado, COUNT(*) as total'
            )
            ->groupBy(
                'estados_activo.id',
                'estados_activo.nombre'
            )
            ->get();

        $cantidadEstado = function ($estado) use ($activosPorEstado) {
            return (int) (
                $activosPorEstado
                    ->firstWhere('estado', $estado)
                    ?->total ?? 0
            );
        };

        $operativos = $cantidadEstado('Operativo');

        $conAnomalias = $cantidadEstado('Con anomalía');

        $enReparacion = $cantidadEstado('En reparación');

        $porcentajeOperatividad = $totalActivos > 0
            ? round(($operativos / $totalActivos) * 100, 1)
            : null;

        $activosPorCategoria = Activo::query()
            ->join(
                'categorias',
                'activos.categoria_id',
                '=',
                'categorias.id'
            )
            ->selectRaw(
                'categorias.nombre as categoria, COUNT(*) as total'
            )
            ->groupBy(
                'categorias.id',
                'categorias.nombre'
            )
            ->orderByDesc('total')
            ->get();

        return [
            'total' => $totalActivos,

            'total_historico' => $totalActivos + $dadosDeBaja,

            'operativos' => $operativos,

            'con_anomalias' => $conAnomalias,

            'en_reparacion' => $enReparacion,

            'dados_de_baja' => $dadosDeBaja,

            'requieren_atencion' => $conAnomalias + $enReparacion,

            'porcentaje_operatividad' => $porcentajeOperatividad,

            'por_estado' => $activosPorEstado,

            'por_categoria' => $activosPorCategoria,
        ];
    }

    // =====================================================
    // ESTADÍSTICAS DE REPORTES
    // =====================================================

    private function estadisticasReportes(): array
    {
        $reportesPorEstado = DB::table('reportes_anomalias')
            ->join(
                'estados_reporte',
                'reportes_anomalias.estado_reporte_id',
                '=',
                'estados_reporte.id'
            )
            ->selectRaw(
                'estados_reporte.nombre as estado, COUNT(*) as total'
            )
            ->groupBy(
                'estados_reporte.id',
                'estados_reporte.nombre'
            )
            ->get();

        $cantidadEstado = function ($estado) use ($reportesPorEstado) {
            return (int) (
                $reportesPorEstado
                    ->firstWhere('estado', $estado)
                    ?->total ?? 0
            );
        };

        $pendientes = $cantidadEstado('Pendiente');

        $enRevision = $cantidadEstado('En revisión');

        $derivados = $cantidadEstado('Derivado a reparación');

        $cerrados = $cantidadEstado('Cerrado');

        return [
            'total' => (int) $reportesPorEstado->sum('total'),

            'pendientes' => $pendientes,

            'en_revision' => $enRevision,

            'derivados' => $derivados,

            'cerrados' => $cerrados,

            'abiertos' => $pendientes + $enRevision + $derivados,
        ];
    }

    // =====================================================
    // ESTADÍSTICAS DE ÓRDENES
    // =====================================================

    private function estadisticasOrdenes(): array
    {
        $consulta = DB::table('ordenes_reparacion')
            ->join(
                'estados_orden',
                'ordenes_reparacion.estado_orden_id',
                '=',
                'estados_orden.id'
            );

        $ordenesPorEstado = (clone $consulta)
            ->selectRaw(
                'estados_orden.nombre as estado, COUNT(*) as total'
            )
            ->groupBy(
                'estados_orden.id',
                'estados_orden.nombre'
            )
            ->get();

        $cantidadEstado = function ($estado) use ($ordenesPorEstado) {
            return (int) (
                $ordenesPorEstado
                    ->firstWhere('estado', $estado)
                    ?->total ?? 0
            );
        };

        $porRecibir = (clone $consulta)
            ->where('estados_orden.nombre', 'Pendiente')
            ->whereNull('ordenes_reparacion.fecha_recepcion')
            ->count();

        $porIniciar = (clone $consulta)
            ->where('estados_orden.nombre', 'Pendiente')
            ->whereNotNull('ordenes_reparacion.fecha_recepcion')
            ->whereNull('ordenes_reparacion.fecha_inicio')
            ->count();

        $pendientes = $cantidadEstado('Pendiente');

        $enProceso = $cantidadEstado('En proceso');

        $finalizadas = $cantidadEstado('Finalizada');

        return [
            'total' => (int) $ordenesPorEstado->sum('total'),

            'pendientes' => $pendientes,

            'por_recibir' => $porRecibir,

            'por_iniciar' => $porIniciar,

            'en_proceso' => $enProceso,

            'finalizadas' => $finalizadas,

            'abiertas' => $pendientes + $enProceso,
        ];
    }

    // =====================================================
    // ESTADÍSTICAS DE MANTENIMIENTO
    // =====================================================

    private function estadisticasMantenimiento(): array
    {
        $ordenesFinalizadas = DB::table('ordenes_reparacion')
            ->join(
                'estados_orden',
                'ordenes_reparacion.estado_orden_id',
                '=',
                'estados_orden.id'
            )
            ->where('estados_orden.nombre', 'Finalizada');

        // Duración promedio de las reparaciones finalizadas.
        $duracion = (clone $ordenesFinalizadas)
            ->whereNotNull('fecha_inicio')
            ->whereNotNull('fecha_finalizacion')
            ->whereColumn(
                'fecha_finalizacion',
                '>=',
                'fecha_inicio'
            )
            ->selectRaw('
                AVG(
                    TIMESTAMPDIFF(
                        SECOND,
                        fecha_inicio,
                        fecha_finalizacion
                    )
                ) / 3600 as promedio_horas,
                COUNT(*) as cantidad
            ')
            ->first();

        $promedioHoras = $duracion?->promedio_horas !== null
            ? round((float) $duracion->promedio_horas, 1)
            : null;

        // Últimos seis meses, incluyendo el mes actual.
        $desde = now()->startOfMonth()->subMonths(5);

        $hasta = now()->startOfMonth()->addMonth();

        $reportesMensuales = DB::table('reportes_anomalias')
            ->where('fecha_reporte', '>=', $desde)
            ->where('fecha_reporte', '<', $hasta)
            ->selectRaw("
                DATE_FORMAT(fecha_reporte, '%Y-%m') as periodo,
                COUNT(*) as total
            ")
            ->groupBy('periodo')
            ->pluck('total', 'periodo');

        $reparacionesMensuales = (clone $ordenesFinalizadas)
            ->where('fecha_finalizacion', '>=', $desde)
            ->where('fecha_finalizacion', '<', $hasta)
            ->selectRaw("
                DATE_FORMAT(fecha_finalizacion, '%Y-%m') as periodo,
                COUNT(*) as total
            ")
            ->groupBy('periodo')
            ->pluck('total', 'periodo');

        $evolucionMensual = [];

        for ($i = 0; $i < 6; $i++) {
            $fecha = $desde->copy()->addMonths($i);

            $periodo = $fecha->format('Y-m');

            $evolucionMensual[] = [
                'periodo' => $periodo,

                'mes' => $fecha
                    ->locale('es')
                    ->translatedFormat('M Y'),

                'reportes' => (int) (
                    $reportesMensuales->get($periodo, 0)
                ),

                'finalizadas' => (int) (
                    $reparacionesMensuales->get($periodo, 0)
                ),
            ];
        }

        return [
            'promedio_horas_reparacion' => $promedioHoras,

            'reparaciones_evaluadas' => (int) (
                $duracion?->cantidad ?? 0
            ),

            'evolucion_mensual' => $evolucionMensual,
        ];
    }
}