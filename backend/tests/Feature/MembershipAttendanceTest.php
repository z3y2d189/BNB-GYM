<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\SubscriptionAttendance;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MembershipAttendanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_fifteen_session_membership_is_valid_for_thirty_days(): void
    {
        $member = $this->createMember('fifteen-sessions@example.com');

        $this->getJson('/api/plans')
            ->assertOk()
            ->assertJsonPath('plans.1.id', 'half-month')
            ->assertJsonPath('plans.1.amount', 150)
            ->assertJsonPath('plans.1.duration_days', 30)
            ->assertJsonPath('plans.1.session_limit', 15);

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/invoices', ['plan_key' => 'half-month'])
            ->assertCreated()
            ->assertJsonPath('invoice.duration_days', 30)
            ->assertJsonPath('invoice.session_limit', 15);
    }

    public function test_member_can_check_in_by_qr_and_admin_can_record_one_visit_per_day(): void
    {
        $admin = User::create([
            'name' => 'Attendance Admin',
            'email' => 'attendance-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = $this->createMember('attendance-member@example.com');
        $subscription = $this->createSessionSubscription($member);

        $qrToken = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/attendance/qr-token')
            ->assertOk()
            ->json('token');

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/attendance/check-in', ['qr_token' => $qrToken])
            ->assertCreated()
            ->assertJsonPath('sessions_used', 1)
            ->assertJsonPath('sessions_remaining', 14);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/attendance/members/'.$member->id.'/check-in')
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only one attendance can be recorded per day.');

        $this->travel(1)->days();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/attendance/members/'.$member->id.'/check-in')
            ->assertCreated()
            ->assertJsonPath('sessions_used', 2)
            ->assertJsonPath('sessions_remaining', 13);

        $this->assertDatabaseCount('subscription_attendances', 2);
        $this->assertDatabaseHas('subscription_attendances', [
            'subscription_id' => $subscription->id,
            'recorded_by' => $admin->id,
            'method' => 'admin',
        ]);
    }

    public function test_admin_approval_starts_a_thirty_day_membership_with_fifteen_sessions(): void
    {
        $admin = User::create([
            'name' => 'Approving Admin',
            'email' => 'approving-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = $this->createMember('approval-member@example.com');
        $invoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-APPROVAL-TEST',
            'plan_key' => 'half-month',
            'plan_name' => '15-Session Monthly Membership',
            'amount' => 150,
            'duration_days' => 30,
            'session_limit' => 15,
            'status' => 'under_review',
            'receipt_path' => 'receipts/test.png',
        ]);
        $approvedAt = now();
        $this->travelTo($approvedAt);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/invoices/'.$invoice->id.'/approve')
            ->assertOk()
            ->assertJsonPath('subscription.session_limit', 15);

        $subscription = Subscription::where('invoice_id', $invoice->id)->firstOrFail();
        $this->assertSame($approvedAt->timestamp, $subscription->starts_at->timestamp);
        $this->assertSame($approvedAt->copy()->addDays(30)->timestamp, $subscription->ends_at->timestamp);
    }

    public function test_member_sees_upcoming_subscription_when_they_have_no_current_membership(): void
    {
        $member = $this->createMember('upcoming-membership@example.com');
        $invoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-UPCOMING-MEMBER',
            'plan_key' => 'half-month',
            'plan_name' => '15-Session Monthly Membership',
            'amount' => 150,
            'duration_days' => 30,
            'session_limit' => 15,
            'status' => 'approved',
        ]);
        $upcoming = Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $invoice->id,
            'starts_at' => now()->addDays(10),
            'ends_at' => now()->addDays(40),
            'session_limit' => 15,
            'status' => 'active',
        ]);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/subscriptions/current')
            ->assertOk()
            ->assertJsonPath('subscription', null)
            ->assertJsonPath('upcoming_subscription.id', $upcoming->id)
            ->assertJsonPath('upcoming_subscription.invoice.plan_name', '15-Session Monthly Membership');

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/subscriptions')
            ->assertOk()
            ->assertJsonPath('subscriptions.0.is_scheduled', true);
    }

    public function test_admin_can_terminate_current_subscription_and_keep_history_and_future_renewal(): void
    {
        $admin = User::create([
            'name' => 'Terminating Admin',
            'email' => 'terminating-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = $this->createMember('terminating-member@example.com');
        $subscription = $this->createSessionSubscription($member);
        $futureInvoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-FUTURE-RENEWAL',
            'plan_key' => 'monthly',
            'plan_name' => 'Monthly Membership',
            'amount' => 200,
            'duration_days' => 30,
            'status' => 'approved',
        ]);
        $futureStartsAt = $subscription->ends_at->copy();
        $futureSubscription = Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $futureInvoice->id,
            'starts_at' => $futureStartsAt,
            'ends_at' => $futureStartsAt->copy()->addDays(30),
            'status' => 'active',
        ]);
        $followingInvoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-FOLLOWING-RENEWAL',
            'plan_key' => 'monthly',
            'plan_name' => 'Monthly Membership',
            'amount' => 200,
            'duration_days' => 30,
            'status' => 'approved',
        ]);
        $followingSubscription = Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $followingInvoice->id,
            'starts_at' => $futureSubscription->ends_at,
            'ends_at' => $futureSubscription->ends_at->copy()->addDays(30),
            'status' => 'active',
        ]);
        $originalEndsAt = $subscription->ends_at->copy();
        $attendance = SubscriptionAttendance::create([
            'subscription_id' => $subscription->id,
            'check_in_date' => today()->subDay(),
            'checked_in_at' => now()->subDay(),
            'method' => 'admin',
        ]);

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/admin/subscriptions/'.$subscription->id.'/terminate')
            ->assertForbidden();

        $terminatedAt = now();
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/subscriptions')
            ->assertOk()
            ->assertJsonCount(3, 'subscriptions')
            ->assertJsonFragment(['id' => $subscription->id])
            ->assertJsonFragment(['id' => $futureSubscription->id, 'is_scheduled' => true])
            ->assertJsonFragment(['id' => $followingSubscription->id, 'is_scheduled' => true]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/subscriptions/'.$subscription->id.'/terminate')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'cancelled');

        $this->assertSame($terminatedAt->timestamp, $subscription->fresh()->ends_at->timestamp);
        $this->assertSame('active', $futureSubscription->fresh()->status);
        $this->assertSame($terminatedAt->timestamp, $futureSubscription->fresh()->starts_at->timestamp);
        $this->assertSame($terminatedAt->copy()->addDays(30)->timestamp, $futureSubscription->fresh()->ends_at->timestamp);
        $this->assertSame($futureSubscription->fresh()->ends_at->timestamp, $followingSubscription->fresh()->starts_at->timestamp);
        $this->assertSame($terminatedAt->copy()->addDays(60)->timestamp, $followingSubscription->fresh()->ends_at->timestamp);
        $this->actingAs($member, 'sanctum')
            ->getJson('/api/subscriptions/current')
            ->assertOk()
            ->assertJsonPath('subscription.id', $futureSubscription->id);
        $this->assertDatabaseHas('subscription_attendances', ['id' => $attendance->id]);
        $this->assertDatabaseHas('invoices', ['id' => $subscription->invoice_id, 'status' => 'approved']);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'subscription.terminated',
            'target_id' => $subscription->id,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/subscriptions/'.$subscription->id.'/terminate')
            ->assertStatus(409);

        $this->assertNotSame($originalEndsAt->timestamp, $subscription->fresh()->ends_at->timestamp);
    }

    public function test_next_paid_subscription_becomes_current_when_previous_one_expires(): void
    {
        $member = $this->createMember('natural-renewal@example.com');
        $current = $this->createSessionSubscription($member);
        $nextInvoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-NATURAL-RENEWAL',
            'plan_key' => 'monthly',
            'plan_name' => 'Monthly Membership',
            'amount' => 200,
            'duration_days' => 30,
            'status' => 'approved',
        ]);
        $next = Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $nextInvoice->id,
            'starts_at' => $current->ends_at,
            'ends_at' => $current->ends_at->copy()->addDays(30),
            'status' => 'active',
        ]);

        $this->travelTo($current->ends_at->copy());
        $this->artisan('subscriptions:expire')->assertExitCode(0);

        $this->assertSame('expired', $current->fresh()->status);
        $this->actingAs($member, 'sanctum')
            ->getJson('/api/subscriptions/current')
            ->assertOk()
            ->assertJsonPath('subscription.id', $next->id);
    }

    public function test_qr_check_in_rejects_expired_tokens_and_exhausted_sessions(): void
    {
        $admin = User::create([
            'name' => 'QR Admin',
            'email' => 'qr-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
        $member = $this->createMember('exhausted-member@example.com');
        $subscription = $this->createSessionSubscription($member);

        $expiredToken = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/attendance/qr-token')
            ->assertOk()
            ->json('token');
        $this->travel(3)->minutes();

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/attendance/check-in', ['qr_token' => $expiredToken])
            ->assertUnprocessable();

        $this->travelBack();

        for ($day = 1; $day <= 15; $day++) {
            SubscriptionAttendance::create([
                'subscription_id' => $subscription->id,
                'check_in_date' => now()->subDays($day)->toDateString(),
                'checked_in_at' => now()->subDays($day),
                'method' => 'admin',
            ]);
        }

        $validToken = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/attendance/qr-token')
            ->assertOk()
            ->json('token');

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/attendance/check-in', ['qr_token' => $validToken])
            ->assertStatus(409)
            ->assertJsonPath('message', 'All sessions in this membership have been used.');
    }

    private function createMember(string $email): User
    {
        return User::create([
            'name' => 'Session Member',
            'email' => $email,
            'phone' => '01012345678',
            'height' => 170,
            'weight' => 70,
            'password' => 'password-123',
            'role' => 'member',
            'status' => 'approved',
        ]);
    }

    private function createSessionSubscription(User $member): Subscription
    {
        $invoice = Invoice::create([
            'user_id' => $member->id,
            'invoice_number' => 'ATT-'.str_replace(['@', '.'], '-', $member->email),
            'plan_key' => 'half-month',
            'plan_name' => '15-Session Monthly Membership',
            'amount' => 150,
            'duration_days' => 30,
            'session_limit' => 15,
            'status' => 'approved',
        ]);

        return Subscription::create([
            'user_id' => $member->id,
            'invoice_id' => $invoice->id,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(29),
            'session_limit' => 15,
            'status' => 'active',
        ]);
    }
}
