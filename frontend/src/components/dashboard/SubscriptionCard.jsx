import { useCallback, useEffect, useId, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { apiFetch } from '../../api/client';
import { PLANS, formatPrice } from '../../data/plans';
import LoadingState from '../LoadingState';

function AttendanceQrScanner({ onScan, onError, ar }) {
  const scannerId = `attendance-qr-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    let disposed = false;
    let captured = false;
    let scanner;
    const start = import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (disposed) return;
      scanner = new Html5Qrcode(scannerId);
      return scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (captured) return;
          captured = true;
          onScan(decodedText);
        },
        () => {},
      );
    }).catch((scannerError) => {
      if (!disposed) onError(scannerError.message || (ar ? 'مقدرناش نفتح الكاميرا.' : 'Could not start the camera.'));
    });

    return () => {
      disposed = true;
      start.then(async () => {
        if (!scanner) return;
        if (scanner.isScanning) await scanner.stop();
        await scanner.clear();
      }).catch((scannerError) => {
        console.error('Could not stop the attendance QR scanner.', scannerError);
      });
    };
  }, [ar, onError, onScan, scannerId]);

  return <div id={scannerId} className="attendance-scanner" />;
}

// Shows the member's current subscription (GET /subscriptions/current).
export default function SubscriptionCard() {
  const { lang, t } = useSettings();
  const d = t.dashboard;
  const [state, setState] = useState({
    loading: true,
    error: false,
    subscription: null,
    upcomingSubscription: null,
    daysRemaining: 0,
    sessionsUsed: 0,
    sessionsRemaining: null,
    checkedInToday: false,
  });
  const [scanning, setScanning] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [attendanceError, setAttendanceError] = useState('');

  const refreshSubscription = useCallback(async () => {
    const data = await apiFetch('/subscriptions/current');
    setState({
      loading: false,
      error: false,
      subscription: data.subscription,
      upcomingSubscription: data.upcoming_subscription,
      daysRemaining: data.days_remaining,
      sessionsUsed: data.sessions_used,
      sessionsRemaining: data.sessions_remaining,
      checkedInToday: data.checked_in_today,
    });
  }, []);

  const checkIn = useCallback(async (qrToken) => {
    setCheckingIn(true);
    setAttendanceError('');
    try {
      await apiFetch('/attendance/check-in', { method: 'POST', body: { qr_token: qrToken } });
      await refreshSubscription();
    } catch (requestError) {
      setAttendanceError(requestError.message || (lang === 'ar' ? 'مقدرناش نسجل الحضور.' : 'Could not record attendance.'));
    } finally {
      setCheckingIn(false);
      setScanning(false);
    }
  }, [lang, refreshSubscription]);

  const scanError = useCallback((message) => {
    setAttendanceError(message);
    setScanning(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    apiFetch('/subscriptions/current')
      .then((data) => {
        if (!cancelled) setState({
          loading: false,
          error: false,
          subscription: data.subscription,
          upcomingSubscription: data.upcoming_subscription,
          daysRemaining: data.days_remaining,
          sessionsUsed: data.sessions_used,
          sessionsRemaining: data.sessions_remaining,
          checkedInToday: data.checked_in_today,
        });
      })
      .catch(() => {
        if (!cancelled) setState({
          loading: false,
          error: true,
          subscription: null,
          upcomingSubscription: null,
          daysRemaining: 0,
          sessionsUsed: 0,
          sessionsRemaining: null,
          checkedInToday: false,
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.loading) return <div className="dashboard-card"><LoadingState message={d.loading} /></div>;
  if (state.error) return <div className="dashboard-card dashboard-card-error">{d.loadError}</div>;

  if (!state.subscription) {
    if (state.upcomingSubscription) {
      const { invoice, starts_at: startsAt, ends_at: endsAt } = state.upcomingSubscription;
      const planName = invoice?.plan_name
        || PLANS.find((plan) => plan.id === invoice?.plan_key)?.[lang].name
        || (lang === 'ar' ? 'اشتراكك القادم' : 'Upcoming membership');
      const startDate = new Date(startsAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        year: 'numeric', month: 'long', day: 'numeric',
      });
      const endDate = new Date(endsAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        year: 'numeric', month: 'long', day: 'numeric',
      });

      return (
        <div className="dashboard-card">
          <div className="section-kicker">{lang === 'ar' ? 'اشتراك قادم' : 'UPCOMING MEMBERSHIP'}</div>
          <h2>{planName}</h2>
          <p>{lang === 'ar' ? 'اشتراكك محفوظ وسيبدأ في التاريخ الموضح.' : 'Your membership is scheduled to begin on the date shown.'}</p>
          <div className="sub-lines">
            <div><span>{lang === 'ar' ? 'تاريخ البداية' : 'Starts on'}</span><strong>{startDate}</strong></div>
            <div><span>{lang === 'ar' ? 'تاريخ النهاية' : 'Ends on'}</span><strong>{endDate}</strong></div>
            {invoice?.amount !== undefined && <div><span>{d.amount}</span><strong>{formatPrice(Number(invoice.amount), lang)}</strong></div>}
          </div>
          <span className="role-status role-status-pending">{lang === 'ar' ? 'مجدول' : 'Scheduled'}</span>
        </div>
      );
    }

    return (
      <div className="dashboard-card">
        <h2>{d.noSubTitle}</h2>
        <p>{d.noSubText}</p>
        <a className="btn btn-primary" href="#new-subscription">{d.choosePlan}</a>
      </div>
    );
  }

  const { invoice, ends_at: endsAt } = state.subscription;
  const planName = invoice.plan_name || PLANS.find((p) => p.id === invoice.plan_key)?.[lang].name;
  const endDate = new Date(endsAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="dashboard-card">
      <h2>{planName}</h2>
      <div className="sub-lines">
        <div><span>{d.amount}</span><strong>{formatPrice(Number(invoice.amount), lang)}</strong></div>
        <div><span>{d.endsOn}</span><strong>{endDate}</strong></div>
        <div><span>{d.daysRemaining}</span><strong>{state.daysRemaining}</strong></div>
      </div>
      {state.subscription.session_limit !== null && (
        <div className="attendance-member-panel">
          <div className="sub-lines">
            <div>
              <span>{lang === 'ar' ? 'الحصص المتبقية' : 'Sessions remaining'}</span>
              <strong>{state.sessionsRemaining} / {state.subscription.session_limit}</strong>
            </div>
            <div>
              <span>{lang === 'ar' ? 'الحصص المستخدمة' : 'Sessions used'}</span>
              <strong>{state.sessionsUsed}</strong>
            </div>
          </div>
          {state.checkedInToday ? (
            <p>{lang === 'ar' ? 'تم تسجيل حضورك النهارده.' : 'Your attendance is recorded for today.'}</p>
          ) : state.sessionsRemaining > 0 ? (
            scanning ? (
              <>
                <p>{lang === 'ar' ? 'وجّه الكاميرا ناحية كود الجيم.' : 'Point your camera at the gym QR code.'}</p>
                <AttendanceQrScanner
                  ar={lang === 'ar'}
                  onScan={checkIn}
                  onError={scanError}
                />
                <button type="button" className="btn btn-outline" onClick={() => setScanning(false)}>
                  {lang === 'ar' ? 'إلغاء المسح' : 'Cancel scan'}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" disabled={checkingIn} onClick={() => setScanning(true)}>
                {checkingIn
                  ? (lang === 'ar' ? 'جاري تسجيل الحضور…' : 'Recording attendance…')
                  : (lang === 'ar' ? 'امسح كود الحضور' : 'Scan attendance QR')}
              </button>
            )
          ) : (
            <p>{lang === 'ar' ? 'استخدمت كل الحصص المتاحة في الاشتراك.' : 'All sessions in this membership have been used.'}</p>
          )}
          {attendanceError && <p className="payment-error" role="alert">{attendanceError}</p>}
        </div>
      )}
    </div>
  );
}
