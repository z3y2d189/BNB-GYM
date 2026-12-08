import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { getAdminAnnouncements, publishAnnouncement } from '../../services/gymApi';

export default function AdminAnnouncements() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getAdminAnnouncements()
      .then((data) => {
        if (active) setAnnouncements(data.announcements || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || (ar ? 'تعذر تحميل الإعلانات.' : 'Could not load announcements.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ar]);

  const submit = async (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody || sending) return;

    setSending(true);
    setError('');
    setNotice('');
    try {
      const data = await publishAnnouncement(cleanTitle, cleanBody);
      setAnnouncements((current) => [data.announcement, ...current].slice(0, 50));
      setTitle('');
      setBody('');
      setNotice(ar ? 'تم نشر الإعلان لكل الأعضاء والمدربين.' : 'The announcement was sent to all members and trainers.');
    } catch (requestError) {
      const firstValidationError = requestError.errors && Object.values(requestError.errors).flat()[0];
      setError(firstValidationError || requestError.message || (ar ? 'تعذر نشر الإعلان.' : 'Could not publish the announcement.'));
    } finally {
      setSending(false);
    }
  };

  const formatDate = (value) => new Date(value).toLocaleString(ar ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <section className="dashboard-card admin-announcements">
      <div className="section-kicker">{ar ? 'تواصل النادي' : 'GYM COMMUNICATION'}</div>
      <h2>{ar ? 'إعلانات الأعضاء والمدربين' : 'Member and trainer announcements'}</h2>
      <p>{ar ? 'انشر أخبار المسابقات والعروض والتنبيهات. الإعلان سيظهر لكل الأعضاء والمدربين، بدون إمكانية الرد.' : 'Share contest news, offers, and updates with every member and trainer. Announcements are read-only.'}</p>
      <form className="admin-announcement-form" onSubmit={submit}>
        <label>
          {ar ? 'عنوان الإعلان' : 'Announcement title'}
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength="120" required disabled={sending} />
        </label>
        <label>
          {ar ? 'نص الإعلان' : 'Announcement message'}
          <textarea value={body} onChange={(event) => setBody(event.target.value)} rows="4" maxLength="2000" required disabled={sending} />
        </label>
        {error && <p className="payment-error" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        <button className="btn btn-primary" type="submit" disabled={sending || !title.trim() || !body.trim()}>
          {sending ? (ar ? 'جاري النشر…' : 'Publishing…') : (ar ? 'نشر للجميع' : 'Publish to everyone')}
        </button>
      </form>

      <h3 className="admin-announcement-history-title">{ar ? 'الإعلانات المنشورة' : 'Published announcements'}</h3>
      {loading ? (
        <p>{ar ? 'جاري تحميل الإعلانات…' : 'Loading announcements…'}</p>
      ) : announcements.length === 0 ? (
        <p>{ar ? 'لم يتم نشر إعلانات بعد.' : 'No announcements have been published yet.'}</p>
      ) : (
        <div className="admin-announcement-history">
          {announcements.map((announcement) => (
            <article key={announcement.id}>
              <div><h4>{announcement.title}</h4><time dateTime={announcement.created_at}>{formatDate(announcement.created_at)}</time></div>
              <p>{announcement.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
