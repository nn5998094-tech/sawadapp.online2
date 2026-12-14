import { useApp } from '../context/AppContext';

export default function Dashboard() {
  const { user } = useApp();
  return (
    <div style={{ padding: 20 }}>
      <h2>لوحة تحكم العميل</h2>
      <p>مرحباً {user?.name || 'بك'} — رصيدك الحالي: ${user?.balance ?? 0}</p>
    </div>
  );
}
