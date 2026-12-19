function SummaryCard({ label, value, detail, icon, tone = 'violet' }) {
  return (
    <article className={`summary-card tone-${tone}`}>
      <div className="summary-card-top">
        <span className="summary-label">{label}</span>
        <span className="summary-icon" aria-hidden="true">{icon}</span>
      </div>
      <strong className="summary-value">{value}</strong>
      {detail && <span className="summary-detail">{detail}</span>}
    </article>
  );
}

export default SummaryCard;
