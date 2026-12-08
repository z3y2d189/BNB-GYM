import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import useSettings from '../../hooks/useSettings';
import LoadingState from '../LoadingState';

const QRCodeSVG = lazy(() => import('qrcode.react').then((module) => ({ default: module.QRCodeSVG })));

export default function AdminAttendanceManager() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [members, setMembers] = useState([]);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);

  const refreshMembers = useCallback(async () => {
    const data = await apiFetch('/admin/attendance');
    setMembers(data.members);
  }, []);

  const refreshToken = useCallback(async () => {
    try {
      const data = await apiFetch('/admin/attendance/qr-token', { method: 'POST' });
      setToken(data);
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نجهز كود الحضور.' : 'Could not create the attendance QR code.'));
    }
  }, [ar]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([apiFetch('/admin/attendance'), apiFetch('/admin/attendance/qr-token', { method: 'POST' })])
      .then(([attendanceData, qrData]) => {
        if (cancelled) return;
        setMembers(attendanceData.members);
        setToken(qrData);
        setLoading(false);
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.message || (ar ? 'مقدرناش نحمّل بيانات الحضور.' : 'Could not load attendance data.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  useEffect(() => {
    const interval = window.setInterval(refreshToken, 90000);
    return () => window.clearInterval(interval);
  }, [refreshToken]);

  const recordAttendance = async (member) => {
    setWorkingId(member.user.id);
    setError('');
    try {
      await apiFetch(`/admin/attendance/members/${member.user.id}/check-in`, { method: 'POST' });
      await refreshMembers();
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نسجل الحضور.' : 'Could not record attendance.'));
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <section className="dashboard-card admin-attendance-card">
      <div className="admin-section-heading">
        <div>
          <div className="section-kicker">{ar ? 'إدارة الحضور' : 'ATTENDANCE'}</div>
          <h2>{ar ? 'تسجيل حصص الأعضاء' : 'Member attendance'}</h2>
        </div>
      </div>
      {error && <p className="payment-error" role="alert">{error}</p>}
      {loading ? <LoadingState message={ar ? 'جاري تحميل الحضور…' : 'Loading attendance…'} /> : (
        <div className="attendance-layout">
          <div className="attendance-qr-panel">
            <h3>{ar ? 'تسجيل عن طريق QR' : 'QR check-in'}</h3>
            <p>{ar ? 'خلي العضو يمسح الكود من لوحة حسابه. الكود بيتجدد تلقائيًا.' : 'Members scan this code from their dashboard. It refreshes automatically.'}</p>
            {token && (
              <Suspense fallback={<span>{ar ? 'جاري تجهيز الكود…' : 'Preparing QR code…'}</span>}>
                <QRCodeSVG value={token.token} size={220} level="M" aria-label={ar ? 'كود تسجيل الحضور' : 'Attendance QR code'} />
              </Suspense>
            )}
            {token && <small>{ar ? 'صالح حتى' : 'Valid until'}: {new Date(token.expires_at).toLocaleTimeString(ar ? 'ar-EG' : 'en-GB')}</small>}
            <button type="button" className="btn btn-outline" onClick={refreshToken}>
              {ar ? 'تجديد الكود' : 'Refresh QR code'}
            </button>
          </div>
          <div className="attendance-members">
            <h3>{ar ? 'تسجيل يدوي من الأدمن' : 'Manual admin check-in'}</h3>
            {members.length === 0 ? (
              <div className="empty-state">{ar ? 'مفيش أعضاء عندهم اشتراك 15 حصة فعّال.' : 'No members have an active 15-session membership.'}</div>
            ) : (
              <div className="role-list">
                {members.map((member) => (
                  <div className="role-row" key={member.subscription_id}>
                    <div>
                      <b>{member.user.name}</b>
                      <small>{ar ? 'المتبقي' : 'Remaining'}: {member.sessions_remaining} / {member.session_limit}</small>
                    </div>
                    {member.checked_in_today ? (
                      <span className="role-status role-status-approved">{ar ? 'حضر اليوم' : 'Checked in today'}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={workingId === member.user.id || member.sessions_remaining < 1}
                        onClick={() => recordAttendance(member)}
                      >
                        {workingId === member.user.id ? (ar ? 'جاري التسجيل…' : 'Recording…') : (ar ? 'تسجيل حضور' : 'Record attendance')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
