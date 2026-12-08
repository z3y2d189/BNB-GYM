import { useEffect, useState } from 'react';
import useSettings from '../hooks/useSettings';
import PageHeader from '../components/PageHeader';
import TrainerCard from '../components/TrainerCard';
import LoadingState from '../components/LoadingState';
import { apiFetch } from '../api/client';
import { trainersMessage, whatsappLink } from '../data/gymInfo';

export default function Trainers() {
  const { lang, t } = useSettings();
  const p = t.pages.trainersPage;
  const ar = lang === 'ar';
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/trainers')
      .then((data) => {
        if (cancelled) return;
        setTrainers(data.trainers || []);
        setError('');
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.message || (ar ? 'تعذر تحميل قائمة المدربين.' : 'Could not load the trainers.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, reloadKey]);

  return (
    <main className="page-main">
      <PageHeader kicker={p.kicker} title={p.title} intro={p.intro} />
      {loading ? (
        <div className="store-state"><LoadingState message={ar ? 'جاري تحميل المدربين…' : 'Loading trainers…'} /></div>
      ) : error ? (
        <div className="store-load-error" role="alert">
          <span aria-hidden="true">!</span>
          <p>{error}</p>
          <button type="button" className="btn btn-outline" onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}>{ar ? 'إعادة المحاولة' : 'Try again'}</button>
        </div>
      ) : trainers.length === 0 ? (
        <div className="store-empty">{p.empty}</div>
      ) : (
        <div className="trainer-grid">
          {trainers.map((trainer) => <TrainerCard key={trainer.id} trainer={trainer} />)}
        </div>
      )}
      <a className="btn btn-primary page-button" href={whatsappLink(trainersMessage(lang))} target="_blank" rel="noreferrer">{p.cta}<span>↗</span></a>
    </main>
  );
}
