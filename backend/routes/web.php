<?php

use App\Http\Controllers\SiteController;
use Illuminate\Support\Facades\Route;

Route::get('sitemap.xml', [SiteController::class, 'sitemap']);
Route::get('robots.txt', [SiteController::class, 'robots']);
Route::get('{key}.txt', [SiteController::class, 'indexNowKey'])->where('key', '[a-z0-9]{32}');

// Every other path is a screen of the browser app.
Route::get('{path?}', [SiteController::class, 'app'])->where('path', '.*');
