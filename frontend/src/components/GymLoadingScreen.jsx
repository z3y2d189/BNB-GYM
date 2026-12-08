import logo from '../assets/bnb-gym-logo.png';

export default function GymLoadingScreen({ title, message, tagline }) {
  return (
    <main className="gym-loading-screen" aria-busy="true">
      <section className="gym-loading-panel" role="status" aria-live="polite">
        <div className="gym-loading-brand">
          <img src={logo} alt="" />
          <span>BNB <b>GYM</b></span>
        </div>
        <span className="gym-loading-spinner" aria-hidden="true" />
        <p className="gym-loading-label">{tagline}</p>
        <h1>{title}</h1>
        <p className="gym-loading-message">{message}</p>
        <span className="gym-loading-track" aria-hidden="true"><span /></span>
      </section>
    </main>
  );
}
