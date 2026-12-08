<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnnouncementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_publish_announcements_for_members_and_trainers_to_read(): void
    {
        $admin = User::create([
            'name' => 'Gym Admin',
            'email' => 'announcement-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = User::create([
            'name' => 'Gym Member',
            'email' => 'announcement-member@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $trainer = User::create([
            'name' => 'Gym Trainer',
            'email' => 'announcement-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/announcements', [
                'title' => 'Gym competition',
                'body' => 'Registration is open this week.',
            ])
            ->assertCreated()
            ->assertJsonPath('announcement.title', 'Gym competition')
            ->assertJsonPath('announcement.admin.name', 'Gym Admin');

        $announcement = Announcement::firstOrFail();
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'announcement.published',
            'target_id' => $announcement->id,
        ]);

        foreach ([$member, $trainer] as $recipient) {
            $this->actingAs($recipient, 'sanctum')
                ->getJson('/api/announcements')
                ->assertOk()
                ->assertJsonPath('announcements.0.id', $announcement->id)
                ->assertJsonPath('announcements.0.body', 'Registration is open this week.');
        }
    }

    public function test_only_admins_can_publish_and_only_members_and_trainers_can_read(): void
    {
        $member = User::create([
            'name' => 'Member',
            'email' => 'announcement-only-member@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'announcement-only-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/admin/announcements', ['title' => 'No', 'body' => 'Not allowed.'])
            ->assertForbidden();

        Announcement::create([
            'admin_id' => $admin->id,
            'title' => 'Current news',
            'body' => 'For members and trainers only.',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/announcements')
            ->assertForbidden();

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/announcements?after_id=999999')
            ->assertOk()
            ->assertJsonCount(0, 'announcements');
    }

    public function test_announcement_title_and_message_are_required(): void
    {
        $admin = User::create([
            'name' => 'Validation Admin',
            'email' => 'announcement-validation-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/announcements', ['title' => ' ', 'body' => ' '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'body']);
    }
}
