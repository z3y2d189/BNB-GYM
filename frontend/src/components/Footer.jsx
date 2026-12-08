import { Link } from 'react-router-dom';
import logo from '../assets/bnb-gym-logo.png';
import useSettings from '../hooks/useSettings';

export default function Footer() {
  const { t } = useSettings();

  return (
    <footer className="footer">
      <Link className="brand" to="/">
        <img src={logo} alt="" /><span>BNB <b>GYM</b></span>
      </Link>
      <p>{t.footer}</p>
      <span>{t.copyright}</span>
    </footer>
  );
}
