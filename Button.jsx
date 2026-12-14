export default function Button({ children, variant = 'primary', ...props }) {
  const bg = variant === 'primary' ? 'var(--primary)' : 'var(--card)';
  const color = variant === 'primary' ? '#fff' : 'var(--text)';
  return (
    <button {...props} style={{ background: bg, color, border: '1px solid var(--border)', borderRadius: 10, padding: '10px 16px', fontWeight: 800, cursor: 'pointer', ...props.style }}>
      {children}
    </button>
  );
}
