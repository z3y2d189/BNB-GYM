<?php

namespace Tests\Feature;

use App\Models\TrainingRequest;
use App\Models\TrainingSessionNote;
use App\Models\TrainerAvailability;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TrainerAvailabilityAndNotesTest extends TestCase
{
    use RefreshDatabase;

    public function test_members_can_view_only_approved_trainers_availability(): void
    {
        $member = $this->user('member');
        $trainer = $this->user('trainer');
        $pendingTrainer = $this->user('trainer', 'pending');

        TrainerAvailability::create([
            'trainer_id' => $trainer->id,
            'weekday' => 2,
            'start_time' => '09:00',
            'end_time' => '12:00',
        ]);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/trainers')
            ->assertOk()
            ->assertJsonCount(1, 'trainers')
            ->assertJsonPath('trainers.0.availabilities.0.weekday', 2)
            ->assertJsonPath('trainers.0.availabilities.0.start_time', '09:00')
            ->assertJsonMissingPath('trainers.0.email');

        $this->getJson('/api/trainers/'.$trainer->id.'/availability')
            ->assertOk()
            ->assertJsonCount(1, 'availability');

        $this->getJson('/api/trainers/'.$pendingTrainer->id.'/availability')
            ->assertNotFound();
    }

    public function test_trainer_can_save_valid_availability_but_invalid_slots_do_not_replace_it(): void
    {
        $trainer = $this->user('trainer');
        $this->actingAs($trainer, 'sanctum')
            ->putJson('/api/trainer/availability', [
                'slots' => [[
                    'weekday' => 1,
                    'start_time' => '09:00',
                    'end_time' => '12:00',
                ]],
            ])
            ->assertOk()
            ->assertJsonCount(1, 'availability');

        $this->putJson('/api/trainer/availability', [
            'slots' => [
                ['weekday' => 1, 'start_time' => '09:00', 'end_time' => '12:00'],
                ['weekday' => 1, 'start_time' => '11:00', 'end_time' => '14:00'],
            ],
        ])->assertUnprocessable();

        $this->putJson('/api/trainer/availability', [
            'slots' => [[
                'weekday' => 1,
                'start_time' => '12:00',
                'end_time' => '09:00',
            ]],
        ])->assertUnprocessable();

        $this->assertDatabaseCount('trainer_availability', 1);
        $this->assertDatabaseHas('trainer_availability', [
            'trainer_id' => $trainer->id,
            'weekday' => 1,
            'start_time' => '09:00',
            'end_time' => '12:00',
        ]);
    }

    public function test_training_notes_are_private_to_the_accepted_trainer_member_pair(): void
    {
        $trainer = $this->user('trainer');
        $otherTrainer = $this->user('trainer');
        $member = $this->user('member');
        $otherMember = $this->user('member');

        TrainingRequest::create([
            'member_id' => $member->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);
        TrainingRequest::create([
            'member_id' => $otherMember->id,
            'trainer_id' => $otherTrainer->id,
            'status' => 'accepted',
        ]);

        $this->actingAs($trainer, 'sanctum')
            ->postJson('/api/trainer/members/'.$member->id.'/notes', ['body' => 'Keep your form steady'])
            ->assertCreated()
            ->assertJsonPath('note.body', 'Keep your form steady');

        TrainingSessionNote::create([
            'trainer_id' => $otherTrainer->id,
            'member_id' => $otherMember->id,
            'body' => 'Private note for another member',
        ]);

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/training-notes')
            ->assertOk()
            ->assertJsonCount(1, 'notes')
            ->assertJsonPath('notes.0.body', 'Keep your form steady');

        $this->actingAs($otherTrainer, 'sanctum')
            ->getJson('/api/trainer/members/'.$member->id.'/notes')
            ->assertNotFound();

        $this->actingAs($otherTrainer, 'sanctum')
            ->postJson('/api/trainer/members/'.$member->id.'/notes', ['body' => 'Unauthorized'])
            ->assertNotFound();

        $this->assertDatabaseCount('training_session_notes', 2);
    }

    private function user(string $role, string $status = 'approved'): User
    {
        return User::create([
            'name' => ucfirst($role).' '.uniqid(),
            'email' => $role.'-'.uniqid().'@example.com',
            'phone' => '01012345678',
            'height' => 175,
            'weight' => 70,
            'password' => 'password-123',
            'role' => $role,
            'status' => $status,
        ]);
    }
}
