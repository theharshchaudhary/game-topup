<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('games', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('title', 160);
            $table->string('publisher', 160)->default('');
            $table->string('genre', 60)->index();
            $table->text('description')->nullable();
            $table->string('currency_name', 80)->default('');
            $table->string('currency_icon', 32)->default('');
            $table->string('cover_image', 2048)->default('');
            $table->string('banner_image', 2048)->default('');
            $table->string('icon_image', 2048)->default('');
            $table->boolean('featured')->default(false);
            $table->boolean('popular')->default(false);
            $table->boolean('active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->decimal('ratings', 2, 1)->default(0);
            $table->string('players_online', 60)->default('');
            $table->boolean('requires_user_id')->default(true);
            $table->string('user_id_label', 60)->default('Player ID');
            $table->string('user_id_placeholder', 120)->default('');
            $table->string('user_id_help', 500)->default('');
            $table->string('user_id_format', 20)->default('numeric');
            $table->boolean('requires_server_id')->default(false);
            $table->json('server_options')->nullable();
            $table->string('meta_title', 160)->nullable();
            $table->string('meta_description', 320)->nullable();
            $table->boolean('noindex')->default(false);
            $table->timestamps();
        });

        Schema::create('denominations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id')->constrained()->cascadeOnDelete();
            $table->string('name', 160);
            $table->unsignedInteger('amount')->default(0);
            $table->decimal('price', 14, 2);
            $table->string('bonus', 120)->nullable();
            $table->string('badge', 60)->nullable();
            $table->boolean('active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('category', 60);
            $table->string('name', 120);
            $table->string('provider', 60)->default('');
            $table->decimal('fee_flat', 14, 2)->default(0);
            $table->decimal('fee_percent', 5, 2)->default(0);
            $table->text('instructions')->nullable();
            $table->string('image', 2048)->default('');
            $table->boolean('active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('promo_codes', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('type', 10);
            $table->decimal('value', 14, 2);
            $table->decimal('min_spend', 14, 2)->default(0);
            $table->decimal('max_discount', 14, 2)->nullable();
            $table->unsignedInteger('usage_limit')->default(0);
            $table->boolean('active')->default(true);
            $table->date('expires_at')->nullable();
            $table->timestamps();
        });

        // Orders snapshot names and prices so later catalogue edits never rewrite history.
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();
            $table->string('status', 20)->default('pending')->index();
            $table->decimal('subtotal', 14, 2);
            $table->decimal('fee', 14, 2)->default(0);
            $table->decimal('discount', 14, 2)->default(0);
            $table->decimal('total', 14, 2);
            $table->foreignId('payment_method_id')->nullable()->constrained()->nullOnDelete();
            $table->string('payment_method_name', 120);
            $table->text('payment_instructions')->nullable();
            $table->string('payment_image', 2048)->default('');
            $table->foreignId('promo_code_id')->nullable()->constrained()->nullOnDelete();
            $table->string('promo_code', 40)->nullable();
            $table->string('contact_email', 190)->index();
            $table->timestamps();
            $table->index('created_at');
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('denomination_id')->nullable()->constrained()->nullOnDelete();
            $table->string('game_title', 160);
            $table->string('game_icon', 2048)->default('');
            $table->string('denomination_name', 160);
            $table->unsignedInteger('quantity');
            $table->decimal('price', 14, 2);
            $table->string('player_id', 120)->nullable();
            $table->string('server_id', 120)->nullable();
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->string('group', 40)->primary();
            $table->longText('value');
            $table->timestamps();
        });

        Schema::create('pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('title', 160);
            $table->longText('body');
            $table->string('meta_title', 160)->nullable();
            $table->string('meta_description', 320)->nullable();
            $table->boolean('noindex')->default(false);
            $table->boolean('active')->default(true);
            $table->boolean('show_in_footer')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('email_logs', function (Blueprint $table) {
            $table->id();
            $table->string('recipient', 190);
            $table->string('subject', 255);
            $table->string('status', 20);
            $table->text('error')->nullable();
            $table->timestamp('created_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        foreach (['email_logs', 'pages', 'settings', 'order_items', 'orders', 'promo_codes', 'payment_methods', 'denominations', 'games'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
