import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import GymLoadingScreen from '../components/GymLoadingScreen';
import useSettings from '../hooks/useSettings';
import useAuth from '../hooks/useAuth';

// One page for both sign-in and registration, connected to the Laravel API.
export default function AuthPage({ mode }) {
  const { t, lang } = useSettings();
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const a = t.auth;
  const ar = lang === 'ar';
  const isLogin = mode === 'login';
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const form = new FormData(e.target);
    const email = form.get('email');
    const password = form.get('password');

    if (!isLogin) {
      const name = form.get('name');
      const phone = form.get('phone');
      const height = form.get('height');
      const weight = form.get('weight');
      const confirmPassword = form.get('confirmPassword');

      if (password !== confirmPassword) {
        setError(t.pages.reset.mismatch);
        return;
      }

      setSubmitting(true);
      try {
        await register(name, email, phone, height, weight, password, confirmPassword);
        setNotice(a.registerSuccess);
        e.target.reset();
      } catch (err) {
        setError(err.message || a.genericError);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email, password);
      const dashboardByRole = {
        member: '/dashboard',
        trainer: '/trainer/dashboard',
        admin: '/admin/dashboard',
      };
      const from = location.state?.from;
      const destination = from?.pathname
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : dashboardByRole[user.role] || '/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      if (err.accountStatus) {
        navigate(`/account/${err.accountStatus}`);
      } else if (err.code === 'API_UNAVAILABLE') {
        setError(ar
          ? 'خادم تسجيل الدخول غير متصل. شغّل خادم Laravel وحاول مرة أخرى.'
          : 'The login server is offline. Start the Laravel API and try again.');
      } else {
        setError(err.message || a.genericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isLogin && submitting) {
    return (
      <GymLoadingScreen
        title={a.loginLoadingTitle}
        message={a.loginLoadingMessage}
        tagline={a.loginLoadingTagline}
      />
    );
  }

  return (
    <AuthShell
      kicker={a.kicker}
      title={isLogin ? a.loginTitle : a.registerTitle}
      intro={isLogin ? a.loginIntro : a.registerIntro}
      backLabel={a.back}
    >
      <form className="auth-form" onSubmit={handleSubmit} key={mode}>
        {!isLogin && (
          <label>{a.fullName}
            <input type="text" name="name" autoComplete="name" required placeholder={a.namePlaceholder} />
          </label>
        )}
        {!isLogin && (
          <>
            <label>{a.phone}
              <input type="tel" name="phone" autoComplete="tel" maxLength="30" required placeholder={a.phonePlaceholder} />
            </label>
            <div className="profile-measurements">
              <label>{a.height}
                <input type="number" name="height" min="50" max="300" step="0.1" required />
              </label>
              <label>{a.weight}
                <input type="number" name="weight" min="20" max="500" step="0.1" required />
              </label>
            </div>
            <p className="profile-measurement-note">{a.measurementRules}</p>
          </>
        )}
        <label>{a.email}
          <input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
        </label>
        <label>{a.password}
          <input type="password" name="password" autoComplete={isLogin ? 'current-password' : 'new-password'} minLength={8} required placeholder={a.passwordPlaceholder} />
        </label>
        {!isLogin && (
          <label>{a.confirmPassword}
            <input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required placeholder={a.confirmPasswordPlaceholder} />
          </label>
        )}
        {isLogin && <Link className="auth-forgot" to="/forgot-password">{t.pages.forgotLink}</Link>}
        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
          {isLogin ? a.loginSubmit : a.registerSubmit} <span>↗</span>
        </button>
        {error && <p className="auth-notice" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
    </AuthShell>
  );
}