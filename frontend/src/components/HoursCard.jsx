import useSettings from '../hooks/useSettings';

export default function HoursCard() {
  const { t } = useSettings();
  const p = t.pages;
  return (
    <div className="hours-card">
      <h3>{p.hoursTitle}</h3>
      <div className="hours-row"><span>{p.winter}</span><strong>{p.winterTime}</strong></div>
      <div className="hours-row"><span>{p.summer}</span><strong>{p.summerTime}</strong></div>
    </div>
  );
}
