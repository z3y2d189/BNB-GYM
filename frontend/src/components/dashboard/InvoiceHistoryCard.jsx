import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import PaymentMethods from '../PaymentMethods';
import ReceiptField from '../ReceiptField';
import { apiFetch } from '../../api/client';
import { PLANS } from '../../data/plans';
import LoadingState from '../LoadingState';

// Turns an API error into a short message for the member (same mapping used by NewSubscriptionCard).
function errorMessage(err, d) {
  if (!err.status) return d.errors.network;
  if (err.status === 422 && err.errors) {
    const first = Object.values(err.errors)[0];
    return Array.isArray(first) ? first[0] : d.errors.generic;
  }
  if (err.status === 409) return d.errors.conflict;
  if (err.status === 429) return d.errors.tooMany;
  if (err.status === 401 || err.status === 403) return d.errors.session;
  return d.errors.generic;
}

// Re-upload form shown inside a rejected invoice once it is expanded.
function ReuploadForm({ invoice, payment, onUpdated }) {
  const { t } = useSettings();
  const d = t.dashboard;
  const [method, setMethod] = useState('vodafone_cash');
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('receipt', receipt);
      form.append('payment_method', method);
      const uploaded = await apiFetch(`/invoices/${invoice.id}/receipt`, { method: 'POST', body: form });
      onUpdated(uploaded.invoice);
    } catch (err) {
      setError(errorMessage(err, d));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="invoice-reupload">
      <PaymentMethods method={method} onChange={setMethod} numbers={payment} />
      <ReceiptField receipt={receipt} onChange={setReceipt} disabled={submitting} />
      {error && <p className="payment-error" role="alert">{error}</p>}
      <button type="button" className="btn btn-primary" disabled={!receipt || submitting} onClick={submit}>
        {submitting ? d.submitting : d.reuploadButton}
      </button>
    </div>
  );
}

function InvoiceRow({ invoice, payment, onUpdated }) {
  const { lang, t } = useSettings();
  const d = t.dashboard;
  const [open, setOpen] = useState(false);

  const date = new Date(invoice.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const isRejected = invoice.status === 'rejected';
  const planName = PLANS.find((plan) => plan.id === invoice.plan_key)?.[lang].name ?? invoice.plan_name;

  return (
    <div className={`invoice-row invoice-${invoice.status}`}>
      <button
        type="button"
        className="invoice-row-head"
        onClick={() => isRejected && setOpen((v) => !v)}
        aria-expanded={isRejected ? open : undefined}
      >
        <span className="invoice-row-name">{planName}</span>
        <span className={`invoice-status invoice-status-${invoice.status}`}>{d.statusLabels[invoice.status] ?? invoice.status}</span>
        <span className="invoice-row-date">{date}</span>
      </button>
      {isRejected && open && (
        <div className="invoice-row-details">
          {invoice.admin_note && <p className="invoice-reason"><strong>{d.reasonLabel}:</strong> {invoice.admin_note}</p>}
          <ReuploadForm invoice={invoice} payment={payment} onUpdated={onUpdated} />
        </div>
      )}
    </div>
  );
}

// Lists the member's own invoices (GET /invoices). Rejected invoices expand to show
// the admin's note and a form to upload a new receipt for the same invoice.
export default function InvoiceHistoryCard() {
  const { t } = useSettings();
  const d = t.dashboard;
  const [state, setState] = useState({ loading: true, error: false, invoices: [], payment: null });

  useEffect(() => {
    let cancelled = false;

    Promise.all([apiFetch('/invoices'), apiFetch('/plans')])
      .then(([invoicesData, plansData]) => {
        if (!cancelled) {
          setState({ loading: false, error: false, invoices: invoicesData.invoices, payment: plansData.payment });
        }
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: true }));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdated = (updatedInvoice) => {
    setState((s) => ({
      ...s,
      invoices: s.invoices.map((inv) => (inv.id === updatedInvoice.id ? updatedInvoice : inv)),
    }));
  };

  if (state.loading) return <div className="dashboard-card"><LoadingState message={d.loading} /></div>;
  if (state.error) return <div className="dashboard-card dashboard-card-error">{d.historyLoadError}</div>;

  return (
    <div className="dashboard-card">
      <h2>{d.historyTitle}</h2>
      {state.invoices.length === 0 ? (
        <p>{d.historyEmpty}</p>
      ) : (
        <div className="invoice-list">
          {state.invoices.map((invoice) => (
            <InvoiceRow key={invoice.id} invoice={invoice} payment={state.payment} onUpdated={handleUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
