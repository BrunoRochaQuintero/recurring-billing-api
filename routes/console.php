<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('billing:process-due')
    ->hourly()
    ->withoutOverlapping();
