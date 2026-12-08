import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { getMemberTrainingNotes } from '../../services/gymApi';
import LoadingState from '../LoadingState';

export default function MemberTrainingNotesCard() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [state, setState] = useState({ loading: true, error: '', notes: [] });

  useEffect(() => {
    let active = true;
    getMemberTrainingNotes()
      .then((data) => {
        if (active) setState({ loading: false, error: '', notes: data.notes || [] });
      })
      .catch((requestError) => {
        if (active) setState({
          loading: false,
          error: requestError.message || (ar ? 'تعذر تحميل ملاحظات المدرب.' : 'Could not load trainer notes.'),
          notes: [],
        });
      });

    return () => {
      active = false;
    };
  }, [ar]);

  const dateLabel = (value) => new Date(value).toLocaleString(ar ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <section className="dashboard-card training-notes-card">
      <div className="section-kicker">{ar ? 'متابعة التدريب' : 'TRAINING FOLLOW-UP'}</div>
      <h2>{ar ? 'ملاحظات مدربك' : 'Trainer notes'}</h2>
      {state.loading ? <LoadingState message={ar ? 'جاري تحميل الملاحظات…' : 'Loading notes…'} /> : state.error ? (
        <p className="payment-error" role="alert">{state.error}</p>
      ) : state.notes.length === 0 ? (
        <p>{ar ? 'مفيش ملاحظات مضافة لحد دلوقتي.' : 'Your trainer has not added any notes yet.'}</p>
      ) : (
        <div className="training-notes-list">
          {state.notes.map((note) => (
            <article key={note.id}>
              <div><strong>{note.trainer?.name || (ar ? 'المدرب' : 'Trainer')}</strong><time dateTime={note.created_at}>{dateLabel(note.created_at)}</time></div>
              <p>{note.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
