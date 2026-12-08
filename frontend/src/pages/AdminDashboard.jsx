import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import { apiBlob, apiFetch } from '../api/client';
import LoadingState from '../components/LoadingState';
import StoreProductManager from '../components/dashboard/StoreProductManager';
import AdminUsersManager from '../components/dashboard/AdminUsersManager';
import AdminStoreOrders from '../components/dashboard/AdminStoreOrders';
import AdminActivityLog from '../components/dashboard/AdminActivityLog';
import AdminAttendanceManager from '../components/dashboard/AdminAttendanceManager';
import { PLANS } from '../data/plans';
import AdminAnnouncements from '../components/dashboard/AdminAnnouncements';
import AdminSubscriptionsManager from '../components/dashboard/AdminSubscriptionsManager';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptType, setReceiptType] = useState('');
  const [receiptZoom, setReceiptZoom] = useState(1);
  const [rejectingInvoice, setRejectingInvoice] = useState(null);
  const [rejectNote, setRejectNote] = useState('');

  const refreshInvoices = async () => {
    const data = await apiFetch('/admin/invoices');
    setInvoices(data.invoices);
  };

  useEffect(() => {
    let cancelled = false;
    apiFetch('/admin/invoices')
      .then((invoicesData) => {
        if (cancelled) return;
        setInvoices(invoicesData.invoices);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(ar ? 'مقدرناش نحمّل بيانات الإدارة.' : 'Could not load admin data.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  useEffect(() => () => {
    if (receiptUrl) URL.revokeObjectURL(receiptUrl);
  }, [receiptUrl]);

  const rejectInvoice = async () => {
    if (!rejectingInvoice || !rejectNote.trim()) return;
    const id = rejectingInvoice;
    setWorkingId(`invoice-${id}`);
    setError('');
    try {
      await apiFetch(`/admin/invoices/${id}/reject`, { method: 'PATCH', body: { note: rejectNote.trim() } });
      setRejectingInvoice(null);
      setRejectNote('');
    } catch {
      setError(ar ? 'مقدرناش رفض الفاتورة.' : 'Could not reject the invoice.');
      setWorkingId(null);
      return;
    }

    try {
      await refreshInvoices();
    } catch {
      setError(ar ? 'اترفضت الفاتورة لكن مقدرناش نحدّث القائمة.' : 'The invoice was rejected, but the list could not be refreshed.');
    } finally {
      setWorkingId(null);
    }
  };

  const approveInvoice = async (id) => {
    setWorkingId(`invoice-${id}`);
    setError('');
    try {
      await apiFetch(`/admin/invoices/${id}/approve`, { method: 'PATCH' });
    } catch {
      setError(ar ? 'مقدرناش الموافقة على الفاتورة.' : 'Could not approve the invoice.');
      setWorkingId(null);
      return;
    }

    try {
      await refreshInvoices();
    } catch {
      setError(ar ? 'اتوافق على الفاتورة لكن مقدرناش نحدّث القائمة.' : 'The invoice was approved, but the list could not be refreshed.');
    } finally {
      setWorkingId(null);
    }
  };

  const openReceipt = async (id) => {
    setError('');
    try {
      const blob = await apiBlob(`/admin/invoices/${id}/receipt`);
      setReceiptUrl(URL.createObjectURL(blob));
      setReceiptType(blob.type);
      setReceiptZoom(1);
    } catch {
      setError(ar ? 'مقدرناش فتح الإيصال.' : 'Could not open the receipt.');
    }
  };

  const closeReceipt = () => {
    setReceiptUrl('');
    setReceiptType('');
    setReceiptZoom(1);
  };

  const dateLabel = (value) => new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <main className="dashboard-main">
      <div className="dashboard-head">
        <div>
          <div className="section-kicker">{ar ? 'منطقة الأدمن' : 'ADMIN AREA'}</div>
          <h1>{ar ? 'أهلاً' : 'Welcome'}, {user?.name}</h1>
          <p className="dashboard-role">{ar ? 'الصفة' : 'Role'}: {ar ? 'أدمن' : 'Administrator'}</p>
        </div>
        <div className="dashboard-head-actions">
          <Link className="btn btn-outline" to="/account/profile">{ar ? 'إعدادات الملف' : 'Profile settings'}</Link>
          <button type="button" className="btn btn-outline" onClick={logout}>{ar ? 'تسجيل خروج' : 'Logout'}</button>
        </div>
      </div>

      {loading ? (
        <div className="dashboard-card"><LoadingState message={ar ? 'جاري تحميل بياناتك…' : 'Loading your information…'} /></div>
      ) : (
        <div className="dashboard-grid role-dashboard-grid">
          <section className="dashboard-card">
            <h2>{ar ? 'الفواتير والإيصالات' : 'Invoices and receipts'}</h2>
            {invoices.length === 0 ? (
              <p>{ar ? 'مفيش فواتير.' : 'No invoices.'}</p>
            ) : (
              <div className="role-list">
                {invoices.map((invoice) => (
                  <div className="role-row role-invoice-row" key={invoice.id}>
                    <div>
                      <b>{invoice.invoice_number}</b>
                      <small>{invoice.user?.name} · {invoice.plan_name || PLANS.find((plan) => plan.id === invoice.plan_key)?.[lang].name} · {dateLabel(invoice.created_at)}</small>
                    </div>
                    <span className={`role-status role-status-${invoice.status}`}>{invoice.status}</span>
                    <div className="role-actions">
                      {invoice.has_receipt && (
                        <button className="btn btn-outline" type="button" onClick={() => openReceipt(invoice.id)}>
                          {ar ? 'عرض الإيصال' : 'View receipt'}
                        </button>
                      )}
                      {invoice.status === 'under_review' && (
                        <>
                          <button className="btn btn-primary" type="button" disabled={workingId === `invoice-${invoice.id}`} onClick={() => approveInvoice(invoice.id)}>
                            {ar ? 'موافقة' : 'Approve'}
                          </button>
                          <button className="btn btn-outline" type="button" disabled={workingId === `invoice-${invoice.id}`} onClick={() => { setRejectingInvoice(invoice.id); setRejectNote(''); }}>
                            {ar ? 'رفض' : 'Reject'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
      <AdminSubscriptionsManager />
      <AdminAttendanceManager />
      <AdminUsersManager />
      <AdminStoreOrders />
      <StoreProductManager />
      <AdminAnnouncements />
      <AdminActivityLog />
      {rejectingInvoice && (
        <div className="confirm-backdrop">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="invoice-reject-title">
            <h2 id="invoice-reject-title">{ar ? 'رفض الفاتورة' : 'Reject invoice'}</h2>
            <p>{ar ? 'اكتب سبب الرفض ليظهر للعضو.' : 'Enter a reason that will be shown to the member.'}</p>
            <label className="dialog-field">
              {ar ? 'سبب الرفض' : 'Rejection reason'}
              <textarea rows="4" maxLength="1000" value={rejectNote} onChange={(event) => setRejectNote(event.target.value)} />
            </label>
            {error && <p className="payment-error" role="alert">{error}</p>}
            <div className="confirm-actions">
              <button type="button" className="btn btn-outline" disabled={Boolean(workingId)} onClick={() => setRejectingInvoice(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
              <button type="button" className="btn btn-danger" disabled={!rejectNote.trim() || Boolean(workingId)} onClick={rejectInvoice}>{workingId ? (ar ? 'جاري الرفض…' : 'Rejecting…') : (ar ? 'تأكيد الرفض' : 'Confirm rejection')}</button>
            </div>
          </section>
        </div>
      )}
      {receiptUrl && (
        <div className="receipt-preview" role="dialog" aria-modal="true" aria-label={ar ? 'معاينة الإيصال' : 'Receipt preview'} onClick={closeReceipt}>
          <div className="receipt-preview-panel" onClick={(event) => event.stopPropagation()}>
            <div className="receipt-preview-toolbar">
              {receiptType.startsWith('image/') && (
                <div className="receipt-zoom-controls">
                  <button type="button" className="btn btn-outline" onClick={() => setReceiptZoom((zoom) => Math.max(0.5, zoom - 0.25))} disabled={receiptZoom <= 0.5} aria-label={ar ? 'تصغير' : 'Zoom out'}>−</button>
                  <span>{Math.round(receiptZoom * 100)}%</span>
                  <button type="button" className="btn btn-outline" onClick={() => setReceiptZoom((zoom) => Math.min(3, zoom + 0.25))} disabled={receiptZoom >= 3} aria-label={ar ? 'تكبير' : 'Zoom in'}>+</button>
                  <button type="button" className="btn btn-outline" onClick={() => setReceiptZoom(1)}>{ar ? 'ملاءمة' : 'Fit'}</button>
                </div>
              )}
              <button type="button" className="receipt-preview-close" onClick={closeReceipt} aria-label={ar ? 'إغلاق' : 'Close'}>✕</button>
            </div>
            <div className="receipt-preview-content">
              {receiptType.startsWith('image/') ? (
                <div className="receipt-image-stage">
                  <img
                    src={receiptUrl}
                    alt={ar ? 'صورة إيصال الدفع' : 'Payment receipt'}
                    style={{
                      width: `${receiptZoom * 100}%`,
                      maxWidth: receiptZoom === 1 ? '100%' : 'none',
                      maxHeight: receiptZoom === 1 ? '100%' : 'none',
                    }}
                  />
                </div>
              ) : (
                <iframe title={ar ? 'معاينة الإيصال' : 'Receipt preview'} src={receiptUrl} />
              )}
            </div>
          </div>
        </div>
      )}
      {error && <p className="payment-error" role="alert">{error}</p>}
    </main>
  );
}
