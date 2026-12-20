export default function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(10, value)) * 10;
  return (
    <div className="score-row">
      <span className="slabel">{label}</span>
      <div className="score-track">
        <div className="score-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="sval">{value > 10 ? value.toFixed(1) : value.toFixed(value % 1 === 0 ? 0 : 1)}</span>
    </div>
  );
}
