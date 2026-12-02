<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Replace the shipped placeholder footer note with the developer credit URL.
 *
 * Only replaces the exact default string (`Built with Precision & Care.`) so
 * any custom closing note an admin wrote is left alone.
 */
return new class extends Migration
{
    private const OLD_DEFAULT = 'Built with Precision & Care.';

    private const NEW_DEFAULT = 'Built by [Software Store](https://softwarestore.dev/)';

    public function up(): void
    {
        DB::table('site_settings')
            ->where('key', 'footer_note')
            ->where('value', self::OLD_DEFAULT)
            ->update([
                'value' => self::NEW_DEFAULT,
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
        DB::table('site_settings')
            ->where('key', 'footer_note')
            ->where('value', self::NEW_DEFAULT)
            ->update([
                'value' => self::OLD_DEFAULT,
                'updated_at' => now(),
            ]);
    }
};
