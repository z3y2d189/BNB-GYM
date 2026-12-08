export default function LoadingState({ message, variant = 'card' }) {
  const className = variant === 'screen' ? 'loading-screen' : 'loading-card';

  return (
    <div className={className} role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
