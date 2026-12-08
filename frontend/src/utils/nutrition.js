const ACTIVITY_FACTORS = [1.2, 1.375, 1.55, 1.725, 1.9];

const roundToTen = (value) => Math.round(value / 10) * 10;

export function calculateNutrition({ age, gender, height, weight, activity_level: activityLevel, goal_type: goalType }) {
  const ageValue = Number(age);
  const heightValue = Number(height);
  const weightValue = Number(weight);
  const activityValue = Number(activityLevel);

  if (
    !Number.isFinite(ageValue) || ageValue < 1 || ageValue > 120
    || !Number.isFinite(heightValue) || heightValue < 50 || heightValue > 300
    || !Number.isFinite(weightValue) || weightValue < 20 || weightValue > 500
    || !Number.isInteger(activityValue) || activityValue < 0 || activityValue >= ACTIVITY_FACTORS.length
    || !['m', 'f'].includes(gender)
  ) return null;

  const bmr = Math.round((10 * weightValue) + (6.25 * heightValue) - (5 * ageValue) + (gender === 'm' ? 5 : -161));
  const maintenance = roundToTen(bmr * ACTIVITY_FACTORS[activityValue]);
  const targets = {
    lose: roundToTen(maintenance * 0.8),
    keep: maintenance,
    gain: roundToTen(maintenance * 1.12),
  };
  const calories = targets[goalType];

  if (!calories) return { bmr, targets, selected: null };

  const protein = Math.round(weightValue * 1.6);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));
  const water = Math.round(weightValue * 0.03 * 10) / 10;

  return {
    bmr,
    targets,
    selected: { calories, protein, carbs, fat, water },
  };
}
