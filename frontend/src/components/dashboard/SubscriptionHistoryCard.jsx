import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { apiFetch } from '../../api/client';
import LoadingState from '../LoadingState';

export default function SubscriptionHistoryCard() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [state, setState] = useState({ loading: true, error: '', subscriptions: [] });

  useEffect(() => {
    let cancelled = false;
    apiFetch('/subscriptions')
      .then((data) => {
        if (!cancelled) setState({ loading: false, error: '', subscriptions: data.subscriptions });
      })
      .catch((error) => {
        if (!cancelled) setState({
          loading: false,
          error: error.message || (ar ? 'مقدرناش نحمّل سجل الاشتراكات.' : 'Could not load subscription history.'),
          subscriptions: [],
        });
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  const date = (value) => new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const statusLabel = (status) => ({
    active: ar ? 'نشط' : 'Active',
    expired: ar ? 'منتهي' : 'Expired',
    cancelled: ar ? 'منتهي بواسطة الإدارة' : 'Ended by admin',
  }[status] || status);

  return (
    <section className="dashboard-card">
      <h2>{ar ? 'سجل الاشتراكات' : 'Subscription history'}</h2>
      {state.loading ? <LoadingState message={ar ? 'جاري تحميل سجل الاشتراكات…' : 'Loading subscriptions…'} /> : state.error ? (
        <p className="payment-error" role="alert">{state.error}</p>
      ) : state.subscriptions.length === 0 ? (
        <div className="empty-state">{ar ? 'لا توجد اشتراكات سابقة.' : 'No subscriptions yet.'}</div>
      ) : (
        <div className="subscription-history-list">
          {state.subscriptions.map((subscription) => {
            const status = subscription.is_scheduled ? 'scheduled' : subscription.status;
            return (
              <article key={subscription.id} className="subscription-history-row">
                <div>
                  <strong>{subscription.invoice?.plan_name || (ar ? 'اشتراك' : 'Membership')}</strong>
                  <small>{date(subscription.starts_at)} — {date(subscription.ends_at)}</small>
                </div>
                <span className={`role-status ${status === 'scheduled' ? 'role-status-pending' : `role-status-${status}`}`}>
                  {status === 'scheduled' ? (ar ? 'مجدول' : 'Scheduled') : statusLabel(status)}
                </span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
