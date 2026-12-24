<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class UploadController extends Controller
{
    public function store(Request $request)
    {
        // SVG is left out on purpose: it can carry scripts.
        $request->validate(['file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'dimensions:max_width=6000,max_height=6000', 'max:5120']]);
        $path = $request->file('file')->store(now()->format('Y/m'), 'uploads');

        return response()->json(['url' => "/uploads/{$path}"], 201);
    }
}
