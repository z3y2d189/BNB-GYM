import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';

export default function NotFound() {
  const { t } = useSettings();
  return (
    <main className="auth-main">
      <section className="auth-card">
        <div className="section-kicker">404</div>
        <h1>{t.notFound.title}</h1>
        <p className="auth-intro">{t.notFound.text}</p>
        <Link className="btn btn-primary auth-submit" to="/">{t.notFound.home} <span>↗</span></Link>
      </section>
    </main>
  );
}
