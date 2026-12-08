import { Link } from 'react-router-dom';
import logo from '../assets/bnb-gym-logo.png';

// The card used by the sign-in, registration, password and account-status screens.
export default function AuthShell({ children, kicker, title, intro, icon, backTo = '/', backLabel }) {
  return (
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-back" to={backTo}>← {backLabel}</Link>
        <div className="auth-brand"><img src={logo} alt="BNB GYM" /><span>BNB <b>GYM</b></span></div>
        {icon && <div className="status-icon" aria-hidden="true">{icon}</div>}
        {kicker && <div className="section-kicker">{kicker}</div>}
        <h1 id="auth-title">{title}</h1>
        {intro && <p className="auth-intro">{intro}</p>}
        {children}
      </section>
    </main>
  );
}
