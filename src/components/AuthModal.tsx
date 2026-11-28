import React, { useState } from 'react';
import { api, type User } from '../api/client';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: User) => void;
  notify: (msg: string) => void;
}

export function AuthModal({
  initialMode = 'login',
  onClose,
  onSuccess,
  notify,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('Makanan & minuman');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.auth.login({ email, password });
        notify(`Selamat datang kembali, ${res.user.full_name}!`);
        onSuccess(res.user);
        onClose();
      } else if (mode === 'register') {
        if (password !== passwordConfirm) {
          throw new Error('Konfirmasi kata sandi tidak cocok.');
        }
        const res = await api.auth.register({
          email,
          password,
          full_name: fullName,
          business_name: businessName,
          business_category: businessCategory,
        });
        notify('Akun berhasil dibuat! Selamat datang di studio.');
        onSuccess(res.user);
        onClose();
      } else if (mode === 'forgot') {
        const res = await api.auth.forgotPassword(email);
        if (res.developmentResetToken) {
          setResetToken(res.developmentResetToken);
          setInfoMessage('Mode Dev: Token pemulihan telah otomatis diisi. Silakan masukkan kata sandi baru.');
          setMode('reset');
        } else {
          setInfoMessage(res.message);
        }
      } else if (mode === 'reset') {
        if (newPassword !== newPasswordConfirm) {
          throw new Error('Konfirmasi kata sandi baru tidak cocok.');
        }
        const res = await api.auth.resetPassword(resetToken, newPassword, newPasswordConfirm);
        notify(res.message);
        setMode('login');
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat memproses.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.auth.login({ email: demoEmail, password: demoPass });
      notify(`Masuk sebagai ${res.user.full_name} (${res.user.role === 'ADMIN' ? 'Admin' : 'Owner'})`);
      onSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Gagal login demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={
          mode === 'login'
            ? 'Masuk ke Studio'
            : mode === 'register'
            ? 'Daftar Akun Baru'
            : mode === 'forgot'
            ? 'Lupa Kata Sandi'
            : 'Atur Ulang Kata Sandi'
        }
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '480px' }}
      >
        <div className="modal-head">
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: '#F28C45' }}>
              PORTAL SAAS RESMI
            </span>
            <h3 style={{ marginTop: '2px', fontSize: '20px' }}>
              {mode === 'login'
                ? 'Masuk ke Studio Kreatif'
                : mode === 'register'
                ? 'Mulai Perjalanan Brand-mu'
                : mode === 'forgot'
                ? 'Pulihkan Kata Sandi'
                : 'Kata Sandi Baru'}
            </h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>

        <p className="muted" style={{ fontSize: '13px', marginTop: '-8px', marginBottom: '16px' }}>
          {mode === 'login'
            ? 'Akses studio AI, katalog produk, dan histori materi promosi usahamu.'
            : mode === 'register'
            ? 'Gratis 15 kredit AI untuk memulai. Tidak memerlukan kartu kredit.'
            : mode === 'forgot'
            ? 'Masukkan email akun Anda untuk mendapatkan token pemulihan.'
            : 'Masukkan token dan buat kata sandi baru yang aman.'}
        </p>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#fee2e2',
              border: '1px solid #f87171',
              borderRadius: '6px',
              color: '#991b1b',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            {error}
          </div>
        )}

        {infoMessage && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#ecfdf5',
              border: '1px solid #6ee7b7',
              borderRadius: '6px',
              color: '#065f46',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Nama Lengkap Pemilik
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rina Sari"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                    Nama Usaha / Brand
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kopi Seduh Ibu"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                    Kategori Bisnis
                  </label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                  >
                    <option>Makanan & minuman</option>
                    <option>Kecantikan & perawatan</option>
                    <option>Fashion & lifestyle</option>
                    <option>Kerajinan tangan</option>
                    <option>Home & Living</option>
                    <option>Lainnya</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Alamat Email
              </label>
              <input
                type="email"
                required
                placeholder="nama@bisnismu.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600 }}>Kata Sandi</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('forgot');
                    }}
                    style={{ background: 'none', border: 'none', color: '#F28C45', fontSize: '11px', cursor: 'pointer', padding: 0 }}
                  >
                    Lupa kata sandi?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {mode === 'register' && (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Konfirmasi Kata Sandi
              </label>
              <input
                type="password"
                required
                placeholder="Ulangi kata sandi"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Token Pemulihan (Reset Token)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Masukkan 64 karakter token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  placeholder="Minimal 8 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  placeholder="Ulangi kata sandi baru"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#182B3A',
              color: 'white',
              borderRadius: '6px',
              fontWeight: 700,
              fontSize: '14px',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginBottom: '12px',
            }}
          >
            {loading
              ? 'Memproses…'
              : mode === 'login'
              ? 'Masuk ke Akun'
              : mode === 'register'
              ? 'Daftar & Dapatkan 15 Kredit'
              : mode === 'forgot'
              ? 'Kirim Token Pemulihan'
              : 'Perbarui Kata Sandi'}
          </button>
        </form>

        <div style={{ textAlign: 'center', fontSize: '13px', color: '#666', marginTop: '10px' }}>
          {mode === 'login' ? (
            <span>
              Belum punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('register');
                }}
                style={{ background: 'none', border: 'none', color: '#F28C45', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Daftar gratis
              </button>
            </span>
          ) : (
            <span>
              Sudah memiliki akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                style={{ background: 'none', border: 'none', color: '#F28C45', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Masuk di sini
              </button>
            </span>
          )}
        </div>

        {mode === 'login' && (
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px dashed #e5e0d8' }}>
            <span style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#888', marginBottom: '8px', textAlign: 'center' }}>
              1-CLICK DEMO LOGIN (TESTING AKUN RESMI)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleQuickLogin('adinda@ronabotanicals.id', 'password123')}
                style={{ fontSize: '11px', padding: '8px', textAlign: 'left', borderRadius: '4px' }}
              >
                🌿 <strong>Rona Botanicals</strong>
                <br />
                <small style={{ color: '#666' }}>Owner (adinda@...)</small>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleQuickLogin('admin@umkmcreative.studio', 'admin123')}
                style={{ fontSize: '11px', padding: '8px', textAlign: 'left', borderRadius: '4px' }}
              >
                ⚡ <strong>Admin Master</strong>
                <br />
                <small style={{ color: '#666' }}>Admin (admin@...)</small>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
