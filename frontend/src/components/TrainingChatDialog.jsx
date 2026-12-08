import { useEffect, useRef, useState } from 'react';
import LoadingState from './LoadingState';
import useSettings from '../hooks/useSettings';
import { getTrainingMessages, sendTrainingMessage } from '../services/gymApi';

const POLL_INTERVAL = 4000;

export default function TrainingChatDialog({ participantId, participantName, onClose, compact = false }) {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const lastMessageId = useRef(0);
  const messageList = useRef(null);

  useEffect(() => {
    let active = true;
    let timer;
    lastMessageId.current = 0;

    const poll = async (initial = false) => {
      try {
        const data = await getTrainingMessages(participantId, initial ? undefined : lastMessageId.current);
        if (!active) return;
        const received = data.messages || [];
        if (received.length > 0) {
          lastMessageId.current = Math.max(lastMessageId.current, ...received.map((message) => message.id));
          setMessages((current) => {
            const existing = new Set(current.map((message) => message.id));
            return initial ? received : [...current, ...received.filter((message) => !existing.has(message.id))];
          });
        }
        setError('');
      } catch (requestError) {
        if (active) setError(requestError.message || (ar ? 'تعذر تحميل الرسائل.' : 'Could not load messages.'));
      } finally {
        if (active) {
          setLoading(false);
          timer = window.setTimeout(() => poll(false), POLL_INTERVAL);
        }
      }
    };

    poll(true);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ar, participantId]);

  useEffect(() => {
    messageList.current?.scrollTo({ top: messageList.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !sending) onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose, sending]);

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;

    setSending(true);
    setError('');
    try {
      const data = await sendTrainingMessage(participantId, text);
      setMessages((current) => current.some((message) => message.id === data.message.id)
        ? current
        : [...current, data.message]);
      lastMessageId.current = Math.max(lastMessageId.current, data.message.id);
      setBody('');
    } catch (requestError) {
      setError(requestError.message || (ar ? 'تعذر إرسال الرسالة.' : 'Could not send your message.'));
    } finally {
      setSending(false);
    }
  };

  const formatTime = (value) => new Date(value).toLocaleString(ar ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const panel = (
      <section className={`confirm-dialog training-chat${compact ? ' compact' : ''}`} role="dialog" aria-modal="true" aria-labelledby="training-chat-title">
        <header className="training-chat-header">
          <div>
            <div className="section-kicker">{ar ? 'محادثة خاصة' : 'PRIVATE CHAT'}</div>
            <h2 id="training-chat-title">{participantName}</h2>
          </div>
          <button type="button" className="dialog-close" aria-label={ar ? 'إغلاق المحادثة' : 'Close chat'} onClick={onClose}>×</button>
        </header>
        <div className="training-chat-messages" ref={messageList} aria-live="polite" aria-label={ar ? 'الرسائل' : 'Messages'}>
          {loading && messages.length === 0 ? <LoadingState message={ar ? 'جاري تحميل المحادثة…' : 'Loading conversation…'} /> : messages.length === 0 ? (
            <p className="training-chat-empty">{ar ? 'ابدأ المحادثة برسالة ترحيب.' : 'Start the conversation with a message.'}</p>
          ) : messages.map((message) => (
            <article className={`training-chat-message ${message.is_mine ? 'mine' : 'theirs'}`} key={message.id}>
              <p>{message.body}</p>
              <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
            </article>
          ))}
        </div>
        {error && <p className="payment-error" role="alert">{error}</p>}
        <form className="training-chat-compose" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="training-chat-body">{ar ? 'اكتب رسالتك' : 'Write your message'}</label>
          <textarea
            id="training-chat-body"
            rows="2"
            maxLength="2000"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form.requestSubmit();
              }
            }}
            placeholder={ar ? 'اكتب رسالتك…' : 'Write a message…'}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !body.trim()}>
            {sending ? (ar ? 'جاري الإرسال…' : 'Sending…') : (ar ? 'إرسال' : 'Send')}
          </button>
        </form>
        <p className="training-chat-hint">{ar ? 'Enter للإرسال، وShift + Enter لسطر جديد.' : 'Enter to send, Shift + Enter for a new line.'}</p>
      </section>
  );

  if (compact) return <div className="training-chat-floating">{panel}</div>;

  return (
    <div className="confirm-backdrop training-chat-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !sending) onClose();
    }}>
      {panel}
    </div>
  );
}
