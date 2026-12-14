import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Home() {
  return (
    <>
      <Navbar />
      <main style={{ padding: 20 }}>
        <h1>Sawad Online — شحن الألعاب والتطبيقات</h1>
        <p>بوابتك الأولى للشحن الفوري بأسعار مميزة وطرق دفع محلية.</p>
      </main>
      <Footer />
    </>
  );
}
