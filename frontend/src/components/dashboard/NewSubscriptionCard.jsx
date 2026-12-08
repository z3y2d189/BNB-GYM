import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import PaymentMethods from '../PaymentMethods';
import ReceiptField from '../ReceiptField';
import RefundNote from '../RefundNote';
import { apiFetch } from '../../api/client';
import { PLANS, formatPrice } from '../../data/plans';
import LoadingState from '../LoadingState';
import ProfileCompletionGate from '../ProfileCompletionGate';
import { isProfileComplete } from '../../utils/profile';
import useAuth from '../../hooks/useAuth';

// Name and duration of a plan in the current language (the server sends English names only).
function planText(plan, lang) {
  const local = PLANS.find((p) => p.id === plan.id);
  return local ? local[lang] : { name: plan.name, duration: `${plan.duration_days} days` };
}

// Turns an API error into a short message for the member.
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

// New subscription: choose a plan, pay, upload the receipt. The server creates the invoice
// (with the amount and the invoice number) and the administrator reviews the receipt.
export default function NewSubscriptionCard() {
  const { user } = useAuth();
  const { lang, t } = useSettings();
  const d = t.dashboard;
  const profileComplete = isProfileComplete(user);
  const [catalog, setCatalog] = useState({ loading: true, error: false, plans: [], payment: null });
  const [planId, setPlanId] = useState('');
  const [method, setMethod] = useState('vodafone_cash');
  const [receipt, setReceipt] = useState(null);
  const [invoice, setInvoice] = useState(null); // invoice already created for the chosen plan (kept for a retry)
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch('/plans')
      .then((data) => {
        if (!cancelled) setCatalog({ loading: false, error: false, plans: data.plans, payment: data.payment });
      })
      .catch(() => {
        if (!cancelled) setCatalog({ loading: false, error: true, plans: [], payment: null });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const choosePlan = (id) => {
    setPlanId(id);
    setInvoice(null);
    setError('');
  };

  const reset = () => {
    setPlanId('');
    setReceipt(null);
    setInvoice(null);
    setSubmitted(null);
    setError('');
  };

  const submit = async () => {
    setError('');
    setSubmitting(true);
    try {
      // Step 1: create the invoice on the server (once; a retry reuses it).
      let current = invoice;
      if (!current) {
        const created = await apiFetch('/invoices', { method: 'POST', body: { plan_key: planId } });
        current = created.invoice;
        setInvoice(current);
      }

      // Step 2: upload the receipt with the chosen payment method.
      const form = new FormData();
      form.append('receipt', receipt);
      form.append('payment_method', method);
      const uploaded = await apiFetch(`/invoices/${current.id}/receipt`, { method: 'POST', body: form });
      setSubmitted(uploaded.invoice);
    } catch (err) {
      setError(errorMessage(err, d));
    } finally {
      setSubmitting(false);
    }
  };

  if (catalog.loading) return <div className="dashboard-card" id="new-subscription"><LoadingState message={d.loading} /></div>;
  if (catalog.error) return <div className="dashboard-card dashboard-card-error" id="new-subscription">{d.plansError}</div>;

  if (submitted) {
    return (
      <div className="dashboard-card" id="new-subscription">
        <h2>{d.successTitle}</h2>
        <p>{d.successText}</p>
        <div className="sub-lines">
          <div><span>{d.invoiceLabel}</span><strong dir="ltr">{submitted.invoice_number}</strong></div>
          <div><span>{d.statusLabel}</span><strong>{d.underReview}</strong></div>
        </div>
        <button type="button" className="btn btn-outline" onClick={reset}>{d.another}</button>
      </div>
    );
  }

  const selectedPlan = catalog.plans.find((p) => p.id === planId);

  return (
    <div className="dashboard-card" id="new-subscription">
      <h2>{d.newTitle}</h2>
      <p>{d.newIntro}</p>
      {!profileComplete && <ProfileCompletionGate />}

      <h3 className="step-title">{d.step1}</h3>
      <div className="plan-options">
        {catalog.plans.map((plan) => {
          const text = planText(plan, lang);
          return (
            <label key={plan.id} className={`plan-option ${planId === plan.id ? 'selected' : ''}`}>
              <input type="radio" name="plan" value={plan.id} checked={planId === plan.id} onChange={() => choosePlan(plan.id)} disabled={submitting || !profileComplete} />
              <span><b>{text.name}</b><small>{text.duration}</small></span>
              <strong>{formatPrice(plan.amount, lang)}</strong>
            </label>
          );
        })}
      </div>

      {selectedPlan && (
        <>
          <h3 className="step-title">{d.step2}</h3>
          <p className="amount-line">{d.amountToPay}: <strong>{formatPrice(selectedPlan.amount, lang)}</strong></p>
          <PaymentMethods
            method={method}
            onChange={setMethod}
            numbers={{ vodafone_cash: catalog.payment.vodafone_cash, instapay: catalog.payment.instapay }}
          />

          <h3 className="step-title">{d.step3}</h3>
          <ReceiptField receipt={receipt} onChange={setReceipt} disabled={submitting} />

          <RefundNote />
          {error && <p className="payment-error" role="alert">{error}</p>}
          <button type="button" className="btn btn-primary dashboard-submit" disabled={!receipt || submitting || !profileComplete} onClick={submit}>
            {submitting ? d.submitting : d.submit}
          </button>
        </>
      )}
    </div>
  );
}
