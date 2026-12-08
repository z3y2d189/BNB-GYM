import { calculateNutrition } from '../utils/nutrition';

const GOAL_LABELS = {
  ar: { lose: 'تنشيف / خسارة دهون', keep: 'تثبيت الوزن', gain: 'زيادة وزن / بناء عضلات' },
  en: { lose: 'Fat loss', keep: 'Maintain weight', gain: 'Gain weight / build muscle' },
};

export default function NutritionCalculator({ form, ar }) {
  const result = calculateNutrition(form);

  if (!result) {
    return (
      <section className="nutrition-calculator dashboard-card" aria-label={ar ? 'احتياج السعرات' : 'Calorie needs'}>
        <div className="section-kicker">{ar ? 'تقدير مبدئي' : 'ESTIMATED NEEDS'}</div>
        <h2>{ar ? 'احتياجك اليومي من السعرات' : 'Your daily calorie needs'}</h2>
        <p>{ar ? 'تكتمل الحسبة عند إدخال العمر والجنس والطول والوزن ومستوى النشاط وهدف التغذية.' : 'The estimate requires age, sex, height, weight, activity level, and nutrition goal.'}</p>
      </section>
    );
  }

  const labels = GOAL_LABELS[ar ? 'ar' : 'en'];
  const targetLabel = labels[form.goal_type];

  return (
    <section className="nutrition-calculator dashboard-card" aria-label={ar ? 'احتياج السعرات' : 'Calorie needs'}>
      <div className="section-kicker">{ar ? 'تقدير مبدئي' : 'ESTIMATED NEEDS'}</div>
      <h2>{ar ? 'احتياجك اليومي من السعرات' : 'Your daily calorie needs'}</h2>
      <div className="nutrition-target-grid">
        <article><span>{ar ? 'معدل الحرق الأساسي' : 'Basal metabolic rate'}</span><strong>{result.bmr.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'سعر' : 'kcal'}</strong></article>
        {Object.entries(result.targets).map(([goal, calories]) => (
          <article className={goal === form.goal_type ? 'selected' : ''} key={goal}>
            <span>{labels[goal]}</span>
            <strong>{calories.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'سعر' : 'kcal'}</strong>
          </article>
        ))}
      </div>
      {result.selected && (
        <div className="nutrition-macros">
          <h3>{ar ? `هدفك: ${targetLabel}` : `Your goal: ${targetLabel}`}</h3>
          <div className="nutrition-macro-grid">
            <article><span>{ar ? 'السعرات المستهدفة' : 'Target calories'}</span><strong>{result.selected.calories.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'سعر' : 'kcal'}</strong></article>
            <article><span>{ar ? 'بروتين' : 'Protein'}</span><strong>{result.selected.protein} {ar ? 'جم' : 'g'}</strong></article>
            <article><span>{ar ? 'كارب' : 'Carbohydrates'}</span><strong>{result.selected.carbs} {ar ? 'جم' : 'g'}</strong></article>
            <article><span>{ar ? 'دهون' : 'Fat'}</span><strong>{result.selected.fat} {ar ? 'جم' : 'g'}</strong></article>
            <article><span>{ar ? 'الماء يوميًا' : 'Water per day'}</span><strong>{result.selected.water.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'لتر' : 'L'}</strong></article>
          </div>
        </div>
      )}
      <p className="nutrition-disclaimer">{ar ? 'الأرقام تقديرية وليست تشخيصًا أو بديلًا عن استشارة مختص. الكوتش بيظبط لك البرنامج النهائي حسب حالتك.' : 'These are estimates, not a diagnosis or a substitute for professional advice. Your coach will tailor your final plan to your needs.'}</p>
    </section>
  );
}
