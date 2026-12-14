import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { user, theme, toggleTheme, currency } = useApp();
  return (
    <header style={{ background: 'var(--header-bg)', color: '#fff', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <strong>SAWAD ONLINE</strong>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span>{user ? `${user.balance} ${currency}` : 'زائر'}</span>
        <button onClick={toggleTheme}>{theme === 'dark' ? '☀️' : '🌙'}</button>
      </div>
    </header>
  );
}
