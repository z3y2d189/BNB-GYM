import useSettings from '../hooks/useSettings';
import { MASSAGE_SESSION } from '../data/massageSession';
import { formatPrice } from '../data/plans';
import { sessionMessage, whatsappLink } from '../data/gymInfo';

// One wide card for the massage and cupping session, shown inside the Services section.
export default function SessionCard() {
  const { lang } = useSettings();
  const s = MASSAGE_SESSION[lang];

  return (
    <article className="session-card">
      <div className="session-main">
        <div className="section-kicker">{s.kicker}</div>
        <h3>{s.title}</h3>
        <p className="session-lead">{s.includesTitle}</p>
        <ul className="session-list">
          {s.includes.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <div className="session-meta">
          <span>{s.durationLabel}: <b>{s.duration}</b></span>
          <span>{s.locationLabel}: <b>{s.location}</b></span>
        </div>
      </div>
      <div className="session-prices">
        <h4>{s.pricesTitle}</h4>
        {MASSAGE_SESSION.prices.map((p) => (
          <div className="session-price-row" key={p.id}>
            <span>{p[lang]}</span>
            <span>
              {p.oldPrice && <s>{formatPrice(p.oldPrice, lang)}</s>}
              <strong>{formatPrice(p.price, lang)}</strong>
            </span>
          </div>
        ))}
        <a className="btn btn-primary" href={whatsappLink(sessionMessage(lang))} target="_blank" rel="noreferrer">{s.book} <span>↗</span></a>
      </div>
    </article>
  );
}
