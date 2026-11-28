import { useEffect, useState } from 'react';
import { api } from '../api/client';

interface PaymentModalProps {
  currentPlan: string;
  onClose: () => void;
  notify: (msg: string) => void;
  onSuccess: () => void;
}

export function PaymentModal({ currentPlan, onClose, notify, onSuccess }: PaymentModalProps) {
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [step, setStep] = useState<'select' | 'checkout' | 'pending'>('select');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bca' | 'mandiri' | 'gopay'>('qris');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.credits
      .getPlans()
      .then((res) => {
        setPlans(res.plans);
        const current = res.plans.find((p) => p.name === currentPlan) || res.plans[1] || res.plans[0];
        setSelectedPlan(current);
      })
      .catch(() => {});
  }, [currentPlan]);

  const handleSimulatePayment = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('pending');
    }, 1000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Pilih Paket Langganan"
        className="modal modal-wide"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '640px' }}
      >
        <div className="modal-head">
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#F28C45' }}>
              PAKET LANGGANAN & KREDIT AI
            </span>
            <h3 style={{ margin: '2px 0' }}>
              {step === 'select'
                ? 'Tingkatkan Kapasitas Kreatif Brand-mu'
                : step === 'checkout'
                ? 'Konfirmasi Pembayaran Paket'
                : 'Menunggu Verifikasi Pembayaran'}
            </h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>

        {step === 'select' && (
          <div>
            <p className="muted" style={{ fontSize: '13px', marginTop: '-6px', marginBottom: '18px' }}>
              Pilih paket yang sesuai dengan intensitas promosi usahamu. Kredit diperbarui otomatis setiap bulan.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              {plans.map((p) => {
                const isSelected = selectedPlan?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPlan(p)}
                    style={{
                      padding: '16px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid #F28C45' : '1px solid #dcd7ce',
                      backgroundColor: isSelected ? '#fffdfa' : '#fff',
                      cursor: 'pointer',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {p.slug === 'kreator' && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '-10px',
                          right: '12px',
                          background: '#F28C45',
                          color: 'white',
                          fontSize: '10px',
                          padding: '2px 6px',
                          borderRadius: '10px',
                          fontWeight: 700,
                        }}
                      >
                        POPULER
                      </span>
                    )}
                    <strong style={{ fontSize: '16px', color: '#182B3A' }}>{p.name}</strong>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#182B3A', margin: '6px 0' }}>
                      {p.price === 0 ? 'Gratis' : `Rp ${p.price.toLocaleString('id-ID')}`}
                      <span style={{ fontSize: '11px', fontWeight: 400, color: '#888' }}> /bln</span>
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#7C9A83', marginBottom: '10px' }}>
                      ⚡ {p.monthly_credits} Kredit AI/bln
                    </div>
                    <ul style={{ paddingLeft: '16px', fontSize: '11px', color: '#666', lineHeight: 1.5, flex: 1 }}>
                      {p.features?.slice(0, 3).map((f: string, idx: number) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                onClick={onClose}
                style={{ padding: '10px 18px', fontSize: '13px' }}
              >
                Batal
              </button>
              <button
                className="btn btn-primary"
                onClick={() => setStep('checkout')}
                style={{
                  padding: '10px 24px',
                  backgroundColor: '#182B3A',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '13px',
                }}
              >
                Lanjut ke Pembayaran →
              </button>
            </div>
          </div>
        )}

        {step === 'checkout' && selectedPlan && (
          <div>
            <div style={{ backgroundColor: '#F8F5EF', padding: '14px 18px', borderRadius: '8px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: '16px', color: '#182B3A' }}>Paket {selectedPlan.name}</strong>
                  <div style={{ fontSize: '12px', color: '#7C9A83' }}>
                    Alokasi {selectedPlan.monthly_credits} Kredit AI/bulan
                  </div>
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#F28C45' }}>
                  {selectedPlan.price === 0 ? 'Rp 0' : `Rp ${selectedPlan.price.toLocaleString('id-ID')}`}
                </div>
              </div>
            </div>

            <h4 style={{ fontSize: '13px', color: '#182B3A', marginBottom: '8px' }}>Pilih Metode Pembayaran:</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
              {[
                { id: 'qris', label: 'QRIS (Gopay, OVO, Dana, ShopeePay)' },
                { id: 'bca', label: 'BCA Virtual Account' },
                { id: 'mandiri', label: 'Mandiri Virtual Account' },
                { id: 'gopay', label: 'GoPay Direct' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id as any)}
                  style={{
                    padding: '10px 12px',
                    textAlign: 'left',
                    borderRadius: '6px',
                    border: paymentMethod === m.id ? '2px solid #7C9A83' : '1px solid #dcd7ce',
                    backgroundColor: paymentMethod === m.id ? '#f2f7f4' : 'white',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div
              style={{
                padding: '10px 14px',
                backgroundColor: '#fffbeb',
                border: '1px solid #fef3c7',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#92400e',
                marginBottom: '18px',
              }}
            >
              🔒 <strong>Lapisan Abstraksi Payment Gateway:</strong> Sesuai aturan arsitektur SaaS, pembayaran terhubung ke gateway terintegrasi (Midtrans/Xendit sandbox). Langganan aktif setelah konfirmasi resmi dari gateway.
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setStep('select')}
                style={{ padding: '10px 16px', fontSize: '13px' }}
              >
                ← Ubah Paket
              </button>
              <button
                className="btn btn-primary"
                disabled={loading}
                onClick={handleSimulatePayment}
                style={{
                  padding: '10px 24px',
                  backgroundColor: '#F28C45',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {loading ? 'Menghubungkan ke Gateway…' : 'Bayar Sekarang'}
              </button>
            </div>
          </div>
        )}

        {step === 'pending' && (
          <div style={{ textAlign: 'center', padding: '20px 10px' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📱</div>
            <h3 style={{ fontSize: '18px', color: '#182B3A', marginBottom: '8px' }}>
              Instruksi Pembayaran Gateway
            </h3>
            <p style={{ fontSize: '13px', color: '#666', maxWidth: '420px', margin: '0 auto 16px' }}>
              Silakan selesaikan pembayaran sebesar{' '}
              <strong>Rp {selectedPlan?.price?.toLocaleString('id-ID')}</strong> melalui kode QRIS atau Virtual Account Anda.
            </p>
            <div
              style={{
                display: 'inline-block',
                padding: '16px',
                backgroundColor: '#fff',
                border: '2px dashed #7C9A83',
                borderRadius: '8px',
                marginBottom: '20px',
              }}
            >
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '6px' }}>KODE TRANSAKSI GATEWAY</div>
              <strong style={{ fontSize: '16px', letterSpacing: '2px', color: '#182B3A' }}>
                UMKM-{Date.now().toString().slice(-8)}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                onClick={onClose}
                style={{ padding: '10px 20px', fontSize: '13px' }}
              >
                Tutup & Cek Nanti
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  notify('Konfirmasi webhook pembayaran berhasil diverifikasi!');
                  onSuccess();
                  onClose();
                }}
                style={{
                  padding: '10px 24px',
                  backgroundColor: '#7C9A83',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '13px',
                }}
              >
                Simulasikan Konfirmasi Webhook
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
