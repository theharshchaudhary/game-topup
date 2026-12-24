<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Throwable;

/** Reads and writes the admin-editable settings declared in config/store.php. */
class Settings
{
    private const CACHE_KEY = 'store.settings';

    /** All values of a group, with defaults filled in. Secrets stay encrypted. */
    public function group(string $group): array
    {
        $stored = $this->stored()[$group] ?? [];
        $values = [];
        foreach ($this->fields($group) as $key => $field) {
            $values[$key] = array_key_exists($key, $stored) ? $stored[$key] : $field['default'];
        }

        return $values;
    }

    /** One value, as "group.key". */
    public function get(string $path): mixed
    {
        [$group, $key] = explode('.', $path, 2);

        return $this->group($group)[$key] ?? null;
    }

    /** Decrypts a secret field. Returns '' when unset or when APP_KEY has changed. */
    public function secret(string $path): string
    {
        $value = $this->get($path);
        if (! is_string($value) || $value === '') {
            return '';
        }
        try {
            return Crypt::decryptString($value);
        } catch (Throwable $e) {
            report($e);

            return '';
        }
    }

    /** Everything the storefront needs. Private groups are never included. */
    public function public(): array
    {
        $out = [];
        foreach (config('store.groups') as $name => $group) {
            if ($group['public']) {
                $out[$name] = $this->group($name);
            }
        }

        return $out;
    }

    /** Field definitions and current values for the admin forms, with secrets blanked. */
    public function forAdmin(): array
    {
        $out = [];
        foreach (config('store.groups') as $name => $group) {
            $values = $this->group($name);
            $fields = [];
            foreach ($group['fields'] as $key => $field) {
                if ($field['type'] === 'secret') {
                    $field['isSet'] = $values[$key] !== '';
                    $values[$key] = '';
                }
                $fields[] = $this->describe($key, $field);
            }
            $out[] = ['key' => $name, 'label' => $group['label'], 'help' => $group['help'] ?? null, 'fields' => $fields, 'values' => $values];
        }

        return $out;
    }

    /** Validates and stores a whole group. A blank secret keeps the stored one. */
    public function update(string $group, array $input): void
    {
        $fields = $this->fields($group);
        $rules = $labels = [];
        foreach ($fields as $key => $field) {
            $this->collectRules($key, $field, $rules, $labels);
        }
        // Laravel turns blank strings into null; settings treat both as ''.
        $data = Validator::make($input, $rules, [], $labels)->validate();

        $current = $this->group($group);
        $values = [];
        foreach ($fields as $key => $field) {
            $values[$key] = match (true) {
                $field['type'] === 'secret' => filled($data[$key] ?? null) ? Crypt::encryptString($data[$key]) : $current[$key],
                ! array_key_exists($key, $data) => $current[$key],
                default => $this->normalize($field, $data[$key]),
            };
        }

        Setting::updateOrCreate(['group' => $group], ['value' => $values]);
        $this->flush();
    }

    public function has(string $group): bool
    {
        return config("store.groups.{$group}") !== null;
    }

    public function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public function money(float $value): string
    {
        $s = $this->group('general');
        $separators = ['dot' => '.', 'comma' => ',', 'space' => ' ', 'none' => ''];
        $number = number_format($value, (int) $s['currencyDecimals'], $separators[$s['decimalSeparator']], $separators[$s['thousandsSeparator']]);

        return match ($s['currencyPosition']) {
            'before' => $s['currencySymbol'].$number,
            'after' => $number.$s['currencySymbol'],
            'after-space' => $number.' '.$s['currencySymbol'],
            default => $s['currencySymbol'].' '.$number,
        };
    }

    public function decimals(): int
    {
        return (int) $this->get('general.currencyDecimals');
    }

    private function fields(string $group): array
    {
        return config("store.groups.{$group}.fields") ?? [];
    }

    private function stored(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, fn () => Setting::all()->pluck('value', 'group')->all());
    }

    private function describe(string $key, array $field): array
    {
        $field['key'] = $key;
        if (isset($field['options'])) {
            $field['options'] = array_map(
                fn ($value, $label) => ['value' => (string) $value, 'label' => $label],
                array_keys($field['options']),
                $field['options'],
            );
        }
        if (isset($field['fields'])) {
            $field['fields'] = array_map(fn ($k, $f) => $this->describe($k, $f), array_keys($field['fields']), $field['fields']);
        }

        return $field;
    }

    private function collectRules(string $path, array $field, array &$rules, array &$labels): void
    {
        $labels[$path] = $field['label'];
        $presence = ($field['required'] ?? false) ? 'required' : 'nullable';
        $format = $this->formatRules($field['format'] ?? null);

        switch ($field['type']) {
            case 'boolean':
                $rules[$path] = ['required', 'boolean'];
                break;
            case 'number':
                $rules[$path] = ['required', ($field['integer'] ?? false) ? 'integer' : 'numeric', 'min:'.($field['min'] ?? 0), 'max:'.($field['max'] ?? 1000000)];
                break;
            case 'color':
                $rules[$path] = ['required', 'regex:/^#[0-9a-fA-F]{6}$/'];
                break;
            case 'select':
                $rules[$path] = ['required', Rule::in(array_map('strval', array_keys($field['options'])))];
                break;
            case 'tags':
                $rules[$path] = ['present', 'array', 'max:100'];
                $rules[$path.'.*'] = ['required', 'string', 'max:500', ...$format];
                $labels[$path.'.*'] = $field['label'];
                break;
            case 'list':
                $rules[$path] = ['present', 'array', 'max:30'];
                foreach ($field['fields'] as $key => $child) {
                    $this->collectRules("{$path}.*.{$key}", $child, $rules, $labels);
                }
                break;
            case 'image':
                $rules[$path] = ['nullable', 'string', 'max:2048', ...$this->formatRules('image')];
                break;
            default:
                $long = in_array($field['type'], ['textarea', 'markdown'], true);
                $rules[$path] = [$presence, 'string', 'max:'.($field['max'] ?? ($long ? 10000 : 255)), ...$format];
        }
    }

    private function formatRules(?string $format): array
    {
        return match ($format) {
            'email' => ['email:rfc'],
            'url' => ['url:http,https'],
            'timezone' => ['timezone:all'],
            'currency' => ['regex:/^[A-Z]{3}$/'],
            'ga' => ['regex:/^[A-Z]{1,4}-[A-Z0-9-]+$/'],
            // Site paths, web addresses and contact links. Blocks javascript: and data: URLs.
            'link' => ['regex:~^(/(?!/)|https?://|mailto:|tel:)~i'],
            'image' => ['regex:~^(/(?!/)|https?://)~i'],
            default => [],
        };
    }

    private function normalize(array $field, mixed $value): mixed
    {
        return match ($field['type']) {
            'boolean' => (bool) $value,
            'number' => ($field['integer'] ?? false) ? (int) $value : (float) $value,
            'tags' => array_values($value ?? []),
            'list' => array_values(array_map(function ($row) use ($field) {
                $clean = [];
                foreach ($field['fields'] as $key => $child) {
                    $clean[$key] = $this->normalize($child, $row[$key] ?? null);
                }

                return $clean;
            }, $value ?? [])),
            default => (string) ($value ?? ''),
        };
    }
}
