import Button from '../components/Button';

export default function PricingCheckout() {
  return (
    <div style={{ padding: 20, maxWidth: 480, margin: '0 auto' }}>
      <h2>الدفع وشحن الرصيد</h2>
      <p>اختر وسيلة الدفع (فودافون كاش / إنستاباي) وأكمل الطلب.</p>
      <Button>تأكيد الدفع</Button>
    </div>
  );
}
