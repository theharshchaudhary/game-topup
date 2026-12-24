<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\GameResource;
use App\Models\Game;
use App\Services\IndexNow;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class GameController extends Controller
{
    public function __construct(private IndexNow $indexNow) {}

    public function index()
    {
        return response()->json(Game::ordered()->with('denominations')->get()->map(fn ($g) => GameResource::admin($g)));
    }

    public function store(Request $request)
    {
        return response()->json($this->save($request, new Game), 201);
    }

    public function update(Request $request, Game $game)
    {
        return response()->json($this->save($request, $game));
    }

    public function destroy(Game $game)
    {
        $game->delete();
        $this->indexNow->changed("/game/{$game->slug}", '/games');

        return response()->noContent();
    }

    private function save(Request $request, Game $game): array
    {
        $image = ['nullable', 'string', 'max:2048', 'regex:~^(/(?!/)|https?://)~i'];
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/', Rule::unique('games')->ignore($game)],
            'publisher' => ['nullable', 'string', 'max:160'],
            'genre' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:5000'],
            'currencyName' => ['nullable', 'string', 'max:80'],
            'currencyIcon' => ['nullable', 'string', 'max:32'],
            'coverImage' => $image,
            'bannerImage' => $image,
            'iconImage' => $image,
            'featured' => ['required', 'boolean'],
            'popular' => ['required', 'boolean'],
            'active' => ['required', 'boolean'],
            'sortOrder' => ['required', 'integer', 'min:0', 'max:100000'],
            'ratings' => ['required', 'numeric', 'min:0', 'max:5'],
            'playersOnline' => ['nullable', 'string', 'max:60'],
            'requiresUserId' => ['required', 'boolean'],
            'userIdLabel' => ['nullable', 'string', 'max:60'],
            'userIdPlaceholder' => ['nullable', 'string', 'max:120'],
            'userIdHelp' => ['nullable', 'string', 'max:500'],
            'userIdFormat' => ['required', Rule::in(Game::USER_ID_FORMATS)],
            'requiresServerId' => ['required', 'boolean'],
            'serverOptions' => ['present', 'array', 'max:200'],
            'serverOptions.*' => ['required', 'string', 'max:120'],
            'metaTitle' => ['nullable', 'string', 'max:160'],
            'metaDescription' => ['nullable', 'string', 'max:320'],
            'noindex' => ['required', 'boolean'],
            'denominations' => ['present', 'array', 'max:200'],
            'denominations.*.id' => ['nullable', 'string'],
            'denominations.*.name' => ['required', 'string', 'max:160'],
            'denominations.*.amount' => ['required', 'integer', 'min:0', 'max:4000000000'],
            'denominations.*.price' => ['required', 'numeric', 'gt:0', 'max:999999999999'],
            'denominations.*.bonus' => ['nullable', 'string', 'max:120'],
            'denominations.*.badge' => ['nullable', 'string', 'max:60'],
            'denominations.*.active' => ['required', 'boolean'],
        ], [
            'slug.regex' => 'The slug may only contain lowercase letters, numbers and single hyphens.',
            'denominations.*.name.required' => 'Every package needs a name.',
            'denominations.*.price.gt' => 'Every package needs a price above zero.',
        ]);

        $oldSlug = $game->slug;
        DB::transaction(function () use ($data, $game) {
            $game->fill([
                'title' => $data['title'],
                'slug' => $data['slug'],
                'publisher' => $data['publisher'] ?? '',
                'genre' => $data['genre'],
                'description' => $data['description'] ?? '',
                'currency_name' => $data['currencyName'] ?? '',
                'currency_icon' => $data['currencyIcon'] ?? '',
                'cover_image' => $data['coverImage'] ?? '',
                'banner_image' => $data['bannerImage'] ?? '',
                'icon_image' => $data['iconImage'] ?? '',
                'featured' => $data['featured'],
                'popular' => $data['popular'],
                'active' => $data['active'],
                'sort_order' => $data['sortOrder'],
                'ratings' => $data['ratings'],
                'players_online' => $data['playersOnline'] ?? '',
                'requires_user_id' => $data['requiresUserId'],
                'user_id_label' => ($data['userIdLabel'] ?? '') ?: 'Player ID',
                'user_id_placeholder' => $data['userIdPlaceholder'] ?? '',
                'user_id_help' => $data['userIdHelp'] ?? '',
                'user_id_format' => $data['userIdFormat'],
                'requires_server_id' => $data['requiresServerId'],
                'server_options' => array_values($data['serverOptions']),
                'meta_title' => $data['metaTitle'] ?? null,
                'meta_description' => $data['metaDescription'] ?? null,
                'noindex' => $data['noindex'],
            ])->save();

            $existing = $game->denominations()->get()->keyBy('id');
            $kept = [];
            foreach ($data['denominations'] as $i => $row) {
                $denomination = $existing->get($row['id'] ?? '') ?? $game->denominations()->make();
                $denomination->fill([
                    'name' => $row['name'],
                    'amount' => $row['amount'],
                    'price' => $row['price'],
                    'bonus' => $row['bonus'] ?? null,
                    'badge' => $row['badge'] ?? null,
                    'active' => $row['active'],
                    'sort_order' => $i,
                ])->save();
                $kept[] = $denomination->id;
            }
            $game->denominations()->whereNotIn('id', $kept)->delete();
            // Package edits change the page too, so the sitemap date must move.
            $game->touch();
        });

        $this->indexNow->changed(...array_filter(["/game/{$game->slug}", $oldSlug && $oldSlug !== $game->slug ? "/game/{$oldSlug}" : null, '/games']));

        return GameResource::admin($game->load('denominations'));
    }
}
