import useSettings from '../hooks/useSettings';
import PageHeader from '../components/PageHeader';
import PlanCard from '../components/PlanCard';
import RefundNote from '../components/RefundNote';
import { PLANS } from '../data/plans';
import { whatsappLink } from '../data/gymInfo';

export default function Membership() {
  const { t } = useSettings();
  const p = t.pages.membershipPage;
  return (
    <main className="page-main">
      <PageHeader kicker={p.kicker} title={p.title} intro={p.intro} />
      <div className="plan-grid">
        {PLANS.map((plan, i) => <PlanCard key={plan.id} plan={plan} number={i + 1} />)}
      </div>
      <RefundNote />
      <p className="page-question">
        {p.question}{' '}
        <a className="text-link" href={whatsappLink()} target="_blank" rel="noreferrer">{t.pages.askWhatsapp} <span>↗</span></a>
      </p>
    </main>
  );
}
