<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PageResource;
use App\Models\Page;
use App\Services\IndexNow;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PageController extends Controller
{
    public function __construct(private IndexNow $indexNow) {}

    public function index()
    {
        return PageResource::collection(Page::orderBy('sort_order')->orderBy('id')->get());
    }

    public function store(Request $request)
    {
        return $this->save($request, new Page)->response()->setStatusCode(201);
    }

    public function update(Request $request, Page $page)
    {
        return $this->save($request, $page);
    }

    public function destroy(Page $page)
    {
        $page->delete();
        $this->indexNow->changed("/page/{$page->slug}");

        return response()->noContent();
    }

    private function save(Request $request, Page $page): PageResource
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/', Rule::unique('pages')->ignore($page)],
            'body' => ['required', 'string', 'max:100000'],
            'metaTitle' => ['nullable', 'string', 'max:160'],
            'metaDescription' => ['nullable', 'string', 'max:320'],
            'noindex' => ['required', 'boolean'],
            'active' => ['required', 'boolean'],
            'showInFooter' => ['required', 'boolean'],
            'sortOrder' => ['required', 'integer', 'min:0', 'max:100000'],
        ], ['slug.regex' => 'The slug may only contain lowercase letters, numbers and single hyphens.']);
        $page->fill([
            'title' => $data['title'],
            'slug' => $data['slug'],
            'body' => $data['body'],
            'meta_title' => $data['metaTitle'] ?? null,
            'meta_description' => $data['metaDescription'] ?? null,
            'noindex' => $data['noindex'],
            'active' => $data['active'],
            'show_in_footer' => $data['showInFooter'],
            'sort_order' => $data['sortOrder'],
        ])->save();
        $this->indexNow->changed("/page/{$page->slug}");

        return new PageResource($page);
    }
}
