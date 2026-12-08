import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import useSettings from '../hooks/useSettings';
import { whatsappLink } from '../data/gymInfo';

const ICONS = { pending: '◷', rejected: '✕', suspended: '!' };

// Shown when an account is pending approval, rejected, or suspended.
export default function AccountStatus({ status }) {
  const { t } = useSettings();
  const s = t.pages.accountStatus;
  const info = s[status];

  return (
    <AuthShell icon={ICONS[status]} title={info.title} intro={info.text} backLabel={s.home}>
      <div className="auth-form">
        <a className="btn btn-primary auth-submit" href={whatsappLink()} target="_blank" rel="noreferrer">{s.contact} <span>↗</span></a>
        <Link className="auth-forgot" to="/login">{s.signIn}</Link>
      </div>
    </AuthShell>
  );
}
