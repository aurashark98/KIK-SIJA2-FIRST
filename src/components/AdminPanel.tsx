import { useEffect, useState } from 'react';
import { api } from '../api/client';

interface AdminPanelProps {
  onBack: () => void;
  notify: (msg: string) => void;
}

export function AdminPanel({ onBack, notify }: AdminPanelProps) {
  const [tab, setTab] = useState<'analytics' | 'users' | 'ai' | 'plans'>('analytics');
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [aiUsage, setAiUsage] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Credit Adjust Modal
  const [adjustTarget, setAdjustTarget] = useState<any | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('50');
  const [adjustReason, setAdjustReason] = useState('Bonus loyalitas UMKM');

  const loadData = async () => {
    setLoading(true);
    try {
      const [anaRes, usersRes, aiRes, plansRes] = await Promise.all([
        api.admin.getAnalytics(),
        api.admin.getUsers(),
        api.admin.getAiUsage(),
        api.admin.getPlans(),
      ]);
      setAnalytics(anaRes.analytics);
      setUsers(usersRes.users);
      setAiUsage(aiRes);
      setPlans(plansRes.plans);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat data administrasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustCredits = async () => {
    if (!adjustTarget) return;
    try {
      const res = await api.admin.adjustCredits(
        adjustTarget.id,
        Number(adjustAmount) || 0,
        adjustReason
      );
      notify(res.message);
      setAdjustTarget(null);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyesuaikan kredit.');
    }
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#F28C45', letterSpacing: '0.08em' }}>
            PORTAL MANAJEMEN SAAS
          </span>
          <h1 style={{ fontSize: '28px', color: '#182B3A', margin: '4px 0' }}>
            Panel Pengelola (Admin Dashboard)
          </h1>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Pantau pertumbuhan UMKM, konsumsi kredit AI, dan kelola akun pengguna platform.
          </p>
        </div>
        <button
          onClick={onBack}
          style={{
            padding: '10px 16px',
            backgroundColor: '#182B3A',
            color: 'white',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ← Kembali ke Studio
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #dcd7ce', marginBottom: '24px' }}>
        {[
          { id: 'analytics', label: 'Ringkasan & Metrik' },
          { id: 'users', label: 'Kelola Pengguna UMKM' },
          { id: 'ai', label: 'Penggunaan & Log AI' },
          { id: 'plans', label: 'Paket Langganan' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            style={{
              padding: '10px 18px',
              border: 'none',
              borderBottom: tab === t.id ? '2px solid #F28C45' : '2px solid transparent',
              background: 'none',
              fontWeight: tab === t.id ? 700 : 500,
              color: tab === t.id ? '#182B3A' : '#666',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: '#666' }}>
          Memuat data platform…
        </div>
      ) : (
        <>
          {/* TAB 1: Analytics */}
          {tab === 'analytics' && analytics && (
            <div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '16px',
                  marginBottom: '28px',
                }}
              >
                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>TOTAL PENGGUNA TERDAFTAR</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#182B3A', marginTop: '6px' }}>
                    {analytics.totalUsers}
                  </div>
                  <span style={{ fontSize: '11px', color: '#7C9A83' }}>Terverifikasi di database</span>
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>TOTAL PRODUK KATALOG</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#182B3A', marginTop: '6px' }}>
                    {analytics.totalProducts}
                  </div>
                  <span style={{ fontSize: '11px', color: '#7C9A83' }}>Aktif di katalog digital</span>
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>TOTAL KARYA KREATIF</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#182B3A', marginTop: '6px' }}>
                    {analytics.totalProjects}
                  </div>
                  <span style={{ fontSize: '11px', color: '#F28C45' }}>Foto, Copy, & Desain</span>
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>EKSEKUSI PROSES AI</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#182B3A', marginTop: '6px' }}>
                    {analytics.totalAiGenerations}
                  </div>
                  <span style={{ fontSize: '11px', color: '#7C9A83' }}>Generasi sukses</span>
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>PENGUNJUNG KATALOG PUBLIK</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#182B3A', marginTop: '6px' }}>
                    {analytics.totalCatalogViews}
                  </div>
                  <span style={{ fontSize: '11px', color: '#7C9A83' }}>Total tayangan toko</span>
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>TOTAL KREDIT DIGUNAKAN</span>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#F28C45', marginTop: '6px' }}>
                    {analytics.totalCreditsConsumed}
                  </div>
                  <span style={{ fontSize: '11px', color: '#888' }}>Dari kuota bulanan</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Users */}
          {tab === 'users' && (
            <div style={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid #dedfda', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead style={{ backgroundColor: '#F8F5EF', borderBottom: '1px solid #dedfda' }}>
                  <tr>
                    <th style={{ padding: '12px 16px' }}>Nama & Email</th>
                    <th style={{ padding: '12px 16px' }}>Bisnis / Brand</th>
                    <th style={{ padding: '12px 16px' }}>Kategori</th>
                    <th style={{ padding: '12px 16px' }}>Role</th>
                    <th style={{ padding: '12px 16px' }}>Sisa Kredit</th>
                    <th style={{ padding: '12px 16px' }}>Produk</th>
                    <th style={{ padding: '12px 16px' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #f0f0ee' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <strong>{u.full_name}</strong>
                        <div style={{ fontSize: '11px', color: '#888' }}>{u.email}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>{u.business_name || '—'}</td>
                      <td style={{ padding: '12px 16px' }}>{u.business_category || '—'}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: u.role === 'ADMIN' ? '#F28C4522' : '#7C9A8322',
                            color: u.role === 'ADMIN' ? '#bf6c35' : '#7C9A83',
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <strong>{u.credit_balance}</strong>
                        <span style={{ color: '#888' }}> / {u.monthly_quota}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>{u.product_count} produk</td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={() => setAdjustTarget(u)}
                          style={{
                            padding: '5px 10px',
                            fontSize: '12px',
                            backgroundColor: '#182B3A',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                          }}
                        >
                          Atur Kredit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: AI Usage & Logs */}
          {tab === 'ai' && aiUsage && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', marginBottom: '24px' }}>
                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <h3 style={{ fontSize: '16px', marginBottom: '14px', color: '#182B3A' }}>
                    Distribusi Layanan AI
                  </h3>
                  {aiUsage.usage?.map((item: any) => (
                    <div
                      key={item.service_type}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '10px 0',
                        borderBottom: '1px solid #f0f0ee',
                        fontSize: '13px',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{item.service_type}</span>
                      <div>
                        <strong>{item.total_calls} panggilan</strong> ({item.total_credits} kredit)
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ backgroundColor: 'white', padding: '18px', borderRadius: '8px', border: '1px solid #dedfda' }}>
                  <h3 style={{ fontSize: '16px', marginBottom: '14px', color: '#182B3A' }}>
                    Log Generasi AI Terakhir
                  </h3>
                  <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
                    {aiUsage.recentGenerations?.map((g: any) => (
                      <div
                        key={g.id}
                        style={{
                          padding: '10px 12px',
                          borderBottom: '1px solid #f0f0ee',
                          fontSize: '12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div>
                          <strong>{g.full_name}</strong> ({g.email})
                          <div style={{ color: '#888' }}>
                            {g.service_type} · {new Date(g.created_at).toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: '#F28C45' }}>-{g.credits_used} kredit</span>
                          <div style={{ color: '#7C9A83', fontSize: '11px' }}>{g.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Plans */}
          {tab === 'plans' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {plans.map((p) => (
                <div
                  key={p.id}
                  style={{
                    backgroundColor: 'white',
                    padding: '24px',
                    borderRadius: '8px',
                    border: '1px solid #dedfda',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#7C9A83' }}>PAKET AKTIF</span>
                  <h3 style={{ fontSize: '20px', margin: '6px 0', color: '#182B3A' }}>{p.name}</h3>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#F28C45', marginBottom: '12px' }}>
                    Rp {p.price.toLocaleString('id-ID')}
                    <span style={{ fontSize: '12px', color: '#888', fontWeight: 400 }}> / bulan</span>
                  </div>
                  <div style={{ padding: '8px 12px', backgroundColor: '#F8F5EF', borderRadius: '6px', fontSize: '13px', marginBottom: '16px' }}>
                    ⚡ <strong>{p.monthly_credits} Kredit AI</strong> setiap bulan
                  </div>
                  <ul style={{ paddingLeft: '20px', fontSize: '13px', color: '#555', lineHeight: 1.7 }}>
                    {JSON.parse(p.features_json || '[]').map((f: string, idx: number) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Credit Adjust Modal */}
      {adjustTarget && (
        <div className="modal-backdrop" onClick={() => setAdjustTarget(null)}>
          <section
            role="dialog"
            aria-modal="true"
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '420px' }}
          >
            <div className="modal-head">
              <h3>Penyesuaian Saldo Kredit</h3>
              <button className="icon-btn" onClick={() => setAdjustTarget(null)}>
                ✕
              </button>
            </div>
            <p style={{ fontSize: '13px', color: '#666', marginTop: '-6px', marginBottom: '16px' }}>
              Ubah saldo kredit untuk <strong>{adjustTarget.full_name}</strong> ({adjustTarget.business_name || adjustTarget.email}).
            </p>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Jumlah Tambahan Kredit
              </label>
              <input
                type="number"
                placeholder="Contoh: 50 atau -20"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Alasan / Catatan Penyesuaian
              </label>
              <input
                type="text"
                placeholder="Contoh: Bonus promo atau kompensasi"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
              />
            </div>

            <button
              onClick={handleAdjustCredits}
              style={{
                width: '100%',
                padding: '12px',
                backgroundColor: '#182B3A',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Simpan Penyesuaian Kredit
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
