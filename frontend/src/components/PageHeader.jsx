// Title block used at the top of the public pages.
export default function PageHeader({ kicker, title, intro }) {
  return (
    <header className="page-header">
      <div className="section-kicker">{kicker}</div>
      <h1 className="page-title">{title}</h1>
      {intro && <p className="page-intro">{intro}</p>}
    </header>
  );
}
