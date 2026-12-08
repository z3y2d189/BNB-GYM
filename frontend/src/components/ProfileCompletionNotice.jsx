import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSettings from '../hooks/useSettings';
import useAuth from '../hooks/useAuth';
import { formatMissingProfile, getMissingProfileFields } from '../utils/profile';

export default function ProfileCompletionNotice({ once = false }) {
  const { lang } = useSettings();
  const { user } = useAuth();
  const ar = lang === 'ar';
  const missing = getMissingProfileFields(user);
  const sessionKey = `bnb-profile-notice-${user?.id}`;
  const [visible, setVisible] = useState(() => {
    if (!once || !user) return true;
    try {
      return !sessionStorage.getItem(sessionKey);
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!once || !visible || !user) return;
    try {
      sessionStorage.setItem(sessionKey, 'seen');
    } catch {
      // Dismissal is session-scoped when storage is available.
    }
  }, [once, sessionKey, user, visible]);

  if (!user || missing.length === 0 || !visible) return null;

  const fields = formatMissingProfile(missing, ar);
  return (
    <aside className="profile-completion-notice" role="status">
      <span className="profile-notice-icon" aria-hidden="true">!</span>
      <div>
        <strong>{ar ? `لاستكمال ملفك، أضف ${fields}.` : `Complete your profile by adding your ${fields}.`}</strong>
        <p>{ar ? 'البيانات دي مطلوبة لإرسال طلب تدريب أو بدء طلب اشتراك.' : 'These details are required before you request a trainer or membership.'}</p>
      </div>
      <Link className="btn btn-outline" to="/account/profile">{ar ? 'إكمال الملف' : 'Complete profile'}</Link>
      {once && (
        <button
          type="button"
          className="profile-notice-dismiss"
          aria-label={ar ? 'إغلاق التنبيه' : 'Dismiss notice'}
          onClick={() => setVisible(false)}
        >×</button>
      )}
    </aside>
  );
}
