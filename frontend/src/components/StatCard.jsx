
import Icon from "./Icon.jsx";

export default function StatCard({
  icon,
  value,
  label,
  color = "#1a6fc9",
}) {
  return (
    <article className="card">
      <div
        className="badge"
        style={{ background: color }}
        aria-hidden="true"
      >
        <Icon name={icon} />
      </div>

      <div className="stat-card-content">
        <div className="num">{value}</div>
        <div className="lbl">{label}</div>
      </div>
    </article>
  );
}
