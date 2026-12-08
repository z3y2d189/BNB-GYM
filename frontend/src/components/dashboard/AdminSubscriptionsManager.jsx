import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { PLANS } from '../../data/plans';
import useSettings from '../../hooks/useSettings';
import ConfirmDialog from '../ConfirmDialog';
import LoadingState from '../LoadingState';

export default function AdminSubscriptionsManager() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [working, setWorking] = useState(false);

  const refresh = useCallback(async () => {
    const data = await apiFetch('/admin/subscriptions');
    setSubscriptions(data.subscriptions);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/admin/subscriptions')
      .then((data) => {
        if (!cancelled) {
          setSubscriptions(data.subscriptions);
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.message || (ar ? 'مقدرناش نحمّل الاشتراكات.' : 'Could not load active subscriptions.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  const terminate = async () => {
    if (!selected) return;
    setWorking(true);
    setError('');
    try {
      await apiFetch(`/admin/subscriptions/${selected.id}/terminate`, { method: 'PATCH' });
      setSelected(null);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش ننهي الاشتراك.' : 'Could not end the subscription.'));
    } finally {
      setWorking(false);
    }
  };

  const date = (value) => new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <section className="dashboard-card admin-subscriptions-card">
      <div className="admin-section-heading">
        <div>
          <div className="section-kicker">{ar ? 'إدارة العضويات' : 'MEMBERSHIP MANAGEMENT'}</div>
          <h2>{ar ? 'الاشتراكات الحالية والمجدولة' : 'Current and scheduled memberships'}</h2>
        </div>
      </div>
      {error && <p className="payment-error" role="alert">{error}</p>}
      {loading ? <LoadingState message={ar ? 'جاري تحميل الاشتراكات…' : 'Loading subscriptions…'} /> : subscriptions.length === 0 ? (
        <div className="empty-state">{ar ? 'لا توجد اشتراكات فعّالة حاليًا.' : 'There are no active subscriptions.'}</div>
      ) : (
        <div className="role-list">
          {subscriptions.map((subscription) => {
            const planName = subscription.invoice?.plan_name
              ?? PLANS.find((plan) => plan.id === subscription.invoice?.plan_key)?.[lang].name
              ?? (ar ? 'اشتراك' : 'Membership');
            const sessionsRemaining = subscription.session_limit === null
              ? null
              : Math.max(0, subscription.session_limit - subscription.attendances_count);
            const scheduled = subscription.is_scheduled;

            return (
              <div className="role-row" key={subscription.id}>
                <div>
                  <b>{subscription.user?.name || (ar ? 'عضو' : 'Member')} · {planName}</b>
                  <small>
                    {scheduled
                      ? `${ar ? 'يبدأ' : 'Starts'}: ${date(subscription.starts_at)} · ${ar ? 'ينتهي' : 'Ends'}: ${date(subscription.ends_at)}`
                      : `${ar ? 'ينتهي' : 'Ends'}: ${date(subscription.ends_at)}`}
                    {sessionsRemaining !== null && ` · ${ar ? 'الحصص المتبقية' : 'Sessions remaining'}: ${sessionsRemaining}`}
                  </small>
                </div>
                <span className={`role-status ${scheduled ? 'role-status-pending' : 'role-status-active'}`}>
                  {scheduled ? (ar ? 'مجدول' : 'Scheduled') : (ar ? 'نشط' : 'Active')}
                </span>
                {!scheduled && (
                  <button type="button" className="btn btn-danger btn-small" disabled={working} onClick={() => setSelected(subscription)}>
                    {ar ? 'إنهاء الاشتراك' : 'End subscription'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(selected)}
        title={ar ? 'إنهاء اشتراك العضو؟' : 'End this membership?'}
        message={selected
          ? (ar
            ? `سيتم إنهاء اشتراك ${selected.user?.name || 'العضو'} فورًا، ولن يستطيع استخدام الحصص المتبقية. سجل الدفع والحضور سيظل محفوظًا. أي اشتراك مدفوع يبدأ بعده سيظل في موعده المجدول.`
            : `${selected.user?.name || 'This member'} will lose access to this subscription and any unused sessions immediately. Payment and attendance history will be retained. Any paid renewal after it will stay scheduled as planned.`)
          : ''}
        confirmLabel={ar ? 'إنهاء الآن' : 'End now'}
        cancelLabel={ar ? 'رجوع' : 'Go back'}
        onConfirm={terminate}
        onCancel={() => setSelected(null)}
        busy={working}
        danger
      />
    </section>
  );
}
