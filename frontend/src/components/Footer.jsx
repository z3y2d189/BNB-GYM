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
      <span className="footer-legal">
        {t.copyright}{' · '}
        <a href="mailto:zemad2373@gmail.com" dir="ltr">zemad2373@gmail.com</a>
        {' · '}
        <a href="https://www.facebook.com/share/1CRCjBRSn6/" target="_blank" rel="noreferrer">{t.facebook}</a>
      </span>
    </footer>
  );
}
