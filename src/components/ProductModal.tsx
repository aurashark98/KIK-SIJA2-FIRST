import React, { useRef, useState } from 'react';
import { api, type Product } from '../api/client';

interface ProductModalProps {
  product?: Product | null;
  onClose: () => void;
  onSaved: () => void;
  notify: (msg: string) => void;
}

export function ProductModal({ product, onClose, onSaved, notify }: ProductModalProps) {
  const isEdit = Boolean(product);
  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || 'Skincare');
  const [price, setPrice] = useState(product?.price ? String(product.price) : '99000');
  const [description, setDescription] = useState(product?.description || '');
  const [imageUrl, setImageUrl] = useState(product?.image_url || '/images/rona-studio.png');
  const [status, setStatus] = useState(product?.status || 'ACTIVE');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify('Pilih file gambar berformat JPG, PNG, atau WebP.');
      return;
    }

    try {
      notify('Mengunggah gambar produk…');
      const res = await api.products.uploadImage(file);
      setImageUrl(res.imageUrl);
      notify('Foto produk berhasil diunggah!');
    } catch (err: any) {
      notify(err.message || 'Gagal mengunggah gambar.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Nama produk wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit && product) {
        await api.products.update(product.id, {
          name,
          category,
          price: Number(price) || 0,
          description,
          image_url: imageUrl,
          status: status as any,
        });
        notify('Produk berhasil diperbarui.');
      } else {
        await api.products.create({
          name,
          category,
          price: Number(price) || 0,
          description,
          image_url: imageUrl,
          status: status as any,
        });
        notify('Produk baru berhasil ditambahkan ke katalog.');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan produk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '520px' }}
      >
        <div className="modal-head">
          <h3>{isEdit ? 'Edit Produk Katalog' : 'Tambah Produk Baru'}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ marginTop: '12px' }}>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
            <div
              style={{
                width: '74px',
                height: '74px',
                borderRadius: '8px',
                overflow: 'hidden',
                backgroundColor: '#eee',
                border: '1px solid #ddd',
                flexShrink: 0,
              }}
            >
              <img
                src={imageUrl}
                alt="Pratinjau"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                Ganti Foto Produk
              </button>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/*"
                onChange={handleImageUpload}
              />
              <span style={{ display: 'block', fontSize: '11px', color: '#888', marginTop: '4px' }}>
                JPG, PNG, atau WebP (Maks. 10 MB)
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
              Nama Produk *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Rona Botanical Face Serum"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Kategori *
              </label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Skincare</option>
                <option>Makanan</option>
                <option>Minuman</option>
                <option>Fashion</option>
                <option>Lifestyle</option>
                <option>Kerajinan</option>
                <option>Lainnya</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Harga (Rp) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="1000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
              Deskripsi Produk
            </label>
            <textarea
              rows={3}
              placeholder="Ceritakan keistimewaan, bahan baku, atau manfaat produk…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
              Status Ketersediaan
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'DRAFT' | 'OUT_OF_STOCK')}>
              <option value="ACTIVE">Aktif (Tersedia untuk dipesan)</option>
              <option value="DRAFT">Draf (Hanya terlihat oleh Anda)</option>
              <option value="OUT_OF_STOCK">Stok Habis</option>
            </select>
          </div>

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
              fontWeight: 600,
              fontSize: '14px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {loading ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Tambahkan ke Katalog'}
          </button>
        </form>
      </section>
    </div>
  );
}
