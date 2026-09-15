export function PageHeader({ title, subtitle, right }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function UserBadge({ email }) {
  const initial = (email || "?").charAt(0).toUpperCase();
  return (
    <div className="header-user">
      <div className="avatar">{initial}</div>
      <span>{email}</span>
    </div>
  );
}
