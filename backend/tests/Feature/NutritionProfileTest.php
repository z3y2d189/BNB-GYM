<?php

namespace Tests\Feature;

use App\Models\MemberNutritionProfile;
use App\Models\TrainingRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NutritionProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_can_save_and_update_the_nutrition_form_data(): void
    {
        $member = $this->user('nutrition-member@example.com', 'member');

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/nutrition-profile', [
                'name' => 'Updated Nutrition Member',
                'height' => 181,
                'weight' => 77,
                'age' => 28,
                'gender' => 'm',
                'goal_type' => 'gain',
                'activity_level' => 2,
                'meals_per_day' => 5,
                'goal' => 'زيادة الكتلة العضلية',
                'health_conditions' => 'لا توجد',
                'activity_notes' => 'تمارين مقاومة 4 أيام',
                'favorite_foods' => 'الأرز والدجاج',
                'disliked_foods' => 'الأسماك',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Updated Nutrition Member')
            ->assertJsonPath('user.height', '181.00')
            ->assertJsonPath('user.weight', '77.00')
            ->assertJsonPath('nutrition_profile.age', 28)
            ->assertJsonPath('nutrition_profile.gender', 'm')
            ->assertJsonPath('nutrition_profile.goal_type', 'gain')
            ->assertJsonPath('nutrition_profile.activity_level', 2)
            ->assertJsonPath('nutrition_profile.meals_per_day', 5)
            ->assertJsonPath('nutrition_profile.health_conditions', 'لا توجد')
            ->assertJsonPath('nutrition_profile.favorite_foods', 'الأرز والدجاج');

        $this->actingAs($member, 'sanctum')
            ->getJson('/api/nutrition-profile')
            ->assertOk()
            ->assertJsonPath('user.height', '181.00')
            ->assertJsonPath('nutrition_profile.disliked_foods', 'الأسماك');

        $this->actingAs($member, 'sanctum')
            ->patchJson('/api/nutrition-profile', [
                'age' => 29,
                'gender' => 'invalid',
                'activity_level' => 5,
                'meals_per_day' => 2,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['gender', 'activity_level', 'meals_per_day']);

        $this->assertSame(1, MemberNutritionProfile::where('user_id', $member->id)->count());
        $this->assertSame(28, $member->nutritionProfile()->firstOrFail()->age);
    }

    public function test_trainer_can_read_only_accepted_members_nutrition_profile(): void
    {
        $trainer = $this->user('nutrition-trainer@example.com', 'trainer');
        $acceptedMember = $this->user('accepted-nutrition-member@example.com', 'member');
        $otherMember = $this->user('other-nutrition-member@example.com', 'member');

        TrainingRequest::create([
            'member_id' => $acceptedMember->id,
            'trainer_id' => $trainer->id,
            'status' => 'accepted',
        ]);
        TrainingRequest::create([
            'member_id' => $otherMember->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);
        $acceptedMember->nutritionProfile()->create([
            'age' => 31,
            'gender' => 'f',
            'goal_type' => 'lose',
            'activity_level' => 1,
            'meals_per_day' => 4,
            'health_conditions' => 'حساسية من الفول السوداني',
        ]);

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/members/'.$acceptedMember->id.'/nutrition-profile')
            ->assertOk()
            ->assertJsonPath('member.height', '175.00')
            ->assertJsonPath('nutrition_profile.age', 31)
            ->assertJsonPath('nutrition_profile.gender', 'f')
            ->assertJsonPath('nutrition_profile.health_conditions', 'حساسية من الفول السوداني');

        $this->actingAs($trainer, 'sanctum')
            ->getJson('/api/trainer/members/'.$otherMember->id.'/nutrition-profile')
            ->assertNotFound();

        $this->actingAs($otherMember, 'sanctum')
            ->getJson('/api/trainer/members/'.$acceptedMember->id.'/nutrition-profile')
            ->assertForbidden();
    }

    private function user(string $email, string $role): User
    {
        return User::create([
            'name' => 'Nutrition Test User',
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
