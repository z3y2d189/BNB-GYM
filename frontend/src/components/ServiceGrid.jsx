import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';
import SessionCard from './SessionCard';

const icons = ['↗', '✦', '◈'];

// The service cards plus the massage and cupping card. Used on the homepage and the Services page.
export default function ServiceGrid() {
  const { t } = useSettings();
  return (
    <div className="service-grid">
      {t.services.map((service, i) => (
        <article className="service-card" key={service[0]}>
          <div className="card-top"><span>0{i + 1}</span><span>{icons[i]}</span></div>
          <h3>{service[0]}</h3>
          <p>{service[1]}</p>
          <Link className="text-link" to="/contact">{t.learnMore} <span>↗</span></Link>
        </article>
      ))}
      <SessionCard />
    </div>
  );
}
