import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';
import PlanCard from '../components/PlanCard';
import ServiceGrid from '../components/ServiceGrid';
import RefundNote from '../components/RefundNote';
import { PLANS } from '../data/plans';
import { whatsappLink } from '../data/gymInfo';

export default function Home() {
  const { t } = useSettings();

  return (
    <main>
      <section className="hero" id="home">
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line" />{t.eyebrow}</div>
          <h1>{t.headlineA}<br /><span>{t.headlineB}</span></h1>
          <p className="hero-copy">{t.intro}</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/membership">{t.explore}<span>↗</span></Link>
            <Link className="btn btn-ghost" to="/about">{t.learn}</Link>
          </div>
          <div className="hero-metrics">
            <div><strong>01</strong><span>{t.stat1}</span></div>
            <div><strong>02</strong><span>{t.stat2}</span></div>
            <div><strong>03</strong><span>{t.stat3}</span></div>
          </div>
        </div>
        <div className="hero-visual" aria-label="Gym training atmosphere">
          <div className="visual-overlay" />
          <div className="hero-stamp"><span>BNB</span><b>GYM</b><i>TRAIN WITH PURPOSE</i></div>
          <div className="visual-caption"><span>01 / 03</span><span>STRENGTH · FOCUS · CONSISTENCY</span></div>
        </div>
        <div className="hero-side-label">BUILT FOR PROGRESS</div>
      </section>

      <section className="about section-wrap" id="about">
        <div className="section-kicker">{t.aboutTag}</div>
        <div className="about-grid">
          <h2>{t.aboutTitle}</h2>
          <p>{t.aboutText}</p>
        </div>
        <Link className="text-link" to="/about">{t.pages.learnAbout} <span>↗</span></Link>
        <div className="about-rule"><span>BNB GYM</span><span>EST. YOUR NEXT CHAPTER</span></div>
      </section>

      <section className="services section-wrap" id="services">
        <div className="section-heading">
          <div><div className="section-kicker">{t.servicesTag}</div><h2>{t.servicesTitle}</h2></div>
          <span className="section-index">01 — 0{t.services.length + 1}</span>
        </div>
        <ServiceGrid />
      </section>

      <section className="membership section-wrap" id="membership">
        <div className="section-heading">
          <div><div className="section-kicker">{t.plansTag}</div><h2>{t.plansTitle}</h2></div>
          <span className="section-index">MEMBERSHIP / 01</span>
        </div>
        <div className="plan-grid">
          {PLANS.map((plan, i) => <PlanCard key={plan.id} plan={plan} number={i + 1} />)}
        </div>
        <RefundNote />
      </section>

      <section className="trainers section-wrap" id="trainers">
        <div className="trainer-panel">
          <div>
            <div className="section-kicker">{t.trainersTag}</div>
            <h2>{t.trainersTitle}</h2>
            <p>{t.trainersText}</p>
            <Link className="btn btn-primary" to="/trainers">{t.pages.meetTrainers}<span>↗</span></Link>
          </div>
          <div className="trainer-mark"><span>BNB</span><b>GYM</b><div className="mark-bolt">ϟ</div></div>
        </div>
      </section>

      <section className="contact section-wrap" id="contact">
        <div className="contact-panel">
          <div>
            <div className="section-kicker">BNB GYM / CONTACT</div>
            <h2>{t.ctaTitle}</h2>
            <p>{t.ctaText}</p>
          </div>
          <a className="btn btn-primary" href={whatsappLink()} target="_blank" rel="noreferrer">{t.contact}<span>↗</span></a>
        </div>
        <div className="contact-details"><span>⌖ {t.address}</span><span>◷ {t.hours}</span><span>☎ {t.phone}</span></div>
      </section>
    </main>
  );
}
