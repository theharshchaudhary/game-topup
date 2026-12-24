<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** Published in the README, so the panel nags until it is replaced. */
    public const DEMO_PASSWORD = 'admin123';

    public function login(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string', 'max:200']]);

        $key = 'login:'.Str::lower($data['email']).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages(['email' => 'Too many attempts. Try again in '.RateLimiter::availableIn($key).' seconds.']);
        }

        $user = User::firstWhere('email', $data['email']);
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($key);
            throw ValidationException::withMessages(['email' => 'Incorrect email or password.']);
        }
        RateLimiter::clear($key);

        $user->tokens()->where('expires_at', '<', now())->delete();
        $token = $user->createToken('admin', ['*'], now()->addHours(config('store.admin.token_hours')));

        return response()->json(['token' => $token->plainTextToken, 'user' => $this->profile($user)]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(Request $request)
    {
        return response()->json($this->profile($request->user()));
    }

    public function update(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users')->ignore($user)],
            'currentPassword' => ['required', 'string'],
            'newPassword' => ['nullable', 'string', 'max:200', Password::min(10)],
        ]);
        if (! Hash::check($data['currentPassword'], $user->password)) {
            throw ValidationException::withMessages(['currentPassword' => 'Your current password is incorrect.']);
        }

        $user->fill(['name' => $data['name'], 'email' => $data['email']]);
        if (filled($data['newPassword'] ?? null)) {
            $user->password = $data['newPassword'];
            // Sign out every other device.
            $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        }
        $user->save();

        return response()->json($this->profile($user));
    }

    private function profile(User $user): array
    {
        return ['name' => $user->name, 'email' => $user->email, 'usesDemoPassword' => Hash::check(self::DEMO_PASSWORD, $user->password)];
    }
}
