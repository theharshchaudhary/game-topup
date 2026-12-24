<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected function asAdmin(): static
    {
        Sanctum::actingAs(User::first());

        return $this;
    }

    /** Saves a settings group through the API, changing only the given keys. */
    protected function saveSettings(string $group, array $changes): \Illuminate\Testing\TestResponse
    {
        $current = collect($this->asAdmin()->getJson('/api/admin/settings')->json())->firstWhere('key', $group)['values'];

        return $this->putJson("/api/admin/settings/{$group}", array_merge($current, $changes));
    }
}
