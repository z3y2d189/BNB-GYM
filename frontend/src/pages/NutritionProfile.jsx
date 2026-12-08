import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingState from '../components/LoadingState';
import NutritionCalculator from '../components/NutritionCalculator';
import useSettings from '../hooks/useSettings';
import { getNutritionProfile, updateNutritionProfile } from '../services/gymApi';

const EMPTY_FORM = {
  age: '',
  gender: '',
  height: '',
  weight: '',
  goal_type: '',
  activity_level: '',
  meals_per_day: '',
  goal: '',
  health_conditions: '',
  activity_notes: '',
  favorite_foods: '',
  disliked_foods: '',
};

function getFormValues(user = {}, profile = {}) {
  const member = user ?? {};
  const nutrition = profile ?? {};

  return {
    ...EMPTY_FORM,
    age: nutrition.age ?? '',
    gender: nutrition.gender ?? '',
    height: member.height ?? '',
    weight: member.weight ?? '',
    goal_type: nutrition.goal_type ?? '',
    activity_level: nutrition.activity_level ?? '',
    meals_per_day: nutrition.meals_per_day ?? '',
    goal: nutrition.goal ?? '',
    health_conditions: nutrition.health_conditions ?? '',
    activity_notes: nutrition.activity_notes ?? '',
    favorite_foods: nutrition.favorite_foods ?? '',
    disliked_foods: nutrition.disliked_foods ?? '',
  };
}

export default function NutritionProfile() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    getNutritionProfile()
      .then((data) => {
        if (!cancelled) setForm(getFormValues(data.user, data.nutrition_profile));
      })
      .catch((requestError) => {
        if (!cancelled) setLoadError(requestError.message || (ar ? 'تعذر تحميل استمارة التغذية.' : 'Could not load your nutrition form.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, loadAttempt]);

  const setField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setNotice('');
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        age: Number(form.age),
        gender: form.gender,
        height: Number(form.height),
        weight: Number(form.weight),
        goal_type: form.goal_type,
        activity_level: Number(form.activity_level),
        meals_per_day: Number(form.meals_per_day),
        goal: form.goal.trim() || null,
        health_conditions: form.health_conditions.trim() || null,
        activity_notes: form.activity_notes.trim() || null,
        favorite_foods: form.favorite_foods.trim() || null,
        disliked_foods: form.disliked_foods.trim() || null,
      };
      const data = await updateNutritionProfile(payload);
      setForm(getFormValues(data.user, data.nutrition_profile));
      setNotice(ar ? 'تم حفظ استمارة التغذية بنجاح.' : 'Your nutrition form has been saved.');
    } catch (requestError) {
      const fieldLabels = {
        age: ar ? 'العمر' : 'age',
        gender: ar ? 'الجنس' : 'sex',
        height: ar ? 'الطول' : 'height',
        weight: ar ? 'الوزن' : 'weight',
        goal_type: ar ? 'هدف التغذية' : 'nutrition goal',
        activity_level: ar ? 'مستوى النشاط' : 'activity level',
        meals_per_day: ar ? 'عدد الوجبات' : 'meals per day',
      };
      const invalidFields = Object.keys(requestError.errors || {}).map((field) => fieldLabels[field] || field);
      const validationMessage = invalidFields.length
        ? (ar ? `راجع الحقول التالية: ${invalidFields.join('، ')}.` : `Please check these fields: ${invalidFields.join(', ')}.`)
        : '';
      setError(validationMessage || requestError.message || (ar ? 'تعذر حفظ استمارة التغذية.' : 'Could not save your nutrition form.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="dashboard-main nutrition-page">
      <div className="dashboard-head">
        <div>
          <div className="section-kicker">{ar ? 'صحتك وأداؤك' : 'HEALTH & PERFORMANCE'}</div>
          <h1>{ar ? 'استمارة التغذية' : 'Nutrition profile'}</h1>
          <p className="dashboard-role">{ar ? 'حدّث بياناتك عشان تحصل على تقدير مناسب لاحتياجك اليومي.' : 'Keep your details current to get an estimate of your daily needs.'}</p>
        </div>
        <Link className="btn btn-outline" to="/dashboard">{ar ? 'العودة للوحة التحكم' : 'Back to dashboard'}</Link>
      </div>
      {loading ? <div className="dashboard-card"><LoadingState message={ar ? 'جاري تحميل استمارة التغذية…' : 'Loading nutrition form…'} /></div> : loadError ? (
        <div className="dashboard-card dashboard-card-error">
          <p role="alert">{loadError}</p>
          <button type="button" className="btn btn-outline" onClick={() => {
            setLoading(true);
            setLoadError('');
            setLoadAttempt((attempt) => attempt + 1);
          }}>{ar ? 'إعادة المحاولة' : 'Try again'}</button>
        </div>
      ) : (
        <>
          {error && <p className="nutrition-feedback error" role="alert">{error}</p>}
          <form className="dashboard-card nutrition-form" onSubmit={save}>
            <h2>{ar ? 'بياناتك وأهدافك' : 'Your details and goals'}</h2>
            <div className="nutrition-fields-grid">
              <label>{ar ? 'العمر (سنة)' : 'Age (years)'}
                <input name="age" type="number" min="1" max="120" step="1" required value={form.age} onChange={setField} />
              </label>
              <label>{ar ? 'الجنس' : 'Sex'}
                <select name="gender" required value={form.gender} onChange={setField}>
                  <option value="" disabled>{ar ? 'اختر' : 'Select'}</option>
                  <option value="m">{ar ? 'ذكر' : 'Male'}</option>
                  <option value="f">{ar ? 'أنثى' : 'Female'}</option>
                </select>
              </label>
              <label>{ar ? 'الطول (سم)' : 'Height (cm)'}
                <input name="height" type="number" min="50" max="300" step="0.1" required value={form.height} onChange={setField} />
              </label>
              <label>{ar ? 'الوزن (كجم)' : 'Weight (kg)'}
                <input name="weight" type="number" min="20" max="500" step="0.1" required value={form.weight} onChange={setField} />
              </label>
              <label>{ar ? 'هدف التغذية' : 'Nutrition goal'}
                <select name="goal_type" required value={form.goal_type} onChange={setField}>
                  <option value="" disabled>{ar ? 'اختر هدفك' : 'Choose your goal'}</option>
                  <option value="lose">{ar ? 'تنشيف / خسارة دهون' : 'Fat loss'}</option>
                  <option value="keep">{ar ? 'تثبيت الوزن' : 'Maintain weight'}</option>
                  <option value="gain">{ar ? 'زيادة وزن / بناء عضلات' : 'Gain weight / build muscle'}</option>
                </select>
              </label>
              <label>{ar ? 'مستوى النشاط' : 'Activity level'}
                <select name="activity_level" required value={form.activity_level} onChange={setField}>
                  <option value="" disabled>{ar ? 'اختر مستوى النشاط' : 'Choose activity level'}</option>
                  <option value="0">{ar ? 'قليل جدًا — نشاط يومي محدود' : 'Sedentary — little daily activity'}</option>
                  <option value="1">{ar ? 'خفيف — تمارين 1–3 أيام أسبوعيًا' : 'Light — exercise 1–3 days/week'}</option>
                  <option value="2">{ar ? 'متوسط — تمارين 3–5 أيام أسبوعيًا' : 'Moderate — exercise 3–5 days/week'}</option>
                  <option value="3">{ar ? 'عالٍ — تمارين 6–7 أيام أسبوعيًا' : 'High — exercise 6–7 days/week'}</option>
                  <option value="4">{ar ? 'عالٍ جدًا — مجهود بدني شديد' : 'Very high — intense physical work'}</option>
                </select>
              </label>
              <label>{ar ? 'عدد الوجبات يوميًا' : 'Meals per day'}
                <select name="meals_per_day" required value={form.meals_per_day} onChange={setField}>
                  <option value="" disabled>{ar ? 'اختر عدد الوجبات' : 'Choose meal frequency'}</option>
                  {[3, 4, 5, 6].map((count) => <option value={count} key={count}>{count} {ar ? 'وجبات' : 'meals'}</option>)}
                </select>
              </label>
            </div>
            <label>{ar ? 'هدفك أو تفاصيل إضافية' : 'Your goal or additional details'}
              <textarea name="goal" rows="3" maxLength="5000" value={form.goal} onChange={setField} placeholder={ar ? 'مثال: تحسين الأداء وبناء العضلات' : 'Example: improve performance and build muscle'} />
            </label>
            <label>{ar ? 'الإصابات أو الحالات الصحية أو الحساسية' : 'Injuries, health conditions, or allergies'}
              <textarea name="health_conditions" rows="3" maxLength="5000" value={form.health_conditions} onChange={setField} />
            </label>
            <label>{ar ? 'النشاط البدني أو نوع التمارين' : 'Physical activity or training'}
              <textarea name="activity_notes" rows="3" maxLength="5000" value={form.activity_notes} onChange={setField} />
            </label>
            <div className="nutrition-fields-grid">
              <label>{ar ? 'الأطعمة المفضلة' : 'Favorite foods'}
                <textarea name="favorite_foods" rows="3" maxLength="5000" value={form.favorite_foods} onChange={setField} />
              </label>
              <label>{ar ? 'الأطعمة غير المفضلة' : 'Disliked foods'}
                <textarea name="disliked_foods" rows="3" maxLength="5000" value={form.disliked_foods} onChange={setField} />
              </label>
            </div>
            {notice && <p className="nutrition-feedback success" role="status">{notice}</p>}
            <button type="submit" className="btn btn-primary nutrition-save" disabled={saving}>
              {saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ استمارة التغذية' : 'Save nutrition form')}
            </button>
          </form>
          <NutritionCalculator form={form} ar={ar} />
        </>
      )}
    </main>
  );
}
