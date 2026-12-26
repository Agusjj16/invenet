<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CategoriaSeeder extends Seeder
{
    public function run(): void
    {
        $categorias = [
            [
                'nombre' => 'CPU',
                'prefijo' => 'CPU',
            ],
            [
                'nombre' => 'Monitor',
                'prefijo' => 'MON',
            ],
            [
                'nombre' => 'Televisor',
                'prefijo' => 'TV',
            ],
            [
                'nombre' => 'Proyector',
                'prefijo' => 'PRO',
            ],
            [
                'nombre' => 'Switch',
                'prefijo' => 'SW',
            ],
            [
                'nombre' => 'Router',
                'prefijo' => 'RTR',
            ],
            [
                'nombre' => 'Netbook',
                'prefijo' => 'NET',
            ],
        ];

        foreach ($categorias as $categoria) {
            DB::table('categorias')->insert([
                'nombre' => $categoria['nombre'],
                'prefijo' => $categoria['prefijo'],
                'ultimo_correlativo' => 0,
                'activo' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}