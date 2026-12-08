import useSettings from '../hooks/useSettings';
import PageHeader from '../components/PageHeader';
import HoursCard from '../components/HoursCard';
import { GYM_PHONE_DISPLAY, whatsappLink } from '../data/gymInfo';

export default function Contact() {
  const { t } = useSettings();
  const p = t.pages.contactPage;
  return (
    <main className="page-main">
      <PageHeader kicker={p.kicker} title={p.title} intro={p.intro} />
      <a className="btn btn-primary" href={whatsappLink()} target="_blank" rel="noreferrer">{p.whatsapp}<span>↗</span></a>
      <div className="contact-grid">
        <div className="contact-item"><h3>{p.addressLabel}</h3><p>{t.address}</p></div>
        <div className="contact-item"><h3>{p.phoneLabel}</h3><p dir="ltr" className="phone-text">{GYM_PHONE_DISPLAY}</p></div>
        <HoursCard />
      </div>
    </main>
  );
}
