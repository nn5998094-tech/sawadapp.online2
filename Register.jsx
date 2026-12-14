import { useState } from 'react';
import Input from '../components/Input';
import Button from '../components/Button';
import { authAPI } from '../services/api';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = async e => {
    e.preventDefault();
    await authAPI.register({ name, email, password });
  };
  return (
    <form onSubmit={submit} style={{ maxWidth: 380, margin: '40px auto', padding: 20 }}>
      <h2>إنشاء حساب جديد</h2>
      <Input label="الاسم" value={name} onChange={e => setName(e.target.value)} required />
      <Input label="البريد الإلكتروني" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <Input label="كلمة المرور" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
      <Button type="submit" style={{ width: '100%' }}>تسجيل</Button>
    </form>
  );
}
