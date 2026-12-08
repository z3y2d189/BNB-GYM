import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';
import { formatPrice } from '../data/plans';

export default function PlanCard({ plan, number }) {
  const { lang, t } = useSettings();
  const text = plan[lang];

  return (
    <article className={`plan-card ${plan.featured ? 'featured' : ''}`}>
      {plan.featured && <span className="popular">{t.featured}</span>}
      <span className="plan-number">0{number}</span>
      <h3>{text.name}</h3>
      <p>{text.description}</p>
      <div className="plan-price">
        <strong>{formatPrice(plan.price, lang)}</strong>
        <small>{text.duration}</small>
      </div>
      <Link className={`btn ${plan.featured ? 'btn-primary' : 'btn-outline'}`} to={`/checkout/${plan.id}`}>
        {t.choosePlan} <span>↗</span>
      </Link>
    </article>
  );
}
