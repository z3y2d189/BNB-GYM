import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';
import PageHeader from '../components/PageHeader';
import HoursCard from '../components/HoursCard';

export default function About() {
  const { t } = useSettings();
  const a = t.pages.about;

  return (
    <main className="page-main">
      <PageHeader kicker={a.kicker} title={a.title} />
      <div className="about-text">
        {a.paragraphs.map((text) => <p key={text}>{text}</p>)}
      </div>
      <h2 className="page-subtitle">{a.philosophyTitle}</h2>
      <div className="pillar-grid">
        {a.pillars.map(([title, text], i) => (
          <article className="pillar-card" key={title}>
            <span>0{i + 1}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <HoursCard />
      <div className="contact-panel page-cta">
        <div><h2>{a.ctaTitle}</h2><p>{a.ctaText}</p></div>
        <Link className="btn btn-primary" to="/membership">{a.cta}<span>↗</span></Link>
      </div>
    </main>
  );
}
