<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('orders:expire')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
