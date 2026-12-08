import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import SubscriptionCard from '../components/dashboard/SubscriptionCard';
import NewSubscriptionCard from '../components/dashboard/NewSubscriptionCard';
import InvoiceHistoryCard from '../components/dashboard/InvoiceHistoryCard';
import TrainerRequestCard from '../components/dashboard/TrainerRequestCard';
import SubscriptionHistoryCard from '../components/dashboard/SubscriptionHistoryCard';
import ProfileCompletionNotice from '../components/ProfileCompletionNotice';
import { Link } from 'react-router-dom';
import { resolveApiAssetUrl } from '../api/client';
import MemberTrainingNotesCard from '../components/dashboard/MemberTrainingNotesCard';

// Member dashboard, built one section at a time.
export default function Dashboard() {
  const { t, lang } = useSettings();
  const { user, logout } = useAuth();
  const d = t.dashboard;

  return (
    <main className="dashboard-main">
      <div className="dashboard-head">
        <div>
          <div className="section-kicker">{d.kicker}</div>
          <div className="dashboard-identity">
            <span className="dashboard-avatar">
              {user?.profile_photo_url
                ? <img src={resolveApiAssetUrl(user.profile_photo_url)} alt={user.name} />
                : <span aria-hidden="true">{user?.name?.trim().charAt(0).toUpperCase()}</span>}
            </span>
            <div>
              <h1>{d.welcome}, {user?.name}</h1>
              <p className="dashboard-role">{d.role}: {d.roles[user?.role] ?? user?.role}</p>
            </div>
          </div>
        </div>
        <div className="dashboard-head-actions">
          <Link className="btn btn-outline" to="/account/profile">{d.profileSettings}</Link>
          <button type="button" className="btn btn-outline" onClick={logout}>{t.logoutNav}</button>
        </div>
      </div>
      <ProfileCompletionNotice once />
      <div className="dashboard-grid">
        <section className="dashboard-card nutrition-dashboard-link">
          <div className="section-kicker">{lang === 'ar' ? 'صحتك وأداؤك' : 'HEALTH & PERFORMANCE'}</div>
          <h2>{lang === 'ar' ? 'استمارة التغذية' : 'Nutrition profile'}</h2>
          <p>{lang === 'ar' ? 'سجّل بياناتك وأهدافك واحصل على تقدير مبدئي لاحتياجك اليومي.' : 'Add your details and goals to see an estimate of your daily needs.'}</p>
          <Link className="btn btn-primary" to="/nutrition">{lang === 'ar' ? 'فتح الاستمارة' : 'Open nutrition form'}</Link>
        </section>
        <SubscriptionCard />
        <SubscriptionHistoryCard />
        <NewSubscriptionCard />
        <InvoiceHistoryCard />
        <TrainerRequestCard />
        <MemberTrainingNotesCard />
      </div>
    </main>
  );
}
