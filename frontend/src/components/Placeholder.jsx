
export default function Placeholder({ title = "This section" }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
      </div>

      <p className="empty">
        The {title.toLowerCase()} section is not available yet.
        It will be implemented in a future update.
      </p>
    </section>
  );
}
