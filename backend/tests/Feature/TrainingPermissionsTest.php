<?php

namespace Tests\Feature;

use App\Models\TrainingRequest;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TrainingPermissionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_change_member_role_to_trainer(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin-role@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = User::create([
            'name' => 'Future Trainer',
            'email' => 'future-trainer@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->id.'/role', ['role' => 'trainer'])
            ->assertOk()
            ->assertJsonPath('user.role', 'trainer');

        $this->assertSame('trainer', $member->fresh()->role);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'user.role.changed',
            'target_id' => $member->id,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/actions')
            ->assertOk()
            ->assertJsonPath('actions.data.0.action', 'user.role.changed');

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/admin/actions')
            ->assertForbidden();
    }

    public function test_trainer_only_sees_accepted_members(): void
    {
        $trainer = User::create([
            'name' => 'Trainer',
            'email' => 'trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);
        $accepted = User::create([
            'name' => 'Accepted Member',
            'email' => 'accepted@example.com',
            'phone' => '01012345678',
            'height' => 178,
            'weight' => 75,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $other = User::create([
            'name' => 'Other Member',
            'email' => 'other@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $acceptedRequest = TrainingRequest::create([
            'member_id' => $accepted->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);
        $pendingRequest = TrainingRequest::create([
            'member_id' => $other->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.phone', null)
            ->assertJsonPath('user.height', null)
            ->assertJsonPath('user.weight', null);

        $this->actingAs($trainer, 'sanctum')
            ->patchJson('/api/auth/profile', [
                'phone' => '01011112222',
                'height' => 182,
                'weight' => 84,
            ])
            ->assertOk()
            ->assertJsonPath('user.phone', '01011112222')
            ->assertJsonPath('user.height', '182.00')
            ->assertJsonPath('user.weight', '84.00');

        $this->actingAs($accepted, 'sanctum')
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.phone', '01012345678')
            ->assertJsonPath('user.height', '178.00')
            ->assertJsonPath('user.weight', '75.00');

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/members')
            ->assertOk()
            ->assertJsonCount(1, 'members')
            ->assertJsonPath('members.0.id', $accepted->id)
            ->assertJsonPath('members.0.phone', '01012345678')
            ->assertJsonPath('members.0.height', '178.00')
            ->assertJsonPath('members.0.weight', '75.00');

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/members/'.$accepted->id)
            ->assertOk()
            ->assertJsonPath('member.id', $accepted->id)
            ->assertJsonPath('member.phone', '01012345678')
            ->assertJsonPath('member.height', '178.00')
            ->assertJsonPath('member.weight', '75.00');

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/members/'.$other->id)
            ->assertNotFound();

        $requestList = $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/requests')
            ->assertOk()
            ->json('requests');
        $this->assertArrayHasKey('member', collect($requestList)->firstWhere('id', $acceptedRequest->id) ?? []);
        $this->assertArrayNotHasKey('member', collect($requestList)->firstWhere('id', $pendingRequest->id) ?? []);
    }

    public function test_member_can_cancel_only_their_own_pending_training_request(): void
    {
        $member = User::create([
            'name' => 'Request Member',
            'email' => 'cancel-own-request@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $otherMember = User::create([
            'name' => 'Other Member',
            'email' => 'cancel-other-request@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $trainer = User::create([
            'name' => 'Request Trainer',
            'email' => 'cancel-request-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);
        $pendingRequest = TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);
        $otherRequest = TrainingRequest::create([
            'member_id' => $otherMember->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);
        $acceptedRequest = TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);

        $this->actingAs($otherMember, 'sanctum')
            ->patchJson('/api/training-requests/'.$pendingRequest->id.'/cancel')
            ->assertNotFound();

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/training-requests/'.$acceptedRequest->id.'/cancel')
            ->assertStatus(409);

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/training-requests/'.$pendingRequest->id.'/cancel')
            ->assertOk()
            ->assertJsonPath('training_request.status', 'cancelled');

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/training-requests/'.$pendingRequest->id.'/cancel')
            ->assertStatus(409);

        $this->assertSame('pending', $otherRequest->fresh()->status);
        $this->assertSame('accepted', $acceptedRequest->fresh()->status);
    }

    public function test_public_trainers_directory_lists_only_approved_trainers_without_private_fields(): void
    {
        Storage::fake('public');
        $approvedTrainer = User::create([
            'name' => 'Public Trainer',
            'email' => 'public-trainer@example.com',
            'phone' => '01012345678',
            'height' => 180,
            'weight' => 80,
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);
        $approvedTrainer->forceFill([
            'profile_photo_path' => UploadedFile::fake()->image('trainer.jpg')->storePublicly('trainers', 'public'),
        ])->save();
        User::create([
            'name' => 'Pending Trainer',
            'email' => 'pending-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'pending',
        ]);
        User::create([
            'name' => 'Approved Member',
            'email' => 'approved-member-directory@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $response = $this->getJson('/api/trainers')
            ->assertOk()
            ->assertJsonCount(1, 'trainers')
            ->assertJsonPath('trainers.0.id', $approvedTrainer->id)
            ->assertJsonPath('trainers.0.name', 'Public Trainer')
            ->assertJsonPath('trainers.0.profile_photo_url', Storage::disk('public')->url($approvedTrainer->profile_photo_path));

        $this->assertArrayNotHasKey('email', $response->json('trainers.0'));
        $this->assertArrayNotHasKey('profile_photo_path', $response->json('trainers.0'));
    }

    public function test_trainer_can_upload_and_replace_profile_photo(): void
    {
        Storage::fake('public');
        $trainer = User::create([
            'name' => 'Trainer Photo',
            'email' => 'trainer-photo@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);

        $firstPhoto = UploadedFile::fake()->image('first.jpg');
        $this->actingAs($trainer, 'sanctum')
            ->post('/api/auth/profile', [
                '_method' => 'PATCH',
                'profile_photo' => $firstPhoto,
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('user.profile_photo_url', fn (string $url): bool => str_starts_with($url, Storage::disk('public')->url('trainers/')));

        $oldPath = $trainer->fresh()->profile_photo_path;
        $this->assertStringStartsWith('trainers/', $oldPath);
        Storage::disk('public')->assertExists($oldPath);

        $secondPhoto = UploadedFile::fake()->image('second.png');
        $this->actingAs($trainer, 'sanctum')
            ->post('/api/auth/profile', [
                '_method' => 'PATCH',
                'profile_photo' => $secondPhoto,
            ], ['Accept' => 'application/json'])
            ->assertOk();

        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($trainer->fresh()->profile_photo_path);
    }

    public function test_profile_photo_must_be_an_allowed_image(): void
    {
        $trainer = User::create([
            'name' => 'Invalid Photo Trainer',
            'email' => 'invalid-photo-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);

        $this->actingAs($trainer, 'sanctum')
            ->post('/api/auth/profile', [
                '_method' => 'PATCH',
                'profile_photo' => UploadedFile::fake()->create('avatar.svg', 10, 'image/svg+xml'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('profile_photo');
    }

    public function test_member_can_upload_invoice_receipt_for_review(): void
    {
        Storage::fake('local');
        $member = User::create([
            'name' => 'Receipt Member',
            'email' => 'receipt-member@example.com',
            'phone' => '01012345678',
            'height' => 170,
            'weight' => 70,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $invoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'INV-RECEIPT-TEST',
            'plan_key' => 'half-month',
            'plan_name' => 'Half-Month Membership',
            'amount' => '150.00',
            'duration_days' => 15,
            'status' => 'awaiting_payment',
        ]);

        $this->actingAs($member, 'sanctum')
            ->post('/api/invoices/'.$invoice->id.'/receipt', [
                'receipt' => UploadedFile::fake()->image('receipt.png'),
                'payment_method' => 'vodafone_cash',
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('invoice.status', 'under_review')
            ->assertJsonPath('invoice.has_receipt', true);

        $this->assertDatabaseHas('invoices', [
            'id' => $invoice->id,
            'status' => 'under_review',
            'payment_method' => 'vodafone_cash',
        ]);
        Storage::disk('local')->assertExists($invoice->fresh()->receipt_path);
    }

    public function test_private_training_plan_is_eight_hundred_for_ninety_days(): void
    {
        $member = User::create([
            'name' => 'Private Training Member',
            'email' => 'private-training-member@example.com',
            'phone' => '01012345678',
            'height' => 170,
            'weight' => 70,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $this->getJson('/api/plans')
            ->assertOk()
            ->assertJsonPath('plans.2.id', 'private-training')
            ->assertJsonPath('plans.2.amount', 800)
            ->assertJsonPath('plans.2.duration_days', 90);

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/invoices', ['plan_key' => 'private-training'])
            ->assertCreated()
            ->assertJsonPath('invoice.amount', '800.00')
            ->assertJsonPath('invoice.duration_days', 90);
    }

    public function test_incomplete_member_cannot_request_training_or_membership(): void
    {
        $member = User::create([
            'name' => 'Incomplete Member',
            'email' => 'incomplete-member@example.com',
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $trainer = User::create([
            'name' => 'Trainer',
            'email' => 'incomplete-member-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/trainers/'.$trainer->id.'/requests')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('profile');

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/invoices', ['plan_key' => 'monthly'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('profile');

        $this->assertDatabaseCount('training_requests', 0);
        $this->assertDatabaseCount('invoices', 0);
    }

    public function test_registration_requires_phone_height_and_weight(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Complete Member',
            'email' => 'complete@example.com',
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['phone', 'height', 'weight']);

        $this->postJson('/api/auth/register', [
            'name' => 'Complete Member',
            'email' => 'complete@example.com',
            'phone' => '01012345678',
            'height' => 178,
            'weight' => 75,
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
        ])
            ->assertCreated()
            ->assertJsonPath('user.phone', '01012345678')
            ->assertJsonPath('user.height', '178.00')
            ->assertJsonPath('user.weight', '75.00');
    }

    public function test_member_can_delete_own_account_and_revoke_tokens(): void
    {
        $member = User::create([
            'name' => 'Deleting Member',
            'email' => 'deleting-member@example.com',
            'phone' => '01012345678',
            'height' => 175,
            'weight' => 70,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
        $member->createToken('member-token');
        $trainer = User::create([
            'name' => 'Trainer',
            'email' => 'deleting-member-trainer@example.com',
            'password' => 'password-123',
            'role' => 'trainer',
            'status' => 'approved',
        ]);
        $invoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'INV-DELETE-TEST',
            'plan_key' => 'monthly',
            'plan_name' => 'Monthly',
            'amount' => '200.00',
            'duration_days' => 30,
            'status' => 'approved',
        ]);
        Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $invoice->id,
            'starts_at' => now(),
            'ends_at' => now()->addDays(30),
            'status' => 'active',
        ]);
        $trainingRequest = TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);

        $this->actingAs($member, 'sanctum')
            ->deleteJson('/api/auth/account')
            ->assertOk();

        $this->assertSoftDeleted('users', ['id' => $member->id]);
        $this->assertDatabaseHas('users', [
            'id' => $member->id,
            'name' => 'Deleted account',
            'phone' => null,
            'height' => null,
            'weight' => null,
        ]);
        $anonymized = User::withTrashed()->findOrFail($member->id);
        $this->assertStringStartsWith('deleted+'.$member->id.'+', $anonymized->email);
        $this->assertDatabaseHas('invoices', ['id' => $invoice->id, 'user_id' => $member->id]);
        $this->assertDatabaseHas('subscriptions', ['user_id' => $member->id, 'invoice_id' => $invoice->id]);
        $this->assertDatabaseHas('training_requests', ['id' => $trainingRequest->id, 'member_id' => $member->id]);
        $this->assertTrue(Invoice::with('user')->findOrFail($invoice->id)->user->trashed());
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_member_can_update_own_profile_fields(): void
    {
        $member = User::create([
            'name' => 'Member',
            'email' => 'profile-member@example.com',
            'phone' => '01012345678',
            'height' => 170,
            'weight' => 70,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/auth/profile', [
                'phone' => '+201055501234',
                'height' => 181.5,
                'weight' => 77.25,
            ])
            ->assertOk()
            ->assertJsonPath('user.phone', '+201055501234')
            ->assertJsonPath('user.height', '181.50')
            ->assertJsonPath('user.weight', '77.25')
            ->assertJsonPath('user.name', 'Member');

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/auth/profile', ['weight' => 0])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('weight');
    }

    public function test_admin_can_delete_a_member_account(): void
    {
        $admin = User::create([
            'name' => 'Deleting Admin',
            'email' => 'deleting-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = User::create([
            'name' => 'Delete Target',
            'email' => 'delete-target@example.com',
            'phone' => '01098765432',
            'height' => 180,
            'weight' => 82,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/users/'.$member->id)
            ->assertOk();

        $this->assertSoftDeleted('users', ['id' => $member->id]);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'user.deleted',
            'target_id' => $member->id,
        ]);
    }
}
