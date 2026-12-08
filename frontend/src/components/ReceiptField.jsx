import { useState } from 'react';
import useSettings from '../hooks/useSettings';
import { validateReceipt } from '../utils/receipt';

// File picker for the transfer receipt. It checks the file and passes a valid file (or null) to onChange.
export default function ReceiptField({ receipt, onChange, disabled = false }) {
  const { t } = useSettings();
  const c = t.checkout;
  const [error, setError] = useState('');

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    setError('');
    onChange(null);
    if (!file) return;

    const problem = validateReceipt(file);
    if (problem) {
      setError(c[problem]);
      event.target.value = '';
      return;
    }
    onChange(file);
  };

  return (
    <div className="receipt-upload-block">
      <label className="receipt-upload" htmlFor="payment-receipt">{c.receipt}
        <input
          id="payment-receipt"
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          onChange={handleChange}
          disabled={disabled}
        />
        <small>{c.fileRules}</small>
      </label>
      {receipt && <div className="receipt-file"><span>✓ {receipt.name}</span><small>{(receipt.size / (1024 * 1024)).toFixed(2)} MB</small></div>}
      {error && <p className="payment-error" role="alert">{error}</p>}
    </div>
  );
}
