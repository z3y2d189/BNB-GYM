<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Blocks accounts that are pending, rejected, or suspended, even if they still hold an old token.
class EnsureAccountIsApproved
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->status !== 'approved') {
            return response()->json([
                'message' => 'Your account is not active.',
                'status' => $user?->status,
            ], 403);
        }

        return $next($request);
    }
}
