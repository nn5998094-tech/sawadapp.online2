import Sidebar from '../components/Sidebar';

export default function Admin() {
  const sections = [
    { id: 'orders', label: 'الطلبات' },
    { id: 'products', label: 'المنتجات' },
    { id: 'users', label: 'المستخدمون' },
    { id: 'settings', label: 'الإعدادات' }
  ];
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar items={sections} />
      <main style={{ flex: 1, padding: 20 }}>
        <h2>لوحة تحكم الإدارة</h2>
      </main>
    </div>
  );
}
