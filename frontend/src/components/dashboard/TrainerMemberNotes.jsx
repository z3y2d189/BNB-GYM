import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { addTrainerMemberNote, getTrainerMemberNotes } from '../../services/gymApi';
import LoadingState from '../LoadingState';

export default function TrainerMemberNotes({ memberId }) {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [notes, setNotes] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getTrainerMemberNotes(memberId)
      .then((data) => {
        if (active) setNotes(data.notes || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || (ar ? 'تعذر تحميل الملاحظات.' : 'Could not load notes.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ar, memberId]);

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || saving) return;
    setSaving(true);
    setError('');
    try {
      const data = await addTrainerMemberNote(memberId, text);
      setNotes((current) => [data.note, ...current]);
      setBody('');
    } catch (requestError) {
      const validationMessage = requestError.errors && Object.values(requestError.errors).flat()[0];
      setError(validationMessage || requestError.message || (ar ? 'تعذر حفظ الملاحظة.' : 'Could not save the note.'));
    } finally {
      setSaving(false);
    }
  };

  const dateLabel = (value) => new Date(value).toLocaleString(ar ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <section className="trainer-member-notes">
      <h3>{ar ? 'ملاحظات التدريب' : 'Training notes'}</h3>
      <form className="trainer-note-form" onSubmit={submit}>
        <label htmlFor="trainer-member-note">{ar ? 'أضف ملاحظة للمتدرب' : 'Add a note for this member'}</label>
        <textarea id="trainer-member-note" rows="3" maxLength="2000" value={body} onChange={(event) => setBody(event.target.value)} disabled={saving} />
        <button type="submit" className="btn btn-primary" disabled={saving || !body.trim()}>
          {saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'إضافة الملاحظة' : 'Add note')}
        </button>
      </form>
      {error && <p className="payment-error" role="alert">{error}</p>}
      {loading ? <LoadingState message={ar ? 'جاري تحميل الملاحظات…' : 'Loading notes…'} /> : notes.length === 0 ? (
        <p>{ar ? 'لم تضف ملاحظات لهذا المتدرب بعد.' : 'No notes for this member yet.'}</p>
      ) : (
        <div className="training-notes-list">
          {notes.map((note) => (
            <article key={note.id}>
              <time dateTime={note.created_at}>{dateLabel(note.created_at)}</time>
              <p>{note.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
