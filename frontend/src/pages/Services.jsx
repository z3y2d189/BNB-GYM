import useSettings from '../hooks/useSettings';
import PageHeader from '../components/PageHeader';
import ServiceGrid from '../components/ServiceGrid';

export default function Services() {
  const { t } = useSettings();
  const p = t.pages.servicesPage;
  return (
    <main className="page-main">
      <PageHeader kicker={p.kicker} title={p.title} intro={p.intro} />
      <ServiceGrid />
    </main>
  );
}
