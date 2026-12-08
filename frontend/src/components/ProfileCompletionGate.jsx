import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import { formatMissingProfile, getMissingProfileFields } from '../utils/profile';

export default function ProfileCompletionGate() {
  const { user } = useAuth();
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const missing = getMissingProfileFields(user);

  if (missing.length === 0) return null;

  return (
    <aside className="profile-action-gate" role="alert">
      <strong>
        {ar
          ? `لاستكمال الطلب، أضف ${formatMissingProfile(missing, true)} لملفك الشخصي.`
          : `To continue, add your ${formatMissingProfile(missing, false)} to your profile.`}
      </strong>
      <Link to="/account/profile">{ar ? 'إكمال البيانات' : 'Complete profile'}</Link>
    </aside>
  );
}
