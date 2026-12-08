<?php

namespace Tests\Feature;

use App\Models\TrainingMessage;
use App\Models\TrainingRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TrainingMessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_accepted_member_and_trainer_can_exchange_messages(): void
    {
        [$trainer, $member] = $this->acceptedPair();

        $memberResponse = $this->actingAs($member, 'sanctum')
            ->postJson('/api/conversations/'.$trainer->id.'/messages', ['body' => 'Hello coach'])
            ->assertCreated()
            ->assertJsonPath('message.body', 'Hello coach')
            ->assertJsonPath('message.is_mine', true);
        $firstId = $memberResponse->json('message.id');

        $this->actingAs($trainer, 'sanctum')
            ->postJson('/api/conversations/'.$member->id.'/messages', ['body' => 'Welcome'])
            ->assertCreated()
            ->assertJsonPath('message.is_mine', true);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/conversations/'.$trainer->id.'/messages')
            ->assertOk()
            ->assertJsonCount(2, 'messages')
            ->assertJsonPath('messages.0.body', 'Hello coach')
            ->assertJsonPath('messages.0.is_mine', true)
            ->assertJsonPath('messages.1.body', 'Welcome')
            ->assertJsonPath('messages.1.is_mine', false);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/conversations/'.$trainer->id.'/messages?after_id='.$firstId)
            ->assertOk()
            ->assertJsonCount(1, 'messages')
            ->assertJsonPath('messages.0.body', 'Welcome')
            ->assertJsonPath('messages.0.is_mine', false);

        $this->assertSame(2, TrainingMessage::count());
    }

    public function test_users_cannot_read_or_send_messages_without_an_accepted_training_request(): void
    {
        $trainer = $this->user('chat-trainer@example.com', 'trainer');
        $member = $this->user('chat-member@example.com', 'member');
        $anotherTrainer = $this->user('chat-another-trainer@example.com', 'trainer');

        TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/conversations/'.$trainer->id.'/messages')
            ->assertNotFound();

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/conversations/'.$trainer->id.'/messages', ['body' => 'Not allowed'])
            ->assertNotFound();

        [$acceptedTrainer, $acceptedMember] = $this->acceptedPair();

        $this->actingAs($anotherTrainer, 'sanctum')
            ->getJson('/api/conversations/'.$acceptedMember->id.'/messages')
            ->assertNotFound();

        $this->actingAs($acceptedMember, 'sanctum')
            ->getJson('/api/conversations/'.$anotherTrainer->id.'/messages')
            ->assertNotFound();
    }

    public function test_message_text_is_required_and_limited_to_2000_characters(): void
    {
        [$trainer, $member] = $this->acceptedPair();

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/conversations/'.$trainer->id.'/messages', ['body' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('body');

        $this->actingAs($member, 'sanctum')
            ->postJson('/api/conversations/'.$trainer->id.'/messages', ['body' => str_repeat('a', 2001)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('body');

        $this->assertDatabaseCount('training_messages', 0);
    }

    private function acceptedPair(): array
    {
        $trainer = $this->user('accepted-chat-trainer-'.uniqid().'@example.com', 'trainer');
        $member = $this->user('accepted-chat-member-'.uniqid().'@example.com', 'member');

        TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);

        return [$trainer, $member];
    }

    private function user(string $email, string $role): User
    {
        return User::create([
            'name' => ucfirst($role).' Chat User',
            'email' => $email,
            'phone' => '01012345678',
            'height' => 175,
            'weight' => 70,
            'password' => 'password-123',
            'role' => $role,
            'status' => 'approved',
        ]);
    }
}
