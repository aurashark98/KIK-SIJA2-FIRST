import { useEffect, useState } from 'react';
import { api, type Product, type PublicCatalogData } from '../api/client';

interface PublicCatalogPageProps {
  slug: string;
  onBack: () => void;
}

export function PublicCatalogPage({ slug, onBack }: PublicCatalogPageProps) {
  const [data, setData] = useState<PublicCatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('Semua Produk');
  const [query, setQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    api.catalog
      .getPublic(slug)
      .then((res) => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'Katalog tidak ditemukan.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: '24px', marginBottom: '12px' }}>✨</div>
        <p style={{ fontWeight: 600, color: '#182B3A' }}>Memuat Katalog Resmi…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ maxWidth: '600px', margin: '80px auto', textAlign: 'center', padding: '24px' }}>
        <h2>Katalog Tidak Ditemukan</h2>
        <p style={{ color: '#666', marginTop: '8px', marginBottom: '20px' }}>
          Tautan katalog ini mungkin telah diubah atau dinonaktifkan oleh pemilik usaha.
        </p>
        <button className="btn btn-primary" onClick={onBack} style={{ padding: '10px 20px', backgroundColor: '#182B3A', color: 'white', borderRadius: '6px' }}>
          Kembali ke Studio
        </button>
      </div>
    );
  }

  const { catalog, business, brand, products } = data;
  const categories = ['Semua Produk', ...Array.from(new Set(products.map((p) => p.category)))];

  const filtered = products.filter((p) => {
    const matchCat = category === 'Semua Produk' || p.category === category;
    const matchQuery = p.name.toLowerCase().includes(query.toLowerCase()) || p.description?.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  const generateWhatsAppLink = (p: Product) => {
    const rawNumber = catalog.whatsapp_number || business.whatsapp || '6281234567890';
    const cleanNumber = rawNumber.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `Halo ${business.business_name}! 👋\nSaya tertarik untuk memesan produk:\n\n*${p.name}*\nHarga: ${p.formatted_price || `Rp ${p.price.toLocaleString('id-ID')}`}\n\nMohon info ketersediaan stok dan cara pemesanannya ya Kak. Terima kasih!`
    );
    return `https://wa.me/${cleanNumber}?text=${text}`;
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F8F5EF', paddingBottom: '60px' }}>
      {/* Top Banner Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: '#182B3A',
          color: 'white',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={onBack}
            style={{
              background: 'none',
              border: 'none',
              color: '#F8F5EF',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            ← Kembali ke Workspace
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', background: '#7C9A83', color: 'white', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
            KATALOG PUBLIK AKTIF
          </span>
          <span style={{ fontSize: '12px', color: '#dedfda' }}>{catalog.view_count} pengunjung</span>
        </div>
      </header>

      <div style={{ maxWidth: '1060px', margin: '24px auto', padding: '0 20px' }}>
        <div className="catalog-store">
          {/* Cover Header */}
          <div className="store-cover">
            <img src={catalog.cover_image || '/images/rona-studio.png'} alt={catalog.title} />
            <div>
              <span>THOUGHTFULLY MADE, LOCALLY LOVED.</span>
              <h2>{catalog.title}</h2>
            </div>
            <span className="store-logo" style={{ backgroundColor: brand?.primary_color || '#7C9A83' }}>
              {business.business_name.substring(0, 1).toLowerCase()}.
            </span>
          </div>

          {/* Store Info */}
          <div className="store-heading">
            <div>
              <h2>
                {business.business_name}
                <span className="verified-badge">✓</span>
              </h2>
              <p>{business.description || catalog.description}</p>
              <span>
                {business.location || 'Indonesia'} <i /> {business.business_category}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
              <span className="store-note">
                <span className="status-dot" />
                TOKO RESMI
              </span>
              {business.instagram && (
                <span style={{ fontSize: '12px', color: '#7C9A83', fontWeight: 600 }}>
                  {business.instagram}
                </span>
              )}
            </div>
          </div>

          {/* Catalog Controls */}
          <div className="catalog-controls">
            <div className="filter-tabs">
              {categories.map((c) => (
                <button
                  key={c}
                  className={category === c ? 'active' : ''}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="search-field">
              <input
                aria-label="Cari produk"
                placeholder="Cari produk impianmu…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Catalog Grid */}
          <div className="catalog-grid">
            {filtered.map((p) => (
              <div
                className="product-card"
                key={p.id}
                onClick={() => setSelectedProduct(p)}
                style={{ textAlign: 'left', cursor: 'pointer' }}
              >
                <div className="product-photo">
                  <img src={p.image_url || '/images/rona-studio.png'} alt={p.name} />
                  <span>Lihat & Pesan →</span>
                </div>
                <span className="product-category">{p.category}</span>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <strong>{p.formatted_price || `Rp ${p.price.toLocaleString('id-ID')}`}</strong>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="empty-state" style={{ padding: '40px 0', textAlign: 'center' }}>
              <h3>Produk belum ditemukan.</h3>
              <p>Coba kata kunci atau kategori lainnya.</p>
            </div>
          )}

          <div className="store-footer">
            <span style={{ fontWeight: 700, color: '#182B3A' }}>{business.business_name}</span>
            <span>Curated with care. Powered by UMKM Creative Studio.</span>
          </div>
        </div>
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <section
            role="dialog"
            aria-modal="true"
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '520px' }}
          >
            <div className="modal-head">
              <h3>Detail Produk</h3>
              <button className="icon-btn" onClick={() => setSelectedProduct(null)} aria-label="Tutup">
                ✕
              </button>
            </div>

            <div style={{ borderRadius: '8px', overflow: 'hidden', maxHeight: '280px', marginBottom: '16px' }}>
              <img
                src={selectedProduct.image_url || '/images/rona-studio.png'}
                alt={selectedProduct.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <span style={{ fontSize: '12px', fontWeight: 700, color: '#7C9A83', textTransform: 'uppercase' }}>
              {selectedProduct.category}
            </span>
            <h2 style={{ fontSize: '22px', margin: '4px 0 8px', color: '#182B3A' }}>
              {selectedProduct.name}
            </h2>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#F28C45', marginBottom: '14px' }}>
              {selectedProduct.formatted_price || `Rp ${selectedProduct.price.toLocaleString('id-ID')}`}
            </div>

            <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#444', marginBottom: '20px' }}>
              {selectedProduct.description || 'Produk pilihan dari brand lokal dengan kualitas terbaik.'}
            </p>

            <a
              href={generateWhatsAppLink(selectedProduct)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                padding: '13px',
                backgroundColor: '#25D366',
                color: 'white',
                fontWeight: 700,
                fontSize: '14px',
                borderRadius: '6px',
                textDecoration: 'none',
                boxSizing: 'border-box',
              }}
            >
              <span>💬</span> Pesan Sekarang via WhatsApp
            </a>
          </section>
        </div>
      )}
    </div>
  );
}
