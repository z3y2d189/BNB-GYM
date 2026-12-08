import useSettings from '../hooks/useSettings';

export default function RefundNote() {
  const { t } = useSettings();
  return <p className="refund-note">{t.pages.refund}</p>;
}
