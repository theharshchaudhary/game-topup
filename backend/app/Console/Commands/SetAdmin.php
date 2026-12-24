<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class SetAdmin extends Command
{
    protected $signature = 'admin:set {email}';

    protected $description = 'Create an admin, or reset the password of an existing one';

    public function handle(): int
    {
        $password = (string) $this->secret('New password (at least 10 characters)');
        if (mb_strlen($password) < 10) {
            $this->error('The password must be at least 10 characters.');

            return self::FAILURE;
        }
        $user = User::firstOrNew(['email' => $this->argument('email')]);
        $user->name ??= 'Store Admin';
        $user->password = $password;
        $user->save();
        $user->tokens()->delete();
        $this->info("Admin {$user->email} is ready.");

        return self::SUCCESS;
    }
}
