import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { apiFetch, resolveApiAssetUrl } from '../../api/client';
import LoadingState from '../LoadingState';
import ProfileCompletionGate from '../ProfileCompletionGate';
import { isProfileComplete } from '../../utils/profile';
import useAuth from '../../hooks/useAuth';
import ConfirmDialog from '../ConfirmDialog';

// Turns an API error into a short message for the member.
function errorMessage(err, d) {
  if (!err.status) return d.errors.network;
  if (err.status === 429) return d.errors.tooMany;
  if (err.status === 401 || err.status === 403) return d.errors.session;
  return d.errors.generic;
}

// Lets the member browse trainers and send a request. Each trainer's own request status
// (if any) comes from GET /training-requests, so a page refresh still shows where things stand.
export default function TrainerRequestCard() {
  const { user } = useAuth();
  const { t, lang } = useSettings();
  const ar = lang === 'ar';
  const d = t.dashboard;
  const profileComplete = isProfileComplete(user);
  const [state, setState] = useState({ loading: true, error: false, trainers: [], statusByTrainer: {} });
  const [sendingId, setSendingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [requestToCancel, setRequestToCancel] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    Promise.all([apiFetch('/trainers'), apiFetch('/training-requests')])
      .then(([trainersData, requestsData]) => {
        if (cancelled) return;
        const statusByTrainer = {};
        requestsData.requests.forEach((r) => {
          if (!statusByTrainer[r.trainer_id]) {
            statusByTrainer[r.trainer_id] = { id: r.id, status: r.status };
          }
        });
        setState({ loading: false, error: false, trainers: trainersData.trainers, statusByTrainer });
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: true }));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const sendRequest = async (trainerId) => {
    setError('');
    setSendingId(trainerId);
    try {
      const data = await apiFetch(`/trainers/${trainerId}/requests`, { method: 'POST' });
      setState((s) => ({
        ...s,
        statusByTrainer: {
          ...s.statusByTrainer,
          [trainerId]: { id: data.training_request.id, status: data.training_request.status },
        },
      }));
    } catch (err) {
      setError(errorMessage(err, d));
    } finally {
      setSendingId(null);
    }
  };

  const cancelRequest = async () => {
    if (!requestToCancel || cancellingId) return;
    const request = requestToCancel;
    setError('');
    setCancellingId(request.trainerId);
    try {
      const data = await apiFetch(`/training-requests/${request.id}/cancel`, { method: 'PATCH' });
      setState((current) => ({
        ...current,
        statusByTrainer: {
          ...current.statusByTrainer,
          [request.trainerId]: { id: data.training_request.id, status: data.training_request.status },
        },
      }));
      setRequestToCancel(null);
    } catch (requestError) {
      setError(errorMessage(requestError, d));
    } finally {
      setCancellingId(null);
    }
  };

  const availabilityText = (slots) => {
    if (!slots?.length) return '';
    const weekdays = ar
      ? ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return slots.map((slot) => (
      `${weekdays[slot.weekday]} ${String(slot.start_time).slice(0, 5)}–${String(slot.end_time).slice(0, 5)}`
    )).join(' · ');
  };

  if (state.loading) return <div className="dashboard-card"><LoadingState message={d.loading} /></div>;
  if (state.error) return <div className="dashboard-card dashboard-card-error">{d.trainersLoadError}</div>;

  return (
    <div className="dashboard-card">
      <h2>{d.trainersTitle}</h2>
      {!profileComplete && <ProfileCompletionGate />}
      {state.trainers.length === 0 ? (
        <p>{d.trainersEmpty}</p>
      ) : (
        <div className="trainer-list">
          {state.trainers.map((trainer) => {
            const request = state.statusByTrainer[trainer.id];
            const status = request?.status;
            return (
              <div key={trainer.id} className="trainer-row">
                <span className="trainer-row-identity">
                  <span className="trainer-row-avatar">
                    {trainer.profile_photo_url
                      ? <img src={resolveApiAssetUrl(trainer.profile_photo_url)} alt="" loading="lazy" />
                      : <span aria-hidden="true">{trainer.name?.trim().charAt(0).toUpperCase() || 'ϟ'}</span>}
                  </span>
                  <span className="trainer-row-name">{trainer.name}</span>
                </span>
                {trainer.availabilities?.length > 0 && (
                  <small className="trainer-row-availability">{availabilityText(trainer.availabilities)}</small>
                )}
                {status ? (
                  <span className="trainer-row-request-status">
                    <span className={`training-status training-status-${status}`}>{d.requestStatusLabels[status] ?? status}</span>
                    {status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={cancellingId === trainer.id}
                        onClick={() => setRequestToCancel({ id: request.id, trainerId: trainer.id, trainerName: trainer.name })}
                      >
                        {cancellingId === trainer.id
                          ? d.cancellingRequest
                          : d.cancelRequest}
                      </button>
                    )}
                    {['cancelled', 'rejected'].includes(status) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={sendingId === trainer.id || !profileComplete}
                        onClick={() => sendRequest(trainer.id)}
                      >
                        {sendingId === trainer.id ? d.submitting : d.sendRequestAgain}
                      </button>
                    )}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={sendingId === trainer.id || !profileComplete}
                    onClick={() => sendRequest(trainer.id)}
                  >
                    {sendingId === trainer.id ? d.submitting : d.sendRequest}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {error && <p className="payment-error" role="alert">{error}</p>}
      <ConfirmDialog
        open={Boolean(requestToCancel)}
        title={d.cancelRequestTitle}
        message={requestToCancel
          ? d.cancelRequestMessage.replace('{trainer}', requestToCancel.trainerName)
          : ''}
        confirmLabel={d.cancelRequestConfirm}
        cancelLabel={d.cancelRequestKeep}
        onConfirm={cancelRequest}
        onCancel={() => setRequestToCancel(null)}
        busy={Boolean(cancellingId)}
        danger
      />
    </div>
  );
}
