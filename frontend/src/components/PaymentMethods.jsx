import { useState } from 'react';
import useSettings from '../hooks/useSettings';

// Payment method choice with the transfer numbers and copy buttons.
// Used by the checkout page and the dashboard. method is "vodafone_cash" or "instapay".
export default function PaymentMethods({ method, onChange, numbers }) {
  const { t } = useSettings();
  const c = t.checkout;
  const [copied, setCopied] = useState('');
  const [copyFailed, setCopyFailed] = useState(false);

  const copyValue = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyFailed(false);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  const paymentLabel = method === 'vodafone_cash' ? c.vodafone : c.instapay;

  return (
    <div className="payment-methods">
      <h3>{c.methods}</h3>
      <label className="payment-choice">
        <input type="radio" name="paymentMethod" value="vodafone_cash" checked={method === 'vodafone_cash'} onChange={() => onChange('vodafone_cash')} />
        <span><b>{c.vodafone}</b><small>{c.vodafoneLabel}</small></span>
      </label>
      <div className="payment-copy-row">
        <code dir="ltr">{numbers.vodafone_cash}</code>
        <button type="button" className="btn btn-outline copy-payment" onClick={() => copyValue(numbers.vodafone_cash, 'vodafone_cash')}>
          {copied === 'vodafone_cash' ? c.copied : c.copyNumber}
        </button>
      </div>
      <label className="payment-choice">
        <input type="radio" name="paymentMethod" value="instapay" checked={method === 'instapay'} onChange={() => onChange('instapay')} />
        <span><b>{c.instapay}</b><small>{c.instapayLabel}</small></span>
      </label>
      <div className="payment-copy-row">
        <code dir="ltr">{numbers.instapay}</code>
        <button type="button" className="btn btn-outline copy-payment" onClick={() => copyValue(numbers.instapay, 'instapay')}>
          {copied === 'instapay' ? c.copied : c.copyDetails}
        </button>
      </div>
      <p className="payment-selected-note">{c.selectedMethod}: <strong>{paymentLabel}</strong></p>
      {copyFailed && <p className="payment-error" role="alert">{c.copyFailed}</p>}
    </div>
  );
}
