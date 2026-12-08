<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Announcement;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    public function index(Request $request)
    {
        abort_unless(in_array($request->user()->role, ['member', 'trainer'], true), 403);

        $filters = $request->validate([
            'after_id' => ['sometimes', 'integer', 'min:0'],
        ]);
        $query = Announcement::with('admin:id,name');

        if (isset($filters['after_id'])) {
            $announcements = $query
                ->where('id', '>', $filters['after_id'])
                ->orderBy('id')
                ->limit(100)
                ->get();
        } else {
            $announcements = $query
                ->orderByDesc('id')
                ->limit(50)
                ->get()
                ->reverse()
                ->values();
        }

        return response()->json(['announcements' => $announcements]);
    }

    public function adminIndex()
    {
        return response()->json([
            'announcements' => Announcement::with('admin:id,name')
                ->latest('id')
                ->limit(50)
                ->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $data['title'] = trim($data['title']);
        $data['body'] = trim($data['body']);

        if ($data['title'] === '' || $data['body'] === '') {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'body' => ['Enter an announcement title and message.'],
            ]);
        }

        $announcement = Announcement::create([
            'admin_id' => $request->user()->id,
            ...$data,
        ]);
        AdminAction::record($request->user(), 'announcement.published', $announcement, $announcement->title);

        return response()->json([
            'message' => 'Announcement published.',
            'announcement' => $announcement->load('admin:id,name'),
        ], 201);
    }
}
