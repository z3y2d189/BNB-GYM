import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { getTrainerAvailability, updateTrainerAvailability } from '../../services/gymApi';
import LoadingState from '../LoadingState';

const WEEKDAYS = {
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export default function TrainerAvailabilityManager() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getTrainerAvailability()
      .then((data) => {
        if (active) setSlots((data.availability || []).map((slot) => ({
          weekday: String(slot.weekday),
          start_time: String(slot.start_time).slice(0, 5),
          end_time: String(slot.end_time).slice(0, 5),
        })));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || (ar ? 'تعذر تحميل جدول التوفر.' : 'Could not load availability.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ar]);

  const updateSlot = (index, field, value) => {
    setSlots((current) => current.map((slot, slotIndex) => (
      slotIndex === index ? { ...slot, [field]: value } : slot
    )));
    setNotice('');
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const data = await updateTrainerAvailability(slots.map((slot) => ({
        weekday: Number(slot.weekday),
        start_time: slot.start_time,
        end_time: slot.end_time,
      })));
      setSlots((data.availability || []).map((slot) => ({
        weekday: String(slot.weekday),
        start_time: String(slot.start_time).slice(0, 5),
        end_time: String(slot.end_time).slice(0, 5),
      })));
      setNotice(ar ? 'تم حفظ أوقات التوفر.' : 'Availability saved.');
    } catch (requestError) {
      const validationMessage = requestError.errors && Object.values(requestError.errors).flat()[0];
      setError(validationMessage || requestError.message || (ar ? 'تعذر حفظ أوقات التوفر.' : 'Could not save availability.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="dashboard-card trainer-availability-card">
      <div className="section-kicker">{ar ? 'جدول المدرب' : 'TRAINER SCHEDULE'}</div>
      <h2>{ar ? 'أوقات التوفر الأسبوعية' : 'Weekly availability'}</h2>
      <p>{ar ? 'الأعضاء هيشوفوا الأوقات دي قبل ما يرسلوا طلب تدريب. ده جدول توفّر فقط، مش حجز مؤكد.' : 'Members can see these times before requesting training. This is availability only, not a confirmed booking.'}</p>
      {loading ? <LoadingState message={ar ? 'جاري تحميل الجدول…' : 'Loading schedule…'} /> : (
        <form className="trainer-availability-form" onSubmit={save}>
          {slots.length === 0 && <p className="empty-state">{ar ? 'لسه مفيش أوقات متسجلة.' : 'No availability has been set yet.'}</p>}
          {slots.map((slot, index) => (
            <div className="trainer-availability-row" key={`slot-${index}`}>
              <label>
                <span className="visually-hidden">{ar ? 'اليوم' : 'Day'}</span>
                <select value={slot.weekday} onChange={(event) => updateSlot(index, 'weekday', event.target.value)} disabled={saving}>
                  {WEEKDAYS[ar ? 'ar' : 'en'].map((day, weekday) => <option value={weekday} key={weekday}>{day}</option>)}
                </select>
              </label>
              <label>
                <span className="visually-hidden">{ar ? 'من الساعة' : 'Start time'}</span>
                <input type="time" required value={slot.start_time} onChange={(event) => updateSlot(index, 'start_time', event.target.value)} disabled={saving} />
              </label>
              <span aria-hidden="true">–</span>
              <label>
                <span className="visually-hidden">{ar ? 'إلى الساعة' : 'End time'}</span>
                <input type="time" required value={slot.end_time} onChange={(event) => updateSlot(index, 'end_time', event.target.value)} disabled={saving} />
              </label>
              <button type="button" className="btn btn-outline btn-small" aria-label={ar ? 'حذف الفترة' : 'Remove time slot'} onClick={() => setSlots((current) => current.filter((_, slotIndex) => slotIndex !== index))} disabled={saving}>
                {ar ? 'حذف' : 'Remove'}
              </button>
            </div>
          ))}
          <div className="trainer-availability-actions">
            <button type="button" className="btn btn-outline" onClick={() => setSlots((current) => [...current, { weekday: '0', start_time: '09:00', end_time: '17:00' }])} disabled={saving || slots.length >= 28}>
              {ar ? 'إضافة فترة' : 'Add time slot'}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ الجدول' : 'Save schedule')}
            </button>
          </div>
          {error && <p className="payment-error" role="alert">{error}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}
        </form>
      )}
    </section>
  );
}
