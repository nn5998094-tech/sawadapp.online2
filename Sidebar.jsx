export default function Sidebar({ items = [], onSelect }) {
  return (
    <aside style={{ width: 240, background: 'var(--card)', borderLeft: '1px solid var(--border)', padding: 16 }}>
      {items.map(item => (
        <button key={item.id} onClick={() => onSelect?.(item.id)} style={{ display: 'block', width: '100%', textAlign: 'right', padding: '10px 12px', marginBottom: 6 }}>
          {item.label}
        </button>
      ))}
    </aside>
  );
}
