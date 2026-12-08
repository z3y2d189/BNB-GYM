import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import useSettings from '../hooks/useSettings';
import { apiFetch } from '../api/client';

export default function ResetPassword() {
  const { t } = useSettings();
  const r = t.pages.reset;
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setMessage('');
    setError('');

    if (data.get('password') !== data.get('confirm')) {
      setError(r.mismatch);
      return;
    }
    if (!token || !email) {
      setError(r.invalidLink);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: {
          token,
          email,
          password: data.get('password'),
          password_confirmation: data.get('confirm'),
        },
      });
      setMessage(r.success);
    } catch (requestError) {
      setError(requestError.status === 422 ? r.invalidLink : r.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell kicker={t.auth.kicker} title={r.title} intro={r.intro} backTo="/login" backLabel={r.back}>
      {message ? (
        <div className="auth-form">
          <p className="auth-notice" role="status">{message}</p>
          <Link className="btn btn-primary auth-submit" to="/login">{r.back}</Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>{r.newPassword}
            <input type="password" name="password" autoComplete="new-password" minLength={8} required disabled={submitting} />
          </label>
          <label>{r.confirm}
            <input type="password" name="confirm" autoComplete="new-password" minLength={8} required disabled={submitting} />
          </label>
          <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>{submitting ? r.submitting : r.submit} <span>↗</span></button>
          {error && <p className="auth-notice" role="alert">{error}</p>}
        </form>
      )}
    </AuthShell>
  );
}
