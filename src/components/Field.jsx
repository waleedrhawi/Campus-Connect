export default function Field({
  label,
  error,
  hint,
  as: Tag = "input",
  children,
  ...props
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <Tag aria-invalid={!!error} {...props}>
        {children}
      </Tag>
      {hint && !error && <small className="muted">{hint}</small>}
      {error && <small className="error">{error}</small>}
    </label>
  );
}
