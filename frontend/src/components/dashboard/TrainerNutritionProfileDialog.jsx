import { useEffect, useState } from 'react';
import LoadingState from '../LoadingState';
import NutritionCalculator from '../NutritionCalculator';
import useSettings from '../../hooks/useSettings';
import { getTrainerMemberNutritionProfile } from '../../services/gymApi';

const PROFILE_FIELDS = [
  ['age', 'العمر', 'Age', (value, ar) => value ? `${value} ${ar ? 'سنة' : 'years'}` : '—'],
  ['gender', 'الجنس', 'Sex', (value, ar) => value === 'm' ? (ar ? 'ذكر' : 'Male') : value === 'f' ? (ar ? 'أنثى' : 'Female') : '—'],
  ['goal_type', 'هدف التغذية', 'Nutrition goal', (value, ar) => ({
    lose: ar ? 'تنشيف / خسارة دهون' : 'Fat loss',
    keep: ar ? 'تثبيت الوزن' : 'Maintain weight',
    gain: ar ? 'زيادة وزن / بناء عضلات' : 'Gain weight / build muscle',
  })[value] || '—'],
  ['activity_level', 'مستوى النشاط', 'Activity level', (value, ar) => value === null || value === undefined ? '—' : ({
    0: ar ? 'قليل جدًا' : 'Sedentary',
    1: ar ? 'خفيف' : 'Light',
    2: ar ? 'متوسط' : 'Moderate',
    3: ar ? 'عالٍ' : 'High',
    4: ar ? 'عالٍ جدًا' : 'Very high',
  })[value]],
  ['meals_per_day', 'الوجبات يوميًا', 'Meals per day', (value) => value || '—'],
  ['goal', 'تفاصيل الهدف', 'Goal details', (value) => value || '—'],
  ['health_conditions', 'الإصابات أو الحالات الصحية', 'Injuries or health conditions', (value) => value || '—'],
  ['activity_notes', 'النشاط البدني', 'Physical activity', (value) => value || '—'],
  ['favorite_foods', 'الأطعمة المفضلة', 'Favorite foods', (value) => value || '—'],
  ['disliked_foods', 'الأطعمة غير المفضلة', 'Disliked foods', (value) => value || '—'],
];

export default function TrainerNutritionProfileDialog({ memberId, onClose }) {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getTrainerMemberNutritionProfile(memberId)
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.status === 404
          ? (ar ? 'الاستمارة غير متاحة أو لم يعد المتدرب مرتبطًا بك بطلب مقبول.' : 'The form is unavailable or this member is no longer accepted with you.')
          : requestError.message || (ar ? 'تعذر تحميل استمارة التغذية.' : 'Could not load the nutrition form.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, memberId]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const profile = data?.nutrition_profile || {};
  const member = data?.member || {};
  const calculatorForm = {
    ...profile,
    height: member.height,
    weight: member.weight,
  };

  return (
    <div className="confirm-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="confirm-dialog trainer-nutrition-dialog" role="dialog" aria-modal="true" aria-labelledby="trainer-nutrition-title">
        <button type="button" className="dialog-close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={onClose}>×</button>
        <div className="section-kicker">{ar ? 'ملف المتدرب' : 'MEMBER PROFILE'}</div>
        <h2 id="trainer-nutrition-title">{ar ? 'استمارة التغذية' : 'Nutrition profile'}</h2>
        {loading ? <LoadingState message={ar ? 'جاري تحميل الاستمارة…' : 'Loading nutrition form…'} /> : error ? (
          <p className="payment-error" role="alert">{error}</p>
        ) : (
          <>
            <p className="trainer-nutrition-member">{member.name}</p>
            <dl className="nutrition-readonly-list">
              <div><dt>{ar ? 'الطول' : 'Height'}</dt><dd>{member.height ? `${member.height} ${ar ? 'سم' : 'cm'}` : '—'}</dd></div>
              <div><dt>{ar ? 'الوزن' : 'Weight'}</dt><dd>{member.weight ? `${member.weight} ${ar ? 'كجم' : 'kg'}` : '—'}</dd></div>
              {PROFILE_FIELDS.map(([key, labelAr, labelEn, format]) => (
                <div key={key}>
                  <dt>{ar ? labelAr : labelEn}</dt>
                  <dd>{format(profile[key], ar)}</dd>
                </div>
              ))}
            </dl>
            <NutritionCalculator form={calculatorForm} ar={ar} />
          </>
        )}
        <button type="button" className="btn btn-outline" onClick={onClose}>{ar ? 'إغلاق' : 'Close'}</button>
      </section>
    </div>
  );
}
