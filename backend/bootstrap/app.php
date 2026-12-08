<?php

use App\Http\Middleware\AdminOnly;
use App\Http\Middleware\EnsureAccountIsApproved;
use App\Http\Middleware\TrainerOnly;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'admin' => AdminOnly::class,
            'approved' => EnsureAccountIsApproved::class,
            'trainer' => TrainerOnly::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // API requests always get JSON errors (never a redirect to a login page).
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $e) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();
