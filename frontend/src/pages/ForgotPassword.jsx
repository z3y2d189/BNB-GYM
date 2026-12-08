import { useState } from 'react';
import AuthShell from '../components/AuthShell';
import useSettings from '../hooks/useSettings';
import { apiFetch } from '../api/client';

export default function ForgotPassword() {
  const { t } = useSettings();
  const f = t.pages.forgot;
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    setSubmitting(true);

    try {
      const form = new FormData(e.currentTarget);
      await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: { email: form.get('email') },
      });
      setNotice(f.notice);
    } catch (requestError) {
      setError(requestError.status === 429 ? f.tooManyRequests : f.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell kicker={t.auth.kicker} title={f.title} intro={f.intro} backTo="/login" backLabel={f.back}>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>{t.auth.email}
          <input type="email" name="email" autoComplete="email" required placeholder="name@example.com" disabled={submitting} />
        </label>
        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>{submitting ? f.submitting : f.submit} <span>↗</span></button>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-notice" role="alert">{error}</p>}
      </form>
    </AuthShell>
  );
}
