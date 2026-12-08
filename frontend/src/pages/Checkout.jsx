import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import logo from '../assets/bnb-gym-logo.png';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import PaymentMethods from '../components/PaymentMethods';
import ReceiptField from '../components/ReceiptField';
import RefundNote from '../components/RefundNote';
import { apiFetch } from '../api/client';
import { PLANS, formatPrice } from '../data/plans';

function getErrorMessage(error, checkout) {
  if (!error.status) return checkout.networkError;
  if (error.status === 422 && error.errors) {
    const first = Object.values(error.errors)[0];
    return Array.isArray(first) ? first[0] : checkout.genericError;
  }
  if (error.status === 409) return checkout.invoiceConflict;
  if (error.status === 401 || error.status === 403) return checkout.sessionError;
  if (error.status === 429) return checkout.tooManyRequests;
  return checkout.genericError;
}

export default function Checkout() {
  const { planId } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { lang, t } = useSettings();
  const [catalog, setCatalog] = useState({ loading: true, error: false, plans: [], payment: null });
  const [method, setMethod] = useState('vodafone_cash');
  const [receipt, setReceipt] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const c = t.checkout;

  useEffect(() => {
    if (!user || user.status !== 'approved') return undefined;

    let cancelled = false;
    apiFetch('/plans')
      .then((data) => {
        if (!cancelled) setCatalog({ loading: false, error: false, plans: data.plans, payment: data.payment });
      })
      .catch(() => {
        if (!cancelled) setCatalog((current) => ({ ...current, loading: false, error: true }));
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (authLoading) return <main className="auth-main"><section className="auth-card">{c.loading}</section></main>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.status !== 'approved') return <Navigate to={`/account/${user.status}`} replace />;
  if (catalog.loading) return <main className="auth-main"><section className="auth-card">{c.loading}</section></main>;
  if (catalog.error) {
    return <main className="auth-main"><section className="auth-card dashboard-card-error">{c.loadError}</section></main>;
  }

  const plan = catalog.plans.find((item) => item.id === planId);
  if (!plan) return <Navigate to="/membership" replace />;

  const localPlan = PLANS.find((item) => item.id === plan.id);
  const text = {
    name: localPlan ? localPlan[lang].name : plan.name,
    duration: localPlan ? localPlan[lang].duration : (lang === 'ar' ? `${plan.duration_days} يوم` : `${plan.duration_days} days`),
  };
  const amount = formatPrice(plan.amount, lang);

  const submit = async () => {
    setError('');
    setSubmitting(true);

    try {
      let current = invoice;
      if (!current) {
        const created = await apiFetch('/invoices', {
          method: 'POST',
          body: { plan_key: plan.id },
        });
        current = created.invoice;
        setInvoice(current);
      }

      const form = new FormData();
      form.append('receipt', receipt);
      form.append('payment_method', method);
      const result = await apiFetch(`/invoices/${current.id}/receipt`, {
        method: 'POST',
        body: form,
      });
      setSubmitted(result.invoice);
    } catch (submitError) {
      setError(getErrorMessage(submitError, c));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const invoiceDate = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      year: 'numeric', month: 'long', day: 'numeric',
    }).format(new Date(submitted.created_at));

    return (
      <main className="auth-main">
        <section className="auth-card payment-card phase2-payment" aria-labelledby="payment-title">
          <div className="auth-brand"><img src={logo} alt="BNB GYM" /><span>BNB <b>GYM</b></span></div>
          <h1 id="payment-title">{c.successTitle}</h1>
          <p className="auth-intro">{c.successText}</p>
          <div className="invoice-panel">
            <div className="invoice-top">
              <div><small>{c.invoice}</small><strong dir="ltr">{submitted.invoice_number}</strong></div>
              <span className="invoice-status">{c.underReview}</span>
            </div>
            <div className="invoice-lines">
              <div><span>{c.invoiceDate}</span><strong>{invoiceDate}</strong></div>
              <div><span>{c.planLabel}</span><strong>{text.name}</strong></div>
              <div><span>{c.duration}</span><strong>{text.duration}</strong></div>
              <div className="invoice-total"><span>{c.amount}</span><strong>{amount}</strong></div>
            </div>
          </div>
          <Link className="btn btn-outline" to="/dashboard">{c.goToDashboard}</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-main">
      <section className="auth-card payment-card phase2-payment" aria-labelledby="payment-title">
        <Link className="auth-back" to="/">← {c.back}</Link>
        <div className="auth-brand"><img src={logo} alt="BNB GYM" /><span>BNB <b>GYM</b></span></div>
        <div className="section-kicker">{c.kicker}</div>
        <h1 id="payment-title">{c.title}</h1>
        <p className="auth-intro">{c.selected}: {text.name}</p>

        <section className="invoice-panel" aria-label={c.invoice}>
          <div className="invoice-lines">
            <div><span>{c.planLabel}</span><strong>{text.name}</strong></div>
            <div><span>{c.duration}</span><strong>{text.duration}</strong></div>
            <div className="invoice-total"><span>{c.amount}</span><strong>{amount}</strong></div>
          </div>
        </section>

        <PaymentMethods
          method={method}
          onChange={setMethod}
          numbers={{ vodafone_cash: catalog.payment.vodafone_cash, instapay: catalog.payment.instapay }}
        />
        <ReceiptField receipt={receipt} onChange={setReceipt} disabled={submitting} />
        <RefundNote />
        <div className="auth-notice">{c.notice}</div>
        {error && <p className="payment-error" role="alert">{error}</p>}
        <button
          className="btn btn-primary payment-whatsapp"
          type="button"
          disabled={!receipt || submitting}
          onClick={submit}
        >
          {submitting ? c.submitting : c.submitReceipt}
        </button>
      </section>
    </main>
  );
}
