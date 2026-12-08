import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import { apiFetch } from '../api/client';
import {
  getMemberTrainingRequests,
  getTrainerTrainingMembers,
  getAnnouncements,
  getTrainingMessages,
} from '../services/gymApi';
import TrainingChatDialog from './TrainingChatDialog';
import LoadingState from './LoadingState';

const POLL_INTERVAL = 8000;
const NOTIFICATION_POLL_INTERVAL = 30000;

function readNotificationState(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return {
      statuses: saved?.statuses && typeof saved.statuses === 'object' ? saved.statuses : null,
      notifiedKeys: Array.isArray(saved?.notifiedKeys) ? saved.notifiedKeys : [],
      notifications: Array.isArray(saved?.notifications) ? saved.notifications : [],
    };
  } catch {
    return { statuses: null, notifiedKeys: [], notifications: [] };
  }
}

function saveNotificationState(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // The notification center still works for the current page if storage is unavailable.
  }
}

export default function TrainingChatWidget() {
  const { user } = useAuth();
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [contacts, setContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [contactsError, setContactsError] = useState('');
  const [contactsReloadKey, setContactsReloadKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [activePanel, setActivePanel] = useState('chats');
  const [activeContact, setActiveContact] = useState(null);
  const [unread, setUnread] = useState({});
  const [announcements, setAnnouncements] = useState([]);
  const [announcementUnread, setAnnouncementUnread] = useState(0);
  const [activityNotificationState, setActivityNotificationState] = useState(() => ({
    userId: user?.id,
    notifications: user?.role === 'member'
      ? readNotificationState(`bnb-member-notifications-${user.id}`).notifications
      : [],
  }));
  const activityNotifications = activityNotificationState.userId === user?.id
    ? activityNotificationState.notifications
    : [];
  const [activityError, setActivityError] = useState('');
  const [permission, setPermission] = useState(() => (
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  ));
  const lastIds = useRef({});
  const lastAnnouncementId = useRef(0);
  const activeId = useRef(null);
  const notificationUnread = activityNotifications.filter((item) => !item.read).length;
  const unreadTotal = announcementUnread + notificationUnread + Object.values(unread).reduce((total, count) => total + count, 0);

  useEffect(() => {
    if (!user || user.role !== 'member') return undefined;
    let active = true;
    let timer;
    const storageKey = `bnb-member-notifications-${user.id}`;
    const savedState = readNotificationState(storageKey);
    let knownStatuses = savedState.statuses;
    let notifiedKeys = new Set(savedState.notifiedKeys);
    let notifications = savedState.notifications.slice(-50);

    const persist = () => {
      saveNotificationState(storageKey, {
        statuses: knownStatuses,
        notifiedKeys: [...notifiedKeys],
        notifications: notifications.slice(-50),
      });
    };

    const poll = async () => {
      try {
        const [requestResult, subscriptionResult] = await Promise.allSettled([
          getMemberTrainingRequests(),
          apiFetch('/subscriptions/current'),
        ]);
        if (!active) return;

        const newNotifications = [];
        const pollingFailed = requestResult.status === 'rejected' || subscriptionResult.status === 'rejected';

        if (requestResult.status === 'fulfilled') {
          const currentStatuses = Object.fromEntries((requestResult.value.requests || []).map((request) => [
            String(request.id),
            {
              status: request.status,
              trainerName: request.trainer?.name || (ar ? 'مدربك' : 'Your trainer'),
            },
          ]));
          if (knownStatuses) {
            for (const [requestId, current] of Object.entries(currentStatuses)) {
              const previous = knownStatuses[requestId];
              if (previous?.status === 'pending' && ['accepted', 'rejected'].includes(current.status)) {
                newNotifications.push({
                  id: `request-${requestId}-${current.status}`,
                  title: current.status === 'accepted'
                    ? (ar ? 'تم قبول طلب التدريب' : 'Training request accepted')
                    : (ar ? 'تم رفض طلب التدريب' : 'Training request declined'),
                  body: ar
                    ? `${current.trainerName} ${current.status === 'accepted' ? 'قبل' : 'رفض'} طلب تدريبك.`
                    : `${current.trainerName} ${current.status === 'accepted' ? 'accepted' : 'declined'} your request.`,
                });
              }
            }
          }
          knownStatuses = currentStatuses;
        }

        if (subscriptionResult.status === 'fulfilled') {
          const subscriptionData = subscriptionResult.value;
          const subscription = subscriptionData.subscription;
          if (subscription) {
            const expiryKey = `subscription-${subscription.id}-expiry`;
            if (subscriptionData.days_remaining > 0 && subscriptionData.days_remaining <= 3 && !notifiedKeys.has(expiryKey)) {
              notifiedKeys.add(expiryKey);
              newNotifications.push({
                id: expiryKey,
                title: ar ? 'اشتراكك قرب يخلص' : 'Membership ending soon',
                body: ar
                  ? `متبقي ${subscriptionData.days_remaining} أيام على انتهاء اشتراكك.`
                  : `${subscriptionData.days_remaining} days remain on your membership.`,
              });
            }

            const sessionsKey = `subscription-${subscription.id}-low-sessions`;
            if (subscriptionData.sessions_remaining !== null
              && subscriptionData.sessions_remaining > 0
              && subscriptionData.sessions_remaining <= 3
              && !notifiedKeys.has(sessionsKey)) {
              notifiedKeys.add(sessionsKey);
              newNotifications.push({
                id: sessionsKey,
                title: ar ? 'حصصك قربت تخلص' : 'Sessions running low',
                body: ar
                  ? `متبقي ${subscriptionData.sessions_remaining} حصص في اشتراكك.`
                  : `${subscriptionData.sessions_remaining} sessions remain in your membership.`,
              });
            }
          }
        }

        if (newNotifications.length > 0) {
          const isViewing = activePanel === 'notifications';
          const timestamp = new Date().toISOString();
          notifications = [
            ...newNotifications.map((item) => ({ ...item, created_at: timestamp, read: isViewing })),
            ...notifications,
          ].slice(0, 50);

          if (!isViewing && permission === 'granted' && document.visibilityState === 'hidden') {
            for (const item of newNotifications) {
              try {
                new Notification(item.title, { body: item.body, tag: item.id, icon: '/favicon.ico' });
              } catch {
                setPermission('denied');
                break;
              }
            }
          }
        }

        setActivityNotificationState((current) => (
          current.userId === user.id && newNotifications.length === 0
            ? current
            : { userId: user.id, notifications }
        ));
        setActivityError(pollingFailed
          ? (ar ? 'تعذر تحديث بعض التنبيهات. سنحاول مجددًا تلقائيًا.' : 'Some alerts could not be refreshed. Retrying automatically.')
          : '');
        persist();
      } catch {
        setActivityError(ar ? 'تعذر تحديث التنبيهات. سنحاول مجددًا تلقائيًا.' : 'Alerts could not be refreshed. Retrying automatically.');
      }

      if (active) timer = window.setTimeout(poll, NOTIFICATION_POLL_INTERVAL);
    };

    poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activePanel, ar, permission, user]);

  useEffect(() => {
    if (!user || !['member', 'trainer'].includes(user.role)) return undefined;
    let active = true;
    let timer;
    let initialized = false;
    const storageKey = `bnb-announcements-last-seen-${user.id}`;

    const getLastSeen = () => {
      try {
        const stored = localStorage.getItem(storageKey);
        return stored === null ? null : Number(stored);
      } catch {
        return null;
      }
    };

    const saveLastSeen = (id) => {
      try {
        localStorage.setItem(storageKey, String(id));
      } catch {
        // Keep the announcement feed usable when browser storage is unavailable.
      }
    };

    const poll = async () => {
      try {
        const previousLastSeen = getLastSeen();
        const data = await getAnnouncements(initialized ? lastAnnouncementId.current : undefined);
        if (!active) return;
        const received = data.announcements || [];
        if (!initialized) {
          setAnnouncements(received);
          const newestId = received.reduce((max, item) => Math.max(max, item.id), 0);
          lastAnnouncementId.current = newestId;
          if (previousLastSeen === null) {
            saveLastSeen(newestId);
            setAnnouncementUnread(0);
          } else {
            setAnnouncementUnread(received.filter((item) => item.id > previousLastSeen).length);
          }
          initialized = true;
        } else if (received.length > 0) {
          const newestId = Math.max(lastAnnouncementId.current, ...received.map((item) => item.id));
          lastAnnouncementId.current = newestId;
          setAnnouncements((current) => [...current, ...received].slice(-50));
          if (activePanel === 'announcements') {
            saveLastSeen(newestId);
            setAnnouncementUnread(0);
          } else {
            const lastSeen = getLastSeen() ?? 0;
            const unreadItems = received.filter((item) => item.id > lastSeen);
            if (unreadItems.length > 0) {
              setAnnouncementUnread((count) => count + unreadItems.length);
              if (permission === 'granted' && document.visibilityState === 'hidden') {
                const latest = unreadItems[unreadItems.length - 1];
                try {
                  new Notification(latest.title, {
                    body: latest.body,
                    tag: `bnb-announcement-${latest.id}`,
                    icon: '/favicon.ico',
                  });
                } catch {
                  setPermission('denied');
                }
              }
            }
          }
        }
      } catch {
        // A temporary announcement polling failure should not interrupt private chats.
      }

      if (active) timer = window.setTimeout(poll, POLL_INTERVAL);
    };

    poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activePanel, permission, user]);

  useEffect(() => {
    if (!user || !['member', 'trainer'].includes(user.role)) return undefined;
    let active = true;
    const loadContacts = async () => {
      try {
        const data = user.role === 'trainer'
          ? await getTrainerTrainingMembers()
          : await getMemberTrainingRequests();
        if (!active) return;
        const available = user.role === 'trainer'
          ? (data.members || [])
          : (data.requests || [])
            .filter((request) => request.status === 'accepted' && request.trainer)
            .map((request) => request.trainer);
        const uniqueContacts = [...new Map(available.map((contact) => [contact.id, contact])).values()];
        setContacts(uniqueContacts);
        setContactsError('');
      } catch (requestError) {
        if (active) setContactsError(requestError.message || (ar ? 'تعذر تحميل جهات اتصال الشات.' : 'Could not load chat contacts.'));
      } finally {
        if (active) setContactsLoading(false);
      }
    };

    loadContacts();
    return () => {
      active = false;
    };
  }, [ar, contactsReloadKey, user]);

  const openConversation = useCallback((contact) => {
    activeId.current = contact.id;
    setUnread((current) => ({ ...current, [contact.id]: 0 }));
    setActiveContact(contact);
  }, []);

  const closeConversation = () => {
    activeId.current = null;
    setActiveContact(null);
  };

  const toggleChatList = () => {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen) {
      setContactsLoading(true);
      setContactsReloadKey((key) => key + 1);
    }
  };

  const openAnnouncements = () => {
    setActivePanel('announcements');
    const newestId = announcements.reduce((max, item) => Math.max(max, item.id), lastAnnouncementId.current);
    setAnnouncementUnread(0);
    try {
      localStorage.setItem(`bnb-announcements-last-seen-${user.id}`, String(newestId));
    } catch {
      // Reading announcements does not depend on browser storage.
    }
  };

  const openNotifications = () => {
    setActivePanel('notifications');
    const key = `bnb-member-notifications-${user.id}`;
    const savedState = readNotificationState(key);
    const updatedNotifications = savedState.notifications.map((item) => ({ ...item, read: true }));
    setActivityNotificationState({ userId: user.id, notifications: updatedNotifications });
    saveNotificationState(key, { ...savedState, notifications: updatedNotifications });
  };

  const formatAnnouncementTime = (value) => new Date(value).toLocaleString(ar ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  useEffect(() => {
    if (!user || !['member', 'trainer'].includes(user.role) || contacts.length === 0) return undefined;
    let active = true;
    let timer;
    let initialized = false;

    const seedLastIds = async () => {
      const snapshots = await Promise.all(contacts.map(async (contact) => {
        try {
          const data = await getTrainingMessages(contact.id);
          const newestId = data.messages?.reduce((max, message) => Math.max(max, message.id), 0) || 0;
          return [contact.id, newestId];
        } catch {
          return [contact.id, 0];
        }
      }));
      if (!active) return;
      lastIds.current = Object.fromEntries(snapshots);
      initialized = true;
    };

    const poll = async () => {
      if (!initialized) {
        await seedLastIds();
      } else {
        const responses = await Promise.all(contacts.map(async (contact) => {
          try {
            const data = await getTrainingMessages(contact.id, lastIds.current[contact.id] || 0);
            return { contact, messages: data.messages || [] };
          } catch {
            return { contact, messages: [] };
          }
        }));

        if (!active) return;
        for (const { contact, messages } of responses) {
          if (messages.length === 0) continue;
          lastIds.current[contact.id] = Math.max(lastIds.current[contact.id] || 0, ...messages.map((message) => message.id));
          const incoming = messages.filter((message) => !message.is_mine);
          if (incoming.length === 0) continue;

          if (activeId.current !== contact.id) {
            setUnread((current) => ({ ...current, [contact.id]: (current[contact.id] || 0) + incoming.length }));
          }
          if (
            permission === 'granted'
            && document.visibilityState === 'hidden'
            && activeId.current !== contact.id
          ) {
            const latest = incoming[incoming.length - 1];
            try {
              const notification = new Notification(
                ar ? `رسالة جديدة من ${contact.name}` : `New message from ${contact.name}`,
                {
                  body: latest.body,
                  tag: `bnb-chat-${contact.id}`,
                  icon: '/favicon.ico',
                },
              );
              notification.onclick = () => {
                window.focus();
                openConversation(contact);
                setOpen(false);
                notification.close();
              };
            } catch {
              setPermission('denied');
            }
          }
        }
      }

      if (active) timer = window.setTimeout(poll, POLL_INTERVAL);
    };

    poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ar, contacts, openConversation, permission, user]);

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission('denied');
    }
  };

  if (!user || !['member', 'trainer'].includes(user.role)) return null;

  const permissionLabel = permission === 'granted'
    ? (ar ? 'إشعارات الجهاز مفعلة' : 'Device notifications enabled')
    : permission === 'denied'
      ? (ar ? 'الإشعارات محظورة من إعدادات المتصفح' : 'Notifications are blocked in browser settings')
      : permission === 'unsupported'
        ? (ar ? 'هذا المتصفح لا يدعم إشعارات الجهاز' : 'This browser does not support notifications')
        : (ar ? 'تفعيل إشعارات الجهاز' : 'Enable device notifications');

  return (
    <>
      <div className="training-chat-nav">
        <button
          type="button"
          className="icon-btn training-chat-nav-button"
          onClick={toggleChatList}
          aria-label={ar ? `الرسائل${unreadTotal ? `، ${unreadTotal} رسائل غير مقروءة` : ''}` : `Messages${unreadTotal ? `, ${unreadTotal} unread` : ''}`}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-6a7.5 7.5 0 1 1 17-3.5Z" /><path d="M8 11h8M8 14h5" /></svg>
          <span className="training-chat-nav-label">{ar ? 'الرسائل' : 'Messages'}</span>
          {unreadTotal > 0 && <span className="training-chat-badge">{unreadTotal > 9 ? '9+' : unreadTotal}</span>}
        </button>
        {open && (
          <section className="training-chat-popover" role="dialog" aria-label={ar ? 'المحادثات' : 'Conversations'}>
            <header>
              <div><span className="section-kicker">{ar ? 'تواصل النادي' : 'GYM MESSAGES'}</span><h2>{ar ? 'الرسائل والتنبيهات' : 'Messages and alerts'}</h2></div>
              <button type="button" className="dialog-close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setOpen(false)}>×</button>
            </header>
            <div className="training-chat-tabs" role="group" aria-label={ar ? 'أنواع الرسائل' : 'Message types'}>
              <button type="button" aria-pressed={activePanel === 'announcements'} className={activePanel === 'announcements' ? 'active' : ''} onClick={openAnnouncements}>
                {ar ? 'إعلانات النادي' : 'Gym news'}
                {announcementUnread > 0 && <span className="training-chat-tab-badge">{announcementUnread > 9 ? '9+' : announcementUnread}</span>}
              </button>
              <button type="button" aria-pressed={activePanel === 'chats'} className={activePanel === 'chats' ? 'active' : ''} onClick={() => setActivePanel('chats')}>
                {ar ? 'محادثات المدرب' : 'Trainer chats'}
                {Object.values(unread).some((count) => count > 0) && <span className="training-chat-tab-badge">{Object.values(unread).reduce((sum, count) => sum + count, 0)}</span>}
              </button>
              {user.role === 'member' && (
                <button type="button" aria-pressed={activePanel === 'notifications'} className={activePanel === 'notifications' ? 'active' : ''} onClick={openNotifications}>
                  {ar ? 'تنبيهات' : 'Alerts'}
                  {notificationUnread > 0 && <span className="training-chat-tab-badge">{notificationUnread > 9 ? '9+' : notificationUnread}</span>}
                </button>
              )}
            </div>
            <button
              type="button"
              className="training-notification-toggle"
              onClick={enableNotifications}
              disabled={permission !== 'default'}
            >
              <span aria-hidden="true">{permission === 'granted' ? '✓' : '♧'}</span>
              {permissionLabel}
            </button>
            <p className="training-notification-note">{ar ? 'إشعارات الجهاز اختيارية وتعمل عندما يكون الموقع مفتوحًا في المتصفح.' : 'Device notifications are optional and work while the site is open in your browser.'}</p>
            {activityError && user.role === 'member' && <p className="payment-error" role="status">{activityError}</p>}
            {activePanel === 'notifications' ? (
              activityNotifications.length === 0 ? (
                <p className="training-chat-empty">{ar ? 'لا توجد تنبيهات جديدة.' : 'No alerts yet.'}</p>
              ) : (
                <div className="training-announcement-list" aria-label={ar ? 'التنبيهات' : 'Notifications'}>
                  {activityNotifications.map((item) => (
                    <article className={`training-announcement${item.read ? '' : ' unread'}`} key={item.id}>
                      <div><strong>{item.title}</strong><time dateTime={item.created_at}>{formatAnnouncementTime(item.created_at)}</time></div>
                      <p>{item.body}</p>
                    </article>
                  ))}
                </div>
              )
            ) : activePanel === 'announcements' ? (
              announcements.length === 0 ? (
                <p className="training-chat-empty">{ar ? 'لا توجد إعلانات من النادي حتى الآن.' : 'There are no gym announcements yet.'}</p>
              ) : (
                <div className="training-announcement-list" aria-label={ar ? 'إعلانات النادي' : 'Gym announcements'}>
                  {[...announcements].reverse().map((announcement) => (
                    <article className="training-announcement" key={announcement.id}>
                      <div><strong>{announcement.title}</strong><time dateTime={announcement.created_at}>{formatAnnouncementTime(announcement.created_at)}</time></div>
                      <p>{announcement.body}</p>
                      <small>{ar ? `من إدارة النادي${announcement.admin?.name ? ` · ${announcement.admin.name}` : ''}` : `From gym management${announcement.admin?.name ? ` · ${announcement.admin.name}` : ''}`}</small>
                    </article>
                  ))}
                </div>
              )
            ) : contactsLoading ? <LoadingState message={ar ? 'جاري تحميل المحادثات…' : 'Loading chats…'} /> : contactsError ? (
              <div className="training-chat-error" role="alert">
                <p>{contactsError}</p>
                <button type="button" className="btn btn-outline btn-small" onClick={() => {
                  setContactsLoading(true);
                  setContactsError('');
                  setContactsReloadKey((key) => key + 1);
                }}>{ar ? 'إعادة المحاولة' : 'Try again'}</button>
              </div>
            ) : contacts.length === 0 ? (
              <p className="training-chat-empty">{user.role === 'member'
                ? (ar ? 'تظهر محادثة المدرب بعد قبوله طلب التدريب.' : 'Your trainer chat appears after they accept your request.')
                : (ar ? 'لا يوجد متدربون مقبولون للمراسلة حاليًا.' : 'You have no accepted members to message yet.')}</p>
            ) : (
              <div className="training-chat-contact-list">
                {contacts.map((contact) => (
                  <button
                    type="button"
                    className="training-chat-contact"
                    key={contact.id}
                    onClick={() => {
                      openConversation(contact);
                      setOpen(false);
                    }}
                  >
                    <span className="training-chat-avatar" aria-hidden="true">{contact.name?.trim().charAt(0).toUpperCase()}</span>
                    <span className="training-chat-contact-info"><strong>{contact.name}</strong><small>{user.role === 'member' ? (ar ? 'مدربك' : 'Your trainer') : (ar ? 'متدرب مقبول' : 'Accepted member')}</small></span>
                    {(unread[contact.id] || 0) > 0 && <span className="training-chat-unread">{unread[contact.id]}</span>}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      {activeContact && (
        createPortal(
          <TrainingChatDialog
            key={activeContact.id}
            participantId={activeContact.id}
            participantName={activeContact.name}
            compact
            onClose={closeConversation}
          />,
          document.querySelector('.site') || document.body,
        )
      )}
    </>
  );
}
