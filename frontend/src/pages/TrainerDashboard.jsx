import { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import { apiFetch, resolveApiAssetUrl } from '../api/client';
import LoadingState from '../components/LoadingState';
import ProfileCompletionNotice from '../components/ProfileCompletionNotice';
import TrainerNutritionProfileDialog from '../components/dashboard/TrainerNutritionProfileDialog';
import TrainerAvailabilityManager from '../components/dashboard/TrainerAvailabilityManager';
import TrainerMemberNotes from '../components/dashboard/TrainerMemberNotes';
import { Link } from 'react-router-dom';

export default function TrainerDashboard() {
  const { user, logout } = useAuth();
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [requests, setRequests] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [memberDetail, setMemberDetail] = useState(null);
  const [memberDetailLoading, setMemberDetailLoading] = useState(false);
  const [nutritionMemberId, setNutritionMemberId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [requestsData, membersData] = await Promise.all([
        apiFetch('/trainer/requests'),
        apiFetch('/trainer/members'),
      ]);
      setRequests(requestsData.requests);
      setMembers(membersData.members);
    } catch {
      setError(ar ? 'مقدرناش نحمّل بيانات المدرب.' : 'Could not load trainer data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch('/trainer/requests'),
      apiFetch('/trainer/members'),
    ])
      .then(([requestsData, membersData]) => {
        if (cancelled) return;
        setRequests(requestsData.requests);
        setMembers(membersData.members);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(ar ? 'مقدرناش نحمّل بيانات المدرب.' : 'Could not load trainer data.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar]);

  const updateRequest = async (id, action) => {
    setWorkingId(id);
    setError('');
    try {
      await apiFetch(`/trainer/requests/${id}/${action}`, { method: 'PATCH' });
      await load();
    } catch {
      setError(ar ? 'مقدرناش تحديث الطلب.' : 'Could not update the request.');
    } finally {
      setWorkingId(null);
    }
  };

  const dateLabel = (value) => value
    ? new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
    : ar ? 'غير محدد' : 'Not set';
  const visibleRequests = filter === 'all' ? requests : requests.filter((request) => request.status === filter);
  const openMember = async (id) => {
    setMemberDetail({ loading: true, member: null, error: '' });
    setMemberDetailLoading(true);
    try {
      const data = await apiFetch(`/trainer/members/${id}`);
      setMemberDetail({ loading: false, member: data.member, error: '' });
    } catch (requestError) {
      setMemberDetail({
        loading: false,
        member: null,
        error: requestError.status === 404
          ? (ar ? 'تفاصيل المتدرب غير متاحة أو لم يعد الطلب مقبولًا.' : 'Member details are unavailable or the request is no longer accepted.')
          : (ar ? 'مقدرناش نحمّل بيانات المتدرب.' : 'Could not load member details.'),
      });
    } finally {
      setMemberDetailLoading(false);
    }
  };

  useEffect(() => {
    if (!memberDetail) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !memberDetailLoading) setMemberDetail(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [memberDetail, memberDetailLoading]);

  return (
    <main className="dashboard-main">
      <div className="dashboard-head">
        <div>
          <div className="section-kicker">{ar ? 'منطقة المدرب' : 'TRAINER AREA'}</div>
          <div className="dashboard-identity">
            <span className="dashboard-avatar">
              {user?.profile_photo_url
                ? <img src={resolveApiAssetUrl(user.profile_photo_url)} alt={user.name} />
                : <span aria-hidden="true">{user?.name?.trim().charAt(0).toUpperCase()}</span>}
            </span>
            <div>
              <h1>{ar ? 'أهلاً' : 'Welcome'}, {user?.name}</h1>
              <p className="dashboard-role">{ar ? 'الصفة' : 'Role'}: {ar ? 'مدرب' : 'Trainer'}</p>
            </div>
          </div>
        </div>
        <div className="dashboard-head-actions">
          <Link className="btn btn-outline" to="/account/profile">{ar ? 'إعدادات الملف' : 'Profile settings'}</Link>
          <button type="button" className="btn btn-outline" onClick={logout}>{ar ? 'تسجيل خروج' : 'Logout'}</button>
        </div>
      </div>
      <ProfileCompletionNotice once />

      {loading ? (
        <div className="dashboard-card"><LoadingState message={ar ? 'جاري تحميل بياناتك…' : 'Loading your information…'} /></div>
      ) : (
        <div className="dashboard-grid role-dashboard-grid">
          <TrainerAvailabilityManager />
          <section className="dashboard-card">
            <h2>{ar ? 'طلبات التدريب' : 'Training requests'}</h2>
            <div className="request-filters" role="group" aria-label={ar ? 'تصفية الطلبات' : 'Filter requests'}>
              {['all', 'pending', 'accepted', 'rejected'].map((status) => (
                <button key={status} type="button" className={filter === status ? 'active' : ''} onClick={() => setFilter(status)}>
                  {status === 'all' ? (ar ? 'الكل' : 'All') : ar
                    ? ({ pending: 'معلقة', accepted: 'مقبولة', rejected: 'مرفوضة' })[status]
                    : status[0].toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
            {visibleRequests.length === 0 ? (
              <p>{ar ? 'مفيش طلبات بالحالة دي.' : 'No requests in this state.'}</p>
            ) : (
              <div className="role-list">
                {visibleRequests.map((request) => (
                  <div className="role-row" key={request.id}>
                    <div>
                      <b>{request.status === 'accepted' ? request.member?.name : (ar ? 'طلب تدريب جديد' : 'Training request')}</b>
                      {request.status === 'accepted' && <small>{request.member?.email}</small>}
                      {request.status === 'pending' && <small>{ar ? `وصل ${dateLabel(request.created_at)}` : `Received ${dateLabel(request.created_at)}`}</small>}
                    </div>
                    {request.status === 'pending' ? (
                      <div className="role-actions">
                        <button className="btn btn-primary" type="button" disabled={workingId === request.id} onClick={() => updateRequest(request.id, 'accept')}>
                          {ar ? 'قبول' : 'Accept'}
                        </button>
                        <button className="btn btn-outline" type="button" disabled={workingId === request.id} onClick={() => updateRequest(request.id, 'reject')}>
                          {ar ? 'رفض' : 'Reject'}
                        </button>
                      </div>
                    ) : (
                      <span className={`role-status role-status-${request.status}`}>
                        {ar ? ({ accepted: 'مقبول', rejected: 'مرفوض' })[request.status] : request.status[0].toUpperCase() + request.status.slice(1)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-card">
            <h2>{ar ? 'الأعضاء' : 'Accepted members'}</h2>
            {members.length === 0 ? (
              <p>{ar ? 'لا يوجد أعضاء مقبولين بعد.' : 'No accepted members yet.'}</p>
            ) : (
              <div className="role-list">
                {members.map((member) => (
                  <div className="role-row" key={member.id}>
                    <div>
                      <b>{member.name}</b>
                      <small>{member.email}</small>
                    </div>
                    <div className="role-member-meta">
                      <span>{ar ? 'الاشتراك حتى' : 'Subscription until'}: {dateLabel(member.current_subscription?.ends_at)}</span>
                    </div>
                    <div className="role-actions">
                      <button className="btn btn-outline" type="button" disabled={memberDetailLoading} onClick={() => openMember(member.id)}>
                        {ar ? 'عرض التفاصيل' : 'View details'}
                      </button>
                      <button className="btn btn-outline" type="button" onClick={() => setNutritionMemberId(member.id)}>
                        {ar ? 'استمارة التغذية' : 'Nutrition form'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
      {error && <p className="payment-error" role="alert">{error}</p>}
      {memberDetail && (
        <div className="confirm-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !memberDetailLoading) setMemberDetail(null);
        }}>
          <section className="confirm-dialog trainer-member-dialog" role="dialog" aria-modal="true" aria-labelledby="trainer-member-title">
            <button type="button" className="dialog-close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setMemberDetail(null)}>×</button>
            <h2 id="trainer-member-title">{ar ? 'بيانات المتدرب' : 'Member details'}</h2>
            {memberDetail.loading ? <LoadingState message={ar ? 'جاري تحميل البيانات…' : 'Loading details…'} /> : memberDetail.error ? (
              <p className="payment-error" role="alert">{memberDetail.error}</p>
            ) : (
              <dl className="member-detail-list">
                <div><dt>{ar ? 'الاسم' : 'Name'}</dt><dd>{memberDetail.member.name}</dd></div>
                <div><dt>{ar ? 'البريد' : 'Email'}</dt><dd>{memberDetail.member.email}</dd></div>
                <div><dt>{ar ? 'الهاتف' : 'Phone'}</dt><dd>{memberDetail.member.phone || '—'}</dd></div>
                <div><dt>{ar ? 'الطول' : 'Height'}</dt><dd>{memberDetail.member.height ? `${memberDetail.member.height} ${ar ? 'سم' : 'cm'}` : '—'}</dd></div>
                <div><dt>{ar ? 'الوزن' : 'Weight'}</dt><dd>{memberDetail.member.weight ? `${memberDetail.member.weight} ${ar ? 'كجم' : 'kg'}` : '—'}</dd></div>
                <div><dt>{ar ? 'الاشتراك الحالي' : 'Current subscription'}</dt><dd>{memberDetail.member.current_subscription ? dateLabel(memberDetail.member.current_subscription.ends_at) : (ar ? 'لا يوجد اشتراك نشط' : 'No active subscription')}</dd></div>
              </dl>
            )}
            {!memberDetail.loading && !memberDetail.error && memberDetail.member && (
              <TrainerMemberNotes memberId={memberDetail.member.id} />
            )}
            <button type="button" className="btn btn-outline" onClick={() => setMemberDetail(null)}>{ar ? 'إغلاق' : 'Close'}</button>
          </section>
        </div>
      )}
      {nutritionMemberId && (
        <TrainerNutritionProfileDialog
          memberId={nutritionMemberId}
          onClose={() => setNutritionMemberId(null)}
        />
      )}
    </main>
  );
}
