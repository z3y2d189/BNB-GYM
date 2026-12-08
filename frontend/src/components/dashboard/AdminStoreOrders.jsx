import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { formatPrice } from '../../data/plans';
import useSettings from '../../hooks/useSettings';
import ConfirmDialog from '../ConfirmDialog';
import LoadingState from '../LoadingState';

const NEXT_STATUS = {
  awaiting_whatsapp: ['confirmed', 'cancelled'],
  confirmed: ['fulfilled', 'cancelled'],
  fulfilled: [],
  cancelled: [],
};

export default function AdminStoreOrders() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);
  const [pending, setPending] = useState(null);

  const fetchOrders = useCallback(() => apiFetch(`/admin/store/orders?page=${page}`), [page]);

  useEffect(() => {
    let cancelled = false;
    fetchOrders()
      .then((data) => {
        if (cancelled) return;
        const paginator = data.orders;
        setOrders(paginator.data || []);
        setPagination({ current: paginator.current_page, last: paginator.last_page });
        setLoading(false);
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.message || (ar ? 'مقدرناش نحمّل الطلبات.' : 'Could not load orders.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, fetchOrders]);

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrders();
      const paginator = data.orders;
      setOrders(paginator.data || []);
      setPagination({ current: paginator.current_page, last: paginator.last_page });
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نحمّل الطلبات.' : 'Could not load orders.'));
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async () => {
    if (!pending) return;
    setWorkingId(pending.id);
    setError('');
    try {
      const data = await apiFetch(`/admin/store/orders/${pending.id}/status`, {
        method: 'PATCH',
        body: { status: pending.status },
      });
      setOrders((current) => current.map((order) => (order.id === pending.id ? { ...order, ...data.order } : order)));
      setPending(null);
      await loadOrders();
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نحدّث حالة الطلب.' : 'Could not update order status.'));
    } finally {
      setWorkingId(null);
    }
  };

  const statusLabels = {
    awaiting_whatsapp: ar ? 'بانتظار واتساب' : 'Awaiting WhatsApp',
    confirmed: ar ? 'مؤكد' : 'Confirmed',
    fulfilled: ar ? 'مكتمل' : 'Fulfilled',
    cancelled: ar ? 'ملغي' : 'Cancelled',
  };
  const actionLabels = {
    confirmed: ar ? 'تأكيد الطلب' : 'Confirm order',
    fulfilled: ar ? 'تحديد كمكتمل' : 'Mark fulfilled',
    cancelled: ar ? 'إلغاء الطلب' : 'Cancel order',
  };

  return (
    <section className="dashboard-card admin-orders-card">
      <div className="admin-section-heading">
        <div>
          <div className="section-kicker">{ar ? 'متجر BNB' : 'BNB STORE'}</div>
          <h2>{ar ? 'طلبات المتجر' : 'Store orders'}</h2>
        </div>
        <button type="button" className="btn btn-outline btn-small" onClick={loadOrders} disabled={loading}>{ar ? 'تحديث' : 'Refresh'}</button>
      </div>
      {error && <p className="payment-error" role="alert">{error}</p>}
      {loading ? <LoadingState message={ar ? 'جاري تحميل الطلبات…' : 'Loading orders…'} /> : orders.length === 0 ? (
        <div className="empty-state">{ar ? 'لا توجد طلبات متجر حتى الآن.' : 'There are no store orders yet.'}</div>
      ) : (
        <>
          <div className="admin-order-list">
            {orders.map((order) => (
              <article className="admin-order" key={order.id}>
                <div className="admin-order-heading">
                  <div><strong>{order.order_number}</strong><small>{order.buyer_name} · <span dir="ltr">{order.buyer_phone}</span></small></div>
                  <span className={`role-status role-status-${order.status}`}>{statusLabels[order.status] || order.status}</span>
                </div>
                <div className="admin-order-items">
                  {(order.items || []).map((item) => (
                    <div key={item.id}>
                      <span>{item.product_name} × {item.quantity}</span>
                      <strong>{formatPrice(item.line_total, lang)}</strong>
                    </div>
                  ))}
                </div>
                <div className="admin-order-footer">
                  <strong>{ar ? 'الإجمالي' : 'Total'}: {formatPrice(order.total, lang)}</strong>
                  <div className="admin-row-actions">
                    {(NEXT_STATUS[order.status] || []).map((status) => (
                      <button type="button" key={status} className={`btn ${status === 'cancelled' ? 'btn-outline' : 'btn-primary'} btn-small`} disabled={workingId === order.id} onClick={() => setPending({ id: order.id, status })}>
                        {actionLabels[status]}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {pagination?.last > 1 && (
            <div className="pagination-controls">
              <button type="button" className="btn btn-outline btn-small" disabled={page <= 1 || loading} onClick={() => {
                setLoading(true);
                setPage((current) => current - 1);
              }}>{ar ? 'السابق' : 'Previous'}</button>
              <span>{pagination.current} / {pagination.last}</span>
              <button type="button" className="btn btn-outline btn-small" disabled={page >= pagination.last || loading} onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}>{ar ? 'التالي' : 'Next'}</button>
            </div>
          )}
        </>
      )}
      <ConfirmDialog
        open={Boolean(pending)}
        title={pending ? actionLabels[pending.status] : ''}
        message={pending?.status === 'confirmed'
          ? (ar ? 'سيتم التحقق من المخزون وخصم الكميات على الخادم عند التأكيد.' : 'Stock will be validated and deducted on the server when confirmed.')
          : pending?.status === 'cancelled'
            ? (ar ? 'سيتم إلغاء الطلب، وإعادة المخزون إذا سبق خصمه.' : 'The order will be cancelled and deducted stock will be restored.')
            : (ar ? 'تأكيد إكمال هذا الطلب؟' : 'Mark this order as fulfilled?')}
        confirmLabel={pending ? actionLabels[pending.status] : ''}
        cancelLabel={ar ? 'رجوع' : 'Back'}
        onConfirm={updateStatus}
        onCancel={() => setPending(null)}
        busy={Boolean(workingId)}
        danger={pending?.status === 'cancelled'}
      />
    </section>
  );
}
