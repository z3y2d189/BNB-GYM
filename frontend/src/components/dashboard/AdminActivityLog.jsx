import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import useSettings from '../../hooks/useSettings';
import LoadingState from '../LoadingState';

const ACTION_LABELS = {
  'user.approved': ['موافقة على حساب', 'Approved account'],
  'user.rejected': ['رفض حساب', 'Rejected account'],
  'user.suspended': ['إيقاف حساب', 'Suspended account'],
  'user.reactivated': ['إعادة تفعيل حساب', 'Reactivated account'],
  'user.role.changed': ['تغيير دور مستخدم', 'Changed user role'],
  'user.deleted': ['حذف حساب', 'Deleted account'],
  'invoice.approved': ['موافقة على فاتورة', 'Approved invoice'],
  'invoice.rejected': ['رفض فاتورة', 'Rejected invoice'],
  'subscription.plan_converted': ['تحويل الاشتراك إلى 15 حصة', 'Converted membership to 15 sessions'],
  'store_product.created': ['إضافة منتج', 'Added product'],
  'store_product.updated': ['تعديل منتج', 'Updated product'],
  'store_product.deleted': ['حذف منتج', 'Deleted product'],
  'store_category.created': ['إضافة تصنيف', 'Added category'],
  'store_category.updated': ['تعديل تصنيف', 'Updated category'],
  'store_category.deleted': ['حذف تصنيف', 'Deleted category'],
  'store_order.status_changed': ['تغيير حالة طلب', 'Changed order status'],
};

export default function AdminActivityLog() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiFetch('/admin/actions')
      .then((data) => {
        if (!cancelled) setActions(data.actions.data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message || (ar ? 'مقدرناش نحمّل سجل الإجراءات.' : 'Could not load the activity log.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  return (
    <section className="dashboard-card admin-activity-card">
      <div className="section-kicker">{ar ? 'سجل التدقيق' : 'AUDIT TRAIL'}</div>
      <h2>{ar ? 'آخر إجراءات الإدارة' : 'Recent admin activity'}</h2>
      {loading ? <LoadingState message={ar ? 'جاري تحميل السجل…' : 'Loading activity…'} /> : error ? (
        <p className="payment-error" role="alert">{error}</p>
      ) : actions.length === 0 ? (
        <div className="empty-state">{ar ? 'لا توجد إجراءات مسجلة بعد.' : 'No admin actions have been recorded yet.'}</div>
      ) : (
        <div className="admin-activity-list">
          {actions.map((entry) => (
            <article key={entry.id} className="admin-activity-row">
              <span className="admin-activity-mark" aria-hidden="true">↗</span>
              <div>
                <strong>{ACTION_LABELS[entry.action]?.[ar ? 0 : 1] || entry.action}</strong>
                <small>{entry.admin?.name || (ar ? 'حساب محذوف' : 'Deleted account')} · {new Date(entry.created_at).toLocaleString(ar ? 'ar-EG' : 'en-GB')}</small>
                {entry.note && <p>{entry.note}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
