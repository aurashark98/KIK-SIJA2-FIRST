import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import { api, type Product, type Project, type User } from "./api/client";
import { AdminPanel } from "./components/AdminPanel";
import { AuthModal } from "./components/AuthModal";
import { PaymentModal } from "./components/PaymentModal";
import { ProductModal } from "./components/ProductModal";
import { PublicCatalogPage } from "./components/PublicCatalogPage";

type Page =
  | "home"
  | "workspace"
  | "photo"
  | "copy"
  | "design"
  | "catalog"
  | "history"
  | "settings"
  | "admin"
  | "public-catalog";
type IconName =
  | "arrow"
  | "spark"
  | "image"
  | "pen"
  | "layout"
  | "grid"
  | "folder"
  | "settings"
  | "plus"
  | "check"
  | "close"
  | "menu"
  | "chevron"
  | "upload"
  | "download"
  | "copy"
  | "refresh"
  | "eye"
  | "link"
  | "trash"
  | "search"
  | "sun"
  | "wand"
  | "logout"
  | "external";

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    arrow: (
      <>
        <path d="M4 12h15M13 5l7 7-7 7" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3Z" />
        <path d="m20 2 .7 1.3L22 4l-1.3.7L20 6l-.7-1.3L18 4l1.3-.7L20 2Z" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8" cy="8" r="1.5" />
        <path d="m3 17 5-5 4 4 4-6 5 7" />
      </>
    ),
    pen: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14l-1 7Z" />
        <path d="m5 14 5 5" />
      </>
    ),
    layout: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M3 9h18M9 9v12" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9H3V7Z" />,
    settings: (
      <>
        <path d="m10 3-1 3-3 1-3 3 2 3-1 3 3 3 3-1 3 3 3-2 3-1 1-4 1-3-3-2-1-3-4-1Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    upload: (
      <>
        <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="13" height="13" rx="2" />
        <path d="M16 8V3H3v13h5" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 6a8 8 0 0 1 13 2M5 16a8 8 0 0 0 13 2" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    link: (
      <>
        <path
          d="m10 14 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"
          transform="translate(0 0) scale(.9)"
        />
      </>
    ),
    trash: (
      <>
        <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
    wand: (
      <>
        <path d="m4 20 12-12 4 4L8 24M14 10l4 4M4 4v4M2 6h4M17 1v4M15 3h4" />
      </>
    ),
    logout: (
      <>
        <path d="M9 4H3v16h6M9 12h12m-5-5 5 5-5 5" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M21 3 10 14M10 3H3v18h18v-7" />
      </>
    ),
  };
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const hero = "/images/rona-studio.png";
const images = {
  coffee:
    "https://images.unsplash.com/photo-1559525839-b184a4d698c7?auto=format&fit=crop&w=900&q=85",
  ceramics:
    "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=900&q=85",
  bag: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85",
  skincare:
    "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85",
};
const navigation: { id: Page; label: string; icon: IconName }[] = [
  { id: "workspace", label: "Ruang kreatif", icon: "grid" },
  { id: "photo", label: "Studio Foto AI", icon: "image" },
  { id: "copy", label: "Studio Copywriting", icon: "pen" },
  { id: "design", label: "Desain Promosi", icon: "layout" },
  { id: "catalog", label: "Katalog Digital", icon: "folder" },
  { id: "history", label: "Semua Proyek", icon: "folder" },
];
const products = [
  {
    name: "Rona Botanical Serum",
    price: "Rp129.000",
    image: hero,
    category: "Skincare",
    desc: "Serum botanikal dengan bahan alami pilihan. Membantu merawat kelembapan dan membuat kulit tampak lebih sehat.",
  },
  {
    name: "Kopi Pagi — Arabica",
    price: "Rp85.000",
    image: images.coffee,
    category: "Minuman",
    desc: "Biji kopi arabika pilihan dari petani lokal. Karakter rasa cokelat dan karamel untuk awal hari yang lebih hangat.",
  },
  {
    name: "Everyday Canvas Tote",
    price: "Rp95.000",
    image: images.bag,
    category: "Lifestyle",
    desc: "Teman setia untuk segala aktivitas. Tas kanvas premium yang kuat, ringan, dan dibuat dengan penuh perhatian.",
  },
  {
    name: "Rona Daily Essentials",
    price: "Rp189.000",
    image: images.skincare,
    category: "Skincare",
    desc: "Rangkaian perawatan harian untuk momen merawat diri. Formula lembut dengan sentuhan bahan-bahan alami.",
  },
];

function Logo({ light = false, onClick }: { light?: boolean; onClick: () => void }) {
  return (
    <button
      className={`brand ${light ? "light" : ""}`}
      onClick={onClick}
      aria-label="UMKM Creative Studio — beranda"
    >
      <span className="brand-symbol">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>
        <strong>
          UMKM<span className="brand-dot">.</span>
        </strong>
        <small>CREATIVE STUDIO</small>
      </span>
    </button>
  );
}
function Button({
  children,
  onClick,
  variant = "primary",
  icon,
  className = "",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "orange";
  icon?: IconName;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      {icon && <Icon name={icon} size={17} />}
    </button>
  );
}
function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
}) {
  return (
    <div className="section-title">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab") return;
      const elements = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]',
      );
      if (!elements?.length) return;
      const first = elements[0],
        last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? "modal-wide" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default function App() {
  const initial = window.location.hash.slice(1) as Page;
  const [page, setPage] = useState<Page>(
    ["workspace", "photo", "copy", "design", "catalog", "history", "settings", "admin", "public-catalog"].includes(initial)
      ? initial
      : "home",
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [credits, setCredits] = useState(85);
  const [exportOpen, setExportOpen] = useState(false);
  const [format, setFormat] = useState("PNG");
  const [exportSize, setExportSize] = useState("1080 × 1080");
  const [plan, setPlan] = useState("Kreator");
  const [planModal, setPlanModal] = useState(false);
  const [savedProjects, setSavedProjects] = useState<
    { name: string; type: string; image: string; date: string; id?: string }[]
  >([]);
  const [businessName, setBusinessName] = useState("Rona Botanicals");
  const [brandColor, setBrandColor] = useState("#7C9A83");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [publicCatalogSlug, setPublicCatalogSlug] = useState("rona-botanicals");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const refreshData = async () => {
    try {
      const me = await api.auth.getMe();
      if (me.user) {
        setCurrentUser(me.user);
        if (me.business?.business_name) setBusinessName(me.business.business_name);
        if (me.brand?.primary_color) setBrandColor(me.brand.primary_color);
        if (me.credits !== undefined) setCredits(me.credits);
        if (me.catalog?.slug) setPublicCatalogSlug(me.catalog.slug);
      }
    } catch { }

    try {
      const projs = await api.projects.list();
      if (projs.projects && projs.projects.length > 0) {
        setSavedProjects(
          projs.projects.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            image: p.thumbnail_url || hero,
            date: new Date(p.created_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          }))
        );
      }
    } catch { }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash.slice(1);
      if (hash.startsWith("katalog/") || hash.startsWith("/katalog/")) {
        const s = hash.replace(/^(\/)?katalog\//, "");
        setPublicCatalogSlug(s || "rona-botanicals");
        setPage("public-catalog");
      } else if (hash === "admin" || hash === "/admin") {
        setPage("admin");
      } else if (navigation.some((item) => item.id === hash) || hash === "settings") {
        setPage(hash as Page);
      } else {
        setPage("home");
      }
      setMobileOpen(false);
    };
    window.addEventListener("hashchange", syncRoute);
    syncRoute();
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);

  useEffect(() => {
    document.title = `${page === "home" ? "Studio Kreatif dalam Genggaman" : navigation.find((item) => item.id === page)?.label || (page === "admin" ? "Panel Pengelola" : "Katalog Publik")} — UMKM Creative Studio`;
  }, [page]);

  const notify = (message: string) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3800);
  };

  const go = (next: Page) => {
    setPage(next);
    if (next === "home") {
      window.location.hash = "";
    } else if (next === "public-catalog") {
      window.location.hash = `#/katalog/${publicCatalogSlug}`;
    } else {
      window.location.hash = next;
    }
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const saveProject = async (name: string, type: string, image = hero, data?: any) => {
    try {
      const res = await api.projects.save({ name, type, thumbnail_url: image, data });
      setSavedProjects((prev) => [
        { id: res.project?.id, name, type, image, date: "Baru saja" },
        ...prev,
      ]);
      notify("Proyek berhasil disimpan ke akunmu.");
    } catch {
      setSavedProjects((prev) => [{ name, type, image, date: "Baru saja" }, ...prev]);
      notify("Proyek disimpan.");
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify("Berhasil disalin ke clipboard.");
    } catch {
      notify("Clipboard tidak tersedia. Silakan pilih dan salin teks secara manual.");
    }
  };
  const exportFile = async () => {
    if (page === "copy") {
      const blob = new Blob(
        [
          `Konten ${businessName}\n\nKebaikan alam, untuk dirimu. Temukan ritual perawatan baru bersama ${businessName}.\n\n#RawatDiri #ProdukLokal #RonaBotanicals`,
        ],
        { type: "text/plain" },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "rona-copywriting.txt";
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const canvas = document.createElement("canvas");
      const dimension = Number(exportSize.split(" ")[0]);
      canvas.width = dimension;
      canvas.height = dimension;
      const ctx = canvas.getContext("2d")!;
      const img = new Image();
      img.src = uploadedImage || hero;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("image"));
      });
      const ratio = Math.max(dimension / img.width, dimension / img.height);
      ctx.drawImage(
        img,
        (dimension - img.width * ratio) / 2,
        (dimension - img.height * ratio) / 2,
        img.width * ratio,
        img.height * ratio,
      );
      if (page === "design") {
        ctx.fillStyle = "#182B3Acc";
        ctx.fillRect(0, dimension * 0.64, dimension, dimension * 0.36);
        ctx.fillStyle = "#fff";
        ctx.font = `500 ${dimension * 0.075}px Georgia`;
        ctx.fillText("Alami. Untuk dirimu.", dimension * 0.06, dimension * 0.77);
        ctx.font = `${dimension * 0.03}px sans-serif`;
        ctx.fillText(
          `${businessName}  •  Rangkaian perawatan alami`,
          dimension * 0.06,
          dimension * 0.86,
        );
      }
      const a = document.createElement("a");
      a.href = canvas.toDataURL(format === "JPG" ? "image/jpeg" : "image/png");
      a.download = `umkm-studio-${Date.now()}.${format.toLowerCase()}`;
      a.click();
    }
    setExportOpen(false);
    notify("File berhasil diekspor. Cek folder unduhanmu.");
  };

  return (
    <div className={page === "home" ? "landing" : "application"}>
      {page === "home" ? (
        <Landing
          go={go}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          choosePlan={(name) => {
            setPlan(name);
            setPlanModal(true);
          }}
          onOpenAuth={(mode) => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
        />
      ) : page === "public-catalog" ? (
        <PublicCatalogPage slug={publicCatalogSlug} onBack={() => go("workspace")} />
      ) : (
        <>
          <aside className={`sidebar ${mobileOpen ? "is-open" : ""}`}>
            <Logo onClick={() => go("home")} />
            <button className="business-switch" onClick={() => go("settings")}>
              <span className="business-avatar">{businessName.slice(0, 1).toLowerCase()}.</span>
              <span>
                <strong>{businessName}</strong>
                <small>{currentUser ? "Bisnis Terverifikasi" : "Workspace bisnis"}</small>
              </span>
              <Icon name="chevron" size={16} />
            </button>
            <span className="nav-label">STUDIO KAMU</span>
            <nav>
              {navigation.map((item) => (
                <button
                  className={`side-link ${page === item.id ? "active" : ""}`}
                  key={item.id}
                  onClick={() => go(item.id)}
                >
                  <Icon name={item.icon} size={19} />
                  {item.label}
                  {item.id === "photo" && <span className="tiny-badge">AI</span>}
                </button>
              ))}
              {currentUser?.role === "ADMIN" && (
                <button
                  className={`side-link ${page === "admin" ? "active" : ""}`}
                  onClick={() => go("admin")}
                  style={{ color: "#F28C45", fontWeight: 700 }}
                >
                  <Icon name="settings" size={19} />
                  Panel Pengelola
                </button>
              )}
            </nav>
            <div className="sidebar-bottom">
              <div className="credit-box">
                <div>
                  <Icon name="spark" size={17} />
                  <strong>{credits} kredit AI</strong>
                  <span>/ 100</span>
                </div>
                <div className="progress">
                  <i style={{ width: `${Math.min(100, credits)}%` }} />
                </div>
                <small>Ide besar, tanpa batas.</small>
                <button onClick={() => setPlanModal(true)}>
                  Upgrade paket <Icon name="arrow" size={15} />
                </button>
              </div>
              <button
                className={`side-link ${page === "settings" ? "active" : ""}`}
                onClick={() => go("settings")}
              >
                <Icon name="settings" size={19} />
                Pengaturan
              </button>
              <button className="profile-button" onClick={() => go("settings")}>
                <span className="avatar">
                  {currentUser ? currentUser.full_name.slice(0, 2).toUpperCase() : "AN"}
                </span>
                <span>
                  <strong>{currentUser ? currentUser.full_name : "Adinda Nabila"}</strong>
                  <small>{currentUser?.role === "ADMIN" ? "Admin Master" : `Paket ${plan}`}</small>
                </span>
                <Icon name="chevron" size={16} />
              </button>
            </div>
          </aside>
          {mobileOpen && <div className="sidebar-scrim" onClick={() => setMobileOpen(false)} />}
          <main className="app-main">
            <header className="app-topbar">
              <div>
                <button
                  className="icon-btn app-menu"
                  aria-label="Buka navigasi"
                  onClick={() => setMobileOpen(true)}
                >
                  <Icon name="menu" />
                </button>
                <span>Studio kamu</span>
                <span className="breadcrumb-slash">/</span>
                <strong>
                  {page === "admin"
                    ? "Panel Pengelola"
                    : navigation.find((x) => x.id === page)?.label || "Pengaturan"}
                </strong>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {currentUser?.role === "ADMIN" ? (
                  <span className="demo-tag" style={{ background: "#F28C45", color: "white" }}>
                    ADMIN SAAS
                  </span>
                ) : (
                  <span className="demo-tag">SAAS LIVE</span>
                )}
                {currentUser ? (
                  <button
                    className="top-help"
                    onClick={() => {
                      api.auth.logout();
                      setCurrentUser(null);
                      notify("Berhasil keluar dari akun.");
                      go("home");
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    Keluar ({currentUser.full_name.split(" ")[0]})
                  </button>
                ) : (
                  <button
                    className="top-help"
                    onClick={() => {
                      setAuthModalMode("login");
                      setAuthModalOpen(true);
                    }}
                    style={{ cursor: "pointer", fontWeight: 700, color: "#182B3A" }}
                  >
                    Masuk Akun
                  </button>
                )}
                <span className="avatar small">
                  {currentUser ? currentUser.full_name.slice(0, 2).toUpperCase() : "AN"}
                </span>
              </div>
            </header>
            <div className="app-content">
              {page === "admin" && <AdminPanel onBack={() => go("workspace")} notify={notify} />}
              {page === "workspace" && (
                <Workspace go={go} credits={credits} businessName={businessName} />
              )}
              {page === "photo" && (
                <PhotoStudio
                  uploadedImage={uploadedImage}
                  setUploadedImage={setUploadedImage}
                  notify={notify}
                  onExport={() => setExportOpen(true)}
                  onSave={() =>
                    saveProject("Rona — Foto produk", "Foto Produk", uploadedImage || hero)
                  }
                  useCredits={() => setCredits((c) => Math.max(0, c - 2))}
                />
              )}
              {page === "copy" && (
                <CopyStudio
                  businessName={businessName}
                  notify={notify}
                  copyText={copyText}
                  onSave={(name) => saveProject(name, "Copywriting")}
                  useCredits={() => setCredits((c) => Math.max(0, c - 1))}
                />
              )}
              {page === "design" && (
                <DesignStudio
                  onExport={() => setExportOpen(true)}
                  onSave={() => saveProject("Rona — Promosi baru", "Desain Promosi")}
                  brandColor={brandColor}
                  setBrandColor={setBrandColor}
                  notify={notify}
                />
              )}
              {page === "catalog" && (
                <Catalog
                  businessName={businessName}
                  copyText={copyText}
                  notify={notify}
                  catalogSlug={publicCatalogSlug}
                  onOpenProductModal={(p) => {
                    setEditingProduct(p || null);
                    setProductModalOpen(true);
                  }}
                  onViewPublicCatalog={() => go("public-catalog")}
                />
              )}
              {page === "history" && <History go={go} savedProjects={savedProjects} notify={notify} onRefresh={refreshData} />}
              {page === "settings" && (
                <Settings
                  businessName={businessName}
                  setBusinessName={setBusinessName}
                  brandColor={brandColor}
                  setBrandColor={setBrandColor}
                  credits={credits}
                  plan={plan}
                  notify={notify}
                  onUpgrade={() => setPlanModal(true)}
                  currentUser={currentUser}
                />
              )}
            </div>
            <footer className="app-footer">
              <span>Dirancang untuk usaha yang punya cerita.</span>
              <span>UMKM Creative Studio © 2026</span>
            </footer>
          </main>
        </>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Icon name="check" size={16} />
          </span>
          {toast}
          <button aria-label="Tutup notifikasi" onClick={() => setToast("")}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {exportOpen && (
        <Modal title="Siap dibagikan ke dunia?" onClose={() => setExportOpen(false)}>
          <p className="muted">Unduh hasil kreasimu dalam kualitas terbaik.</p>
          <img
            className="export-preview"
            src={uploadedImage || hero}
            alt="Pratinjau ekspor produk Rona"
          />
          <div className="form-row">
            <Field label="Format file">
              <select value={format} onChange={(e) => setFormat(e.target.value)}>
                <option>PNG</option>
                <option>JPG</option>
              </select>
            </Field>
            <Field label="Ukuran">
              <select value={exportSize} onChange={(e) => setExportSize(e.target.value)}>
                <option>1080 × 1080</option>
                <option>2048 × 2048</option>
                <option>720 × 720</option>
              </select>
            </Field>
          </div>
          <p className="fine-print">
            Demo: unduhan foto contoh. Desain promosi menyertakan komposisi teks contoh.
          </p>
          <Button
            className="full-width"
            icon="download"
            onClick={() => {
              exportFile().catch(() =>
                notify("File belum dapat diunduh. Coba gunakan foto contoh."),
              );
            }}
          >
            Unduh {format}
          </Button>
        </Modal>
      )}
      {planModal && (
        <PaymentModal
          currentPlan={plan}
          onClose={() => setPlanModal(false)}
          notify={notify}
          onSuccess={() => {
            refreshData();
          }}
        />
      )}
      {authModalOpen && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(u) => {
            setCurrentUser(u);
            refreshData();
          }}
          notify={notify}
        />
      )}
      {productModalOpen && (
        <ProductModal
          product={editingProduct}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSaved={() => {
            refreshData();
          }}
          notify={notify}
        />
      )}
    </div>
  );
}

function Landing({
  go,
  mobileOpen,
  setMobileOpen,
  choosePlan,
  onOpenAuth,
}: {
  go: (p: Page) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  choosePlan: (p: string) => void;
  onOpenAuth: (mode: "login" | "register") => void;
}) {
  const [faq, setFaq] = useState<number | null>(0);
  const [compare, setCompare] = useState(49);
  const [annual, setAnnual] = useState(false);
  const scroll = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileOpen(false);
  };
  const faqItems = [
    [
      "Apa itu UMKM Creative Studio?",
      "Studio kreatif berbasis AI yang membantu pemilik usaha membuat foto produk, copywriting, desain promosi, dan katalog digital. Semua dalam satu tempat, tanpa perlu pengalaman desain.",
    ],
    [
      "Apakah saya harus punya keahlian desain?",
      "Tidak perlu. Pilih foto produkmu, tentukan gaya yang kamu suka, dan ikuti langkah sederhana. Template serta rekomendasi kami akan membantumu memulai.",
    ],
    [
      "Bagaimana cara kerja kredit AI?",
      "Kredit digunakan ketika membuat konten dengan AI. Foto produk menggunakan 2 kredit dan copywriting menggunakan 1 kredit. Mengedit dan menjelajahi template tidak menggunakan kredit.",
    ],
    [
      "Apakah hasilnya boleh digunakan untuk bisnis?",
      "Ya, hasil kreasi dapat digunakan untuk promosi usahamu. Pastikan foto yang kamu unggah adalah milikmu atau kamu memiliki izin penggunaannya.",
    ],
    [
      "Bisakah saya mencoba sebelum berlangganan?",
      "Tentu. Mulai dengan paket gratis untuk mengenal studio. Website ini merupakan demo interaktif; proses AI, paket, dan testimoni ditampilkan sebagai contoh.",
    ],
  ];
  return (
    <>
      <header className="landing-header">
        <div className="container header-inner">
          <Logo onClick={() => go("home")} />
          <nav className={mobileOpen ? "open" : ""}>
            <button onClick={() => scroll("fitur")}>
              Fitur <Icon name="chevron" size={13} />
            </button>
            <button onClick={() => scroll("cara-kerja")}>Cara kerja</button>
            <button onClick={() => scroll("inspirasi")}>Inspirasi</button>
            <button onClick={() => scroll("harga")}>Harga</button>
          </nav>
          <div className="header-actions">
            <button className="login-link" onClick={() => onOpenAuth("login")}>
              Masuk
            </button>
            <Button icon="arrow" onClick={() => onOpenAuth("register")}>
              Mulai gratis
            </Button>
            <button
              className="icon-btn mobile-toggle"
              aria-label="Buka menu"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <Icon name={mobileOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-badge">
                <span />
                <span>KREATIVITASMU, NAIK KELAS.</span>
                <Icon name="spark" size={14} />
              </div>
              <h1>
                Produk hebat
                <br />
                layak tampil
                <br />
                <span>lebih menarik.</span>
                <svg className="headline-swoosh" viewBox="0 0 340 20" fill="none">
                  <path
                    d="M3 13C94 1 230 0 335 10M19 19C105 10 229 5 305 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </h1>
              <p>
                Ubah foto produk sederhana menjadi konten
                <br className="desktop-break" /> pemasaran profesional dengan bantuan AI.
                <br className="desktop-break" /> Satu studio. Tak terbatas kemungkinan.
              </p>
              <div className="hero-buttons">
                <Button icon="arrow" onClick={() => onOpenAuth("register")}>
                  Mulai berkarya gratis
                </Button>
                <button className="watch-button" onClick={() => scroll("cara-kerja")}>
                  <span className="play-circle">▷</span>Lihat cara kerjanya
                </button>
              </div>
              <div className="hero-proof">
                <div className="avatar-stack">
                  <img src="https://i.pravatar.cc/80?img=47" alt="" />
                  <img src="https://i.pravatar.cc/80?img=12" alt="" />
                  <img src="https://i.pravatar.cc/80?img=44" alt="" />
                  <span>+2k</span>
                </div>
                <div>
                  <div className="rating-stars">★★★★★</div>
                  <small>
                    Ruang tumbuh para pemilik usaha <span className="demo-inline">· ilustrasi</span>
                  </small>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="visual-topline">
                <span>BUKAN SEKADAR PRODUK. INI CERITAMU.</span>
                <span>01 / 03</span>
              </div>
              <div className="hero-image-wrap">
                <img
                  className="hero-image"
                  src={hero}
                  alt="Fotografi premium serum dan krim Rona di atas batu alami dengan cahaya matahari hangat"
                />
                <div className="image-grain" />
                <div className="image-caption">
                  <span>RONA BOTANICALS</span>
                  <span>Skincare, with a little soul.</span>
                </div>
                <div className="ai-image-tag">
                  <Icon name="spark" size={14} />
                  Dibuat dengan sentuhan AI
                </div>
              </div>
              <div className="floating-before">
                <div className="before-photo">
                  <img src={hero} alt="Contoh foto produk sebelum diedit" />
                </div>
                <span>Foto awal</span>
                <svg viewBox="0 0 90 50" className="curved-arrow">
                  <path
                    d="M4 7C44-7 23 43 78 27M67 21l13 5-9 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="floating-result">
                <span className="result-check">
                  <Icon name="check" size={16} />
                </span>
                <div>
                  <strong>Produk sama. Kesan berbeda.</strong>
                  <small>Dari biasa, jadi luar biasa.</small>
                </div>
                <Icon name="spark" size={23} />
              </div>
              <div className="visual-bottomline">
                <span>FOTO PRODUK, VERSI TERBAIKNYA.</span>
                <div>
                  <i className="active" />
                  <i />
                  <i />
                </div>
                <span>SCROLL TO EXPLORE ↓</span>
              </div>
            </div>
          </div>
          <div className="container hero-trust">
            <span>
              DIBUAT UNTUK MIMPI BESAR
              <br />
              <strong>USAHA LOKAL INDONESIA</strong>
            </span>
            <div>
              <Icon name="check" size={16} />
              Tanpa keahlian desain
            </div>
            <div>
              <Icon name="check" size={16} />
              Siap dalam hitungan menit
            </div>
            <div>
              <Icon name="check" size={16} />
              Ramah di kantong UMKM
            </div>
            <div className="made-in">
              <span className="indonesia-flag" />
              Dari Indonesia, untuk Indonesia.
            </div>
          </div>
        </section>

        <section className="feature-section section-pad" id="fitur">
          <div className="container">
            <div className="section-heading-row">
              <SectionTitle
                eyebrow="SATU STUDIO, BANYAK KEMUNGKINAN"
                title={
                  <>
                    Kamu urus produknya.
                    <br />
                    Kami bantu ceritanya.
                  </>
                }
              />
              <p>
                Ide bagus layak dieksekusi dengan bagus.
                <br />
                Kenalan dengan tim kreatif barumu, yang selalu
                <br className="desktop-break" /> siap kapan pun kamu butuh.
              </p>
            </div>
            <div className="feature-grid">
              <button className="feature-card" onClick={() => go("photo")}>
                <div className="feature-art photo-art">
                  <img src={images.skincare} alt="Produk skincare dalam tata cahaya studio" />
                  <span className="mini-pill">
                    <Icon name="spark" size={13} />
                    Studio-quality, effortlessly.
                  </span>
                  <div className="art-icon">
                    <Icon name="image" size={22} />
                  </div>
                </div>
                <div className="feature-description">
                  <span>01 — PRODUCT PHOTOGRAPHY</span>
                  <h3>
                    Foto biasa.
                    <br />
                    Potensi luar biasa.
                    <Icon name="arrow" />
                  </h3>
                  <p>
                    Background baru, pencahayaan sempurna.
                    <br />
                    Bikin produkmu jadi pusat perhatian.
                  </p>
                  <strong>
                    Jelajahi Studio Foto <Icon name="arrow" size={15} />
                  </strong>
                </div>
              </button>
              <button className="feature-card" onClick={() => go("copy")}>
                <div className="feature-art copy-art">
                  <div className="copy-mock">
                    <span>
                      <Icon name="spark" size={14} />
                      CAPTION INSTAGRAM
                    </span>
                    <p>
                      Bukan sekadar merawat kulit.
                      <br />
                      Ini tentang merayakan
                      <br />
                      <em>dirimu, apa adanya.</em>
                    </p>
                    <small>#RawatDiri #CantikAlami #ProdukLokal</small>
                    <div>
                      <span className="mock-cursor" />
                      Kata yang tepat. Dampak yang hebat.
                    </div>
                  </div>
                  <div className="art-icon">
                    <Icon name="pen" size={22} />
                  </div>
                </div>
                <div className="feature-description">
                  <span>02 — AI COPYWRITING</span>
                  <h3>
                    Kata-kata yang
                    <br />
                    bikin jatuh hati.
                    <Icon name="arrow" />
                  </h3>
                  <p>
                    Dari caption sampai deskripsi produk.
                    <br />
                    Temukan suara terbaik untuk brand-mu.
                  </p>
                  <strong>
                    Jelajahi Copywriting <Icon name="arrow" size={15} />
                  </strong>
                </div>
              </button>
              <button className="feature-card" onClick={() => go("design")}>
                <div className="feature-art design-art">
                  <div className="promo-mini">
                    <span>RONA BOTANICALS</span>
                    <h4>
                      Good things.
                      <br />
                      <em>Better skin.</em>
                    </h4>
                    <img src={hero} alt="Contoh desain promosi skincare Rona" />
                    <div>
                      SELF-CARE STARTS HERE <Icon name="arrow" size={13} />
                    </div>
                  </div>
                  <div className="art-icon">
                    <Icon name="layout" size={22} />
                  </div>
                </div>
                <div className="feature-description">
                  <span>03 — PROMOTIONAL DESIGN</span>
                  <h3>
                    Desain memikat.
                    <br />
                    Jualan meningkat.
                    <Icon name="arrow" />
                  </h3>
                  <p>
                    Materi promosi yang seunik usahamu.
                    <br />
                    Pilih template, personalisasi, dan bagikan.
                  </p>
                  <strong>
                    Jelajahi Desain Promosi <Icon name="arrow" size={15} />
                  </strong>
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="transformation-section section-pad">
          <div className="container transformation-grid">
            <div className="comparison-showcase">
              <div className="compare-after">
                <img src={hero} alt="Foto produk setelah pengolahan studio" />
              </div>
              <div
                className="compare-before"
                style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }}
              >
                <img src={hero} alt="Simulasi foto sebelum pengolahan" />
                <span>SEBELUM</span>
              </div>
              <span className="after-label">SESUDAH</span>
              <div className="compare-line" style={{ left: `${compare}%` }}>
                <span>‹ ›</span>
              </div>
              <input
                aria-label="Geser perbandingan sebelum dan sesudah"
                type="range"
                min="5"
                max="95"
                value={compare}
                onChange={(e) => setCompare(Number(e.target.value))}
              />
              <span className="comparison-note">Geser untuk lihat perbedaannya</span>
            </div>
            <div className="transformation-copy">
              <SectionTitle
                eyebrow="PRODUKMU, DALAM CAHAYA BARU"
                title={
                  <>
                    Beda tampilan.
                    <br />
                    Beda kesempatan.
                  </>
                }
                description="Tidak perlu studio mahal atau kamera profesional. Mulai dari foto yang kamu punya, ciptakan kesan pertama yang tak terlupakan."
              />
              <ul className="check-list">
                <li>
                  <Icon name="check" />
                  Background profesional dalam satu klik
                </li>
                <li>
                  <Icon name="check" />
                  Pencahayaan yang bikin detail berbicara
                </li>
                <li>
                  <Icon name="check" />
                  Tetap autentik. Tetap produkmu.
                </li>
              </ul>
              <Button icon="arrow" onClick={() => go("photo")}>
                Coba foto produkmu
              </Button>
              <small className="fine-print">Visual perbandingan adalah simulasi untuk demo.</small>
            </div>
          </div>
        </section>

        <section className="how-section section-pad" id="cara-kerja">
          <div className="container">
            <SectionTitle
              eyebrow="DARI IDE, JADI NYATA"
              title="Sesimpel satu, dua, jadi."
              description="Lebih sedikit proses. Lebih banyak waktu untuk mengembangkan usahamu."
            />
            <div className="steps">
              <div>
                <span className="step-number">01</span>
                <Icon name="upload" size={30} />
                <h3>Bawa produkmu</h3>
                <p>
                  Unggah foto produk atau ceritakan
                  <br />
                  apa yang ingin kamu promosikan.
                </p>
              </div>
              <div>
                <span className="step-number">02</span>
                <Icon name="wand" size={30} />
                <h3>Tambahkan sentuhanmu</h3>
                <p>
                  Pilih gaya, warna, dan suasana.
                  <br />
                  Biarkan AI bantu mewujudkannya.
                </p>
              </div>
              <div>
                <span className="step-number">03</span>
                <Icon name="external" size={30} />
                <h3>Siap mencuri perhatian</h3>
                <p>
                  Unduh, bagikan, dan biarkan
                  <br />
                  karyamu bekerja untuk bisnismu.
                </p>
              </div>
            </div>
            <Button icon="arrow" onClick={() => go("workspace")}>
              Yuk, buat karya pertamamu
            </Button>
          </div>
        </section>

        <section className="inspiration-section section-pad" id="inspirasi">
          <div className="container">
            <div className="section-heading-row">
              <SectionTitle
                eyebrow="KEMUNGKINANNYA TAK TERBATAS"
                title={
                  <>
                    Usaha lokal.
                    <br />
                    Tampilan kelas dunia.
                  </>
                }
              />
              <Button variant="secondary" icon="arrow" onClick={() => go("catalog")}>
                Lihat inspirasi lainnya
              </Button>
            </div>
            <div className="inspiration-grid">
              <button className="inspiration-item inspiration-big" onClick={() => go("photo")}>
                <img src={hero} alt="Fotografi produk brand Rona Botanicals" />
                <div>
                  <span>BEAUTY & SELF-CARE</span>
                  <h3>Natural looks good on you.</h3>
                  <span>
                    Rona Botanicals <Icon name="arrow" />
                  </span>
                </div>
              </button>
              <button className="inspiration-item" onClick={() => go("design")}>
                <img src={images.coffee} alt="Fotografi biji kopi premium lokal" />
                <div>
                  <span>FOOD & BEVERAGE</span>
                  <h3>Awal yang hangat.</h3>
                  <span>
                    Kopi Pagi <Icon name="arrow" />
                  </span>
                </div>
              </button>
              <button className="inspiration-item" onClick={() => go("catalog")}>
                <img src={images.bag} alt="Tas kanvas buatan lokal" />
                <div>
                  <span>LOCAL LIFESTYLE</span>
                  <h3>Dibuat untuk harimu.</h3>
                  <span>
                    Ruang Goods <Icon name="arrow" />
                  </span>
                </div>
              </button>
            </div>
            <p className="section-footnote">
              Contoh visual dan brand untuk inspirasi. Dibuat dengan sentuhan kreatif AI.
            </p>
          </div>
        </section>

        <section className="pricing-section section-pad" id="harga">
          <div className="container">
            <SectionTitle
              eyebrow="INVESTASI KECIL, DAMPAK BESAR"
              title="Ada ruang untuk setiap mimpi."
              description="Mulai dari yang kamu butuhkan. Tumbuh sesuai perjalanan usahamu."
            />
            <div className="billing-switch">
              <button className={!annual ? "active" : ""} onClick={() => setAnnual(false)}>
                Bulanan
              </button>
              <button className={annual ? "active" : ""} onClick={() => setAnnual(true)}>
                Tahunan <span>Hemat 20%</span>
              </button>
            </div>
            <div className="pricing-grid">
              {[
                {
                  name: "Pemula",
                  price: "0",
                  desc: "Untuk ide yang baru mulai tumbuh.",
                  items: [
                    "10 kredit AI per bulan",
                    "Akses semua studio kreatif",
                    "Template dasar pilihan",
                    "Ekspor kualitas standar",
                  ],
                },
                {
                  name: "Kreator",
                  price: annual ? "79.000" : "99.000",
                  desc: "Untuk usaha yang siap naik kelas.",
                  items: [
                    "100 kredit AI per bulan",
                    "Semua template premium",
                    "Ekspor HD tanpa watermark",
                    "Katalog digital personal",
                    "Simpan identitas brand",
                  ],
                },
                {
                  name: "Bisnis",
                  price: annual ? "199.000" : "249.000",
                  desc: "Untuk mimpi yang semakin besar.",
                  items: [
                    "350 kredit AI per bulan",
                    "Semua fitur Kreator",
                    "Hingga 3 profil brand",
                    "Prioritas proses AI",
                    "Dukungan prioritas",
                  ],
                },
              ].map((p, i) => (
                <div key={p.name} className={`pricing-card ${i === 1 ? "featured" : ""}`}>
                  {i === 1 && (
                    <span className="popular-label">
                      <Icon name="spark" size={14} />
                      PILIHAN FAVORIT
                    </span>
                  )}
                  <span className="plan-name">{p.name}</span>
                  <p>{p.desc}</p>
                  <div className="plan-price">
                    <sup>Rp</sup>
                    {p.price}
                    <small>/ bulan</small>
                  </div>
                  {annual && i > 0 && (
                    <small className="annual-note">
                      Ditagih tahunan · Rp{i === 1 ? "948.000" : "2.388.000"}/tahun
                    </small>
                  )}
                  <Button
                    variant={i === 1 ? "orange" : "secondary"}
                    icon="arrow"
                    onClick={() => (i === 0 ? go("workspace") : choosePlan(p.name))}
                  >
                    {i === 0 ? "Mulai gratis" : `Pilih ${p.name}`}
                  </Button>
                  <ul className="check-list">
                    {p.items.map((t) => (
                      <li key={t}>
                        <Icon name="check" size={16} />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="section-footnote">
              Harga ilustrasi untuk prototipe. Tidak ada pembayaran yang diproses.
            </p>
          </div>
        </section>

        <section className="testimonial-section section-pad">
          <div className="container testimonial-grid">
            <div>
              <span className="eyebrow">CERITA DARI RUANG KREATIF</span>
              <h2>
                Usaha kecil.
                <br />
                Percaya diri besar.
              </h2>
              <span className="testimonial-demo">TESTIMONI DEMO</span>
            </div>
            <div className="testimonial-quote">
              <div className="rating-stars">★★★★★</div>
              <blockquote>
                “Dulu mikir foto produk bagus itu harus mahal. Sekarang, cukup foto dari HP,
                produkku udah bisa tampil kayak brand besar. Jadi makin semangat jualan!”
              </blockquote>
              <div className="quote-person">
                <img src="https://i.pravatar.cc/100?img=47" alt="Ilustrasi pemilik usaha" />
                <div>
                  <strong>Adinda Nabila</strong>
                  <span>Pemilik Rona Botanicals · Bandung</span>
                </div>
                <span className="quote-symbol">”</span>
              </div>
              <small className="fine-print">
                Cerita dan identitas adalah ilustrasi, bukan ulasan pelanggan nyata.
              </small>
            </div>
          </div>
        </section>

        <section className="faq-section section-pad">
          <div className="container faq-grid">
            <SectionTitle
              eyebrow="MASIH PENASARAN?"
              title={
                <>
                  Pertanyaan bagus.
                  <br />
                  Jawaban sederhana.
                </>
              }
              description="Semua yang perlu kamu tahu sebelum memulai perjalanan kreatifmu."
            />
            <div className="faq-list">
              {faqItems.map(([q, a], i) => (
                <div className={`faq-item ${faq === i ? "expanded" : ""}`} key={q}>
                  <button aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>
                    {q}
                    <Icon name={faq === i ? "close" : "plus"} size={18} />
                  </button>
                  {faq === i && <p>{a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="closing-section">
          <div className="container">
            <span className="eyebrow">SAATNYA PRODUKMU BERSINAR</span>
            <h2>
              Mimpi besarmu.
              <br />
              <span>Mulai dari satu karya.</span>
            </h2>
            <p>Studio Kreatif dalam Genggaman.</p>
            <Button variant="orange" icon="arrow" onClick={() => onOpenAuth("register")}>
              Mulai berkarya gratis
            </Button>
            <small>Tanpa kartu kredit. Tanpa ribet.</small>
            <svg className="closing-flower" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="50"
                  cy="27"
                  rx="9"
                  ry="24"
                  fill="currentColor"
                  transform={`rotate(${i * 45} 50 50)`}
                />
              ))}
            </svg>
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-top">
            <div>
              <Logo onClick={() => go("home")} />
              <p>
                Teknologi untuk kreativitas.
                <br />
                Kreativitas untuk usaha lokal.
              </p>
            </div>
            <div>
              <strong>PRODUK</strong>
              <button onClick={() => go("photo")}>Studio Foto AI</button>
              <button onClick={() => go("copy")}>Copywriting AI</button>
              <button onClick={() => go("design")}>Desain Promosi</button>
              <button onClick={() => go("catalog")}>Katalog Digital</button>
            </div>
            <div>
              <strong>JELAJAHI</strong>
              <button onClick={() => scroll("cara-kerja")}>Cara kerja</button>
              <button onClick={() => scroll("harga")}>Paket & harga</button>
              <button onClick={() => scroll("inspirasi")}>Inspirasi kreatif</button>
            </div>
            <div>
              <strong>MARI TERHUBUNG</strong>
              <a href="mailto:halo@umkmcreative.studio">
                halo@umkmcreative.studio <Icon name="external" size={13} />
              </a>
              <p>
                Dibuat dengan hati,
                <br />
                untuk usaha Indonesia.
              </p>
              <span className="footer-local">
                <span className="indonesia-flag" />
                Bangga tumbuh lokal.
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 UMKM Creative Studio. Seluruh hak cipta dilindungi.</span>
            <span>Prototipe interaktif · Data hanya untuk demo</span>
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              Kembali ke atas ↑
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

function Workspace({
  go,
  credits,
  businessName,
}: {
  go: (p: Page) => void;
  credits: number;
  businessName: string;
}) {
  return (
    <>
      <div className="workspace-greeting">
        <span>
          <span className="greeting-dot" />
          SELAMAT DATANG DI RUANG KREATIFMU
        </span>
        <span>SENIN, 23 FEBRUARI 2026</span>
      </div>
      <PageHeading
        title="Apa yang ingin kamu buat hari ini?"
        description="Hai, Adinda. Ide bagusmu selanjutnya dimulai di sini."
      />
      <div className="workspace-hero">
        <div>
          <span className="eyebrow">SEDIKIT SENTUHAN, BESAR PERUBAHAN.</span>
          <h2>
            Produk lokal.
            <br />
            <em>Pesona maksimal.</em>
          </h2>
          <p>
            Berikan produkmu panggung yang layak.
            <br />
            Mulai dengan satu foto, biarkan kreativitas bekerja.
          </p>
          <Button variant="orange" icon="arrow" onClick={() => go("photo")}>
            Buat foto produk
          </Button>
        </div>
        <img src={hero} alt="Produk Rona Botanicals dalam studio hangat" />
        <span className="workspace-hero-tag">
          <Icon name="spark" size={14} />
          YOUR NEXT BIG THING STARTS HERE
        </span>
      </div>
      <div className="creative-actions">
        {[
          {
            id: "photo" as Page,
            icon: "image" as IconName,
            title: "Studio Foto AI",
            text: "Ubah foto sederhana jadi visual istimewa.",
            color: "peach",
          },
          {
            id: "copy" as Page,
            icon: "pen" as IconName,
            title: "Studio Copywriting",
            text: "Temukan kata yang tepat untuk produkmu.",
            color: "sage",
          },
          {
            id: "design" as Page,
            icon: "layout" as IconName,
            title: "Desain Promosi",
            text: "Buat promosi yang susah dilewatkan.",
            color: "lavender",
          },
        ].map((a) => (
          <button onClick={() => go(a.id)} className="creative-action" key={a.id}>
            <span className={`action-icon ${a.color}`}>
              <Icon name={a.icon} size={25} />
            </span>
            <div>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
            </div>
            <Icon name="arrow" size={20} />
          </button>
        ))}
      </div>
      <div className="workspace-lower">
        <section>
          <div className="subheading">
            <h2>Lanjutkan ceritamu</h2>
            <button onClick={() => go("history")}>
              Semua proyek <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="recent-grid">
            {[
              {
                name: "Rona — Botanical Series",
                image: hero,
                type: "Foto produk",
                page: "photo" as Page,
              },
              {
                name: "Kopi pagi, cerita baru",
                image: images.coffee,
                type: "Desain promosi",
                page: "design" as Page,
              },
              {
                name: "Cerita di setiap tetes",
                image: images.skincare,
                type: "Copywriting",
                page: "copy" as Page,
              },
            ].map((p, i) => (
              <button className="project-card" onClick={() => go(p.page)} key={p.name}>
                <div className="project-thumbnail">
                  <img src={p.image} alt={p.name} />
                  <span>{p.type}</span>
                </div>
                <h3>{p.name}</h3>
                <span>
                  {i === 0 ? "Hari ini" : "22 Feb 2026"}
                  <Icon name="arrow" size={16} />
                </span>
              </button>
            ))}
          </div>
          <div className="recommendation">
            <span className="action-icon sage">
              <Icon name="spark" size={23} />
            </span>
            <div>
              <span>TIPS KREATIF HARI INI</span>
              <h3>Cerita di balik produk adalah kekuatanmu.</h3>
              <p>Coba ceritakan bahan lokal atau proses handmade di caption berikutnya.</p>
            </div>
            <button
              className="icon-btn"
              onClick={() => go("copy")}
              aria-label="Buka studio copywriting"
            >
              <Icon name="arrow" />
            </button>
          </div>
        </section>
        <aside className="workspace-info">
          <span className="eyebrow">BRAND-MU, SELALU SIAP.</span>
          <div className="brand-profile-icon">r.</div>
          <h3>{businessName}</h3>
          <p>Natural care. Thoughtfully made.</p>
          <div className="brand-swatches">
            <i style={{ background: "#7C9A83" }} />
            <i style={{ background: "#F8F5EF" }} />
            <i style={{ background: "#182B3A" }} />
            <i style={{ background: "#D8AC87" }} />
          </div>
          <button onClick={() => go("settings")}>
            Atur identitas brand <Icon name="arrow" size={15} />
          </button>
          <div className="workspace-credit">
            <Icon name="spark" size={18} />
            <strong>{credits}</strong>
            <span>kredit untuk ide barumu</span>
          </div>
        </aside>
      </div>
    </>
  );
}

function PhotoStudio({
  uploadedImage,
  setUploadedImage,
  notify,
  onExport,
  onSave,
  useCredits,
}: {
  uploadedImage: string | null;
  setUploadedImage: (v: string) => void;
  notify: (m: string) => void;
  onExport: () => void;
  onSave: () => void;
  useCredits: () => void;
}) {
  const [tab, setTab] = useState("Background");
  const [preset, setPreset] = useState("Minimalist studio");
  const [customBgColor, setCustomBgColor] = useState("#F8F5EF");
  const [light, setLight] = useState(100);
  const [compare, setCompare] = useState(false);
  const [position, setPosition] = useState(50);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [aiProvider, setAiProvider] = useState("AI Studio Canvas Engine");
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Pilih file gambar JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Ukuran maksimal gambar adalah 10 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedImage(reader.result as string);
    };
    reader.readAsDataURL(file);

    try {
      notify("Mengunggah foto produk ke server studio…");
      const res = await api.ai.uploadImage(file);
      if (res && res.imageUrl) {
        setUploadedImage(res.imageUrl);
      }
      notify("Foto berhasil diunggah dan disimpan ke server.");
    } catch {
      notify("Foto siap diproses dalam studio.");
    }
  };

  const [analyzingVision, setAnalyzingVision] = useState(false);

  const analyzeProduct = async () => {
    if (!uploadedImage) {
      notify("Unggah foto produk terlebih dahulu.");
      return;
    }
    setAnalyzingVision(true);
    try {
      notify("Menganalisis visual produk dengan Vision AI…");
      const res = await api.ai.analyzeVision({ imageUrl: uploadedImage });
      if (res?.data) {
        notify(`Vision AI: Terdeteksi ${res.data.visibleProductType || res.data.likelyCategory || "Produk UMKM"}`);
        if (res.data.suggestedPhotographyStyle) {
          const matched = photoPresets.find((p) =>
            res.data.suggestedPhotographyStyle.toLowerCase().includes(p.toLowerCase())
          );
          if (matched) setPreset(matched);
        }
      }
    } catch (err: any) {
      notify(err.message || "Gagal menganalisis visual produk.");
    } finally {
      setAnalyzingVision(false);
    }
  };

  const generate = async () => {
    setBusy(true);
    try {
      const res = await api.ai.processImage({
        imageUrl: uploadedImage || hero,
        action: removed ? "remove_background" : "all",
        preset,
        customColor: preset === "Custom solid color" ? customBgColor : undefined,
        lighting: light,
      });
      if (res?.data?.processedUrl) {
        setUploadedImage(res.data.processedUrl);
      }
      setAiProvider(res.data.provider);
      useCredits();
      notify(`Visual foto produk berhasil diproses (${res.data.provider})!`);
    } catch (err: any) {
      notify(err.message || "Gagal memproses visual foto AI.");
    } finally {
      setBusy(false);
    }
  };

  const styleFilter = `${preset === "Minimalist studio"
      ? "contrast(105%) saturate(102%)"
      : preset === "Natural environment"
        ? "hue-rotate(15deg) saturate(115%) contrast(102%)"
        : preset === "Premium product photography"
          ? "contrast(115%) saturate(110%)"
          : preset === "Food photography"
            ? "saturate(125%) contrast(110%) brightness(105%)"
            : preset === "Fashion product background"
              ? "contrast(108%) saturate(105%) sepia(8%)"
              : ""
    } brightness(${light}%)`;

  const photoPresets = [
    "Minimalist studio",
    "Natural environment",
    "Premium product photography",
    "Food photography",
    "Fashion product background",
    "Custom solid color",
  ];
  return (
    <>
      <PageHeading
        eyebrow="PRODUCT PHOTOGRAPHY"
        title="Studio Foto AI"
        description="Satu foto sederhana. Banyak kemungkinan luar biasa."
        actions={
          <>
            <Button variant="secondary" onClick={onSave}>
              Simpan proyek
            </Button>
            <Button icon="download" onClick={onExport}>
              Ekspor foto
            </Button>
          </>
        }
      />
      <div className="studio-layout">
        <aside className="editor-panel">
          <div className="panel-heading">
            <h3>Sentuhan kreatifmu</h3>
            <Icon name="spark" size={18} />
          </div>
          <div
            className={`upload-zone ${dragging ? "dragging" : ""}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e: DragEvent) => {
              e.preventDefault();
              setDragging(false);
              upload(e.dataTransfer.files[0]);
            }}
          >
            <Icon name="upload" size={24} />
            <strong>{uploadedImage ? "Ganti foto produk" : "Unggah foto produkmu"}</strong>
            <span>Klik atau tarik foto ke sini</span>
            <small>JPG, PNG, WebP · Maks. 10 MB</small>
            <input
              hidden
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </div>
          <div className="editor-tabs">
            {["Background", "Pencahayaan"].map((t) => (
              <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          {tab === "Background" ? (
            <>
              <button
                className={`remove-bg ${removed ? "selected" : ""}`}
                onClick={() => {
                  setRemoved(!removed);
                  notify(
                    !removed
                      ? "Visual background transparan aktif via engine AI."
                      : "Background asli dipulihkan.",
                  );
                }}
              >
                <Icon name="wand" size={17} />
                {removed ? "Pulihkan background" : "Hapus background"}
                <span>AI</span>
              </button>
              <div className="field-label">
                Pilih suasana latar <span>6 preset</span>
              </div>
              <div className="preset-grid">
                {photoPresets.map((p, i) => (
                  <button
                    className={`preset ${preset === p ? "selected" : ""}`}
                    key={p}
                    onClick={() => setPreset(p)}
                  >
                    <span className={`preset-thumb preset-${i}`}>
                      <img src={hero} alt="" />
                      {preset === p && (
                        <i>
                          <Icon name="check" size={12} />
                        </i>
                      )}
                    </span>
                    <small style={{ fontSize: "11px", lineHeight: 1.2 }}>{p}</small>
                  </button>
                ))}
              </div>
              {preset === "Custom solid color" && (
                <Field label="Warna Latar Belakang Kustom">
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                      type="color"
                      value={customBgColor}
                      onChange={(e) => setCustomBgColor(e.target.value)}
                      style={{ width: "42px", height: "36px", padding: 0 }}
                    />
                    <span style={{ fontSize: "12px", fontWeight: 600 }}>{customBgColor}</span>
                  </div>
                </Field>
              )}
              <Field label="Tambahkan detail gaya (opsional)">
                <textarea
                  rows={3}
                  placeholder="Contoh: bayangan daun, alas batu alami, nuansa hangat…"
                />
              </Field>
            </>
          ) : (
            <div className="lighting-controls">
              <span className="action-icon peach">
                <Icon name="sun" size={26} />
              </span>
              <h3>Cahaya yang tepat, selalu.</h3>
              <p>Atur kecerahan untuk menonjolkan karakter produkmu.</p>
              <Field label={`Kecerahan · ${light}%`}>
                <input
                  type="range"
                  min="60"
                  max="140"
                  value={light}
                  onChange={(e) => setLight(Number(e.target.value))}
                />
              </Field>
              <Button variant="secondary" onClick={() => setLight(112)}>
                Optimalkan otomatis
              </Button>
            </div>
          )}
          <div className="generate-bottom">
            <Button icon={busy ? "refresh" : "spark"} disabled={busy} onClick={generate}>
              {busy ? "Meracik visualmu…" : "Terapkan gaya AI"}
            </Button>
            <Button
              variant="secondary"
              icon={analyzingVision ? "refresh" : "eye"}
              disabled={analyzingVision || !uploadedImage}
              onClick={analyzeProduct}
            >
              {analyzingVision ? "Menganalisis…" : "Analisis Vision AI"}
            </Button>
            <span>
              <Icon name="spark" size={12} />
              {aiProvider ? `Mesin: ${aiProvider}` : "2 kredit · AI Studio Processing"}
            </span>
          </div>
        </aside>
        <div className="canvas-area">
          <div className="canvas-toolbar">
            <span>
              <span className="status-dot" />
              {uploadedImage ? "Foto produkmu" : "Rona — Botanical Series"}
            </span>
            <button
              className={compare ? "canvas-toggle active" : "canvas-toggle"}
              onClick={() => setCompare(!compare)}
            >
              <Icon name="eye" size={16} />
              Bandingkan
            </button>
          </div>
          <div className={`photo-canvas ${removed ? "checkerboard" : ""}`}>
            <div className="photo-stage">
              <img
                style={{ filter: styleFilter, opacity: removed ? 0.78 : 1 }}
                src={uploadedImage || hero}
                alt="Pratinjau foto produk yang sedang diedit"
              />
              {compare && (
                <>
                  <div
                    className="photo-before-overlay"
                    style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
                  >
                    <img src={uploadedImage || hero} alt="Sebelum pengeditan" />
                  </div>
                  <span className="canvas-before-label">SEBELUM</span>
                  <span className="canvas-after-label">SESUDAH</span>
                  <div className="compare-line" style={{ left: `${position}%` }}>
                    <span>‹ ›</span>
                  </div>
                  <input
                    className="photo-comparison-range"
                    aria-label="Posisi perbandingan foto"
                    type="range"
                    value={position}
                    min={5}
                    max={95}
                    onChange={(e) => setPosition(Number(e.target.value))}
                  />
                </>
              )}
              {busy && (
                <div className="generating-overlay">
                  <Icon name="spark" size={36} />
                  <span>Memberi sedikit keajaiban…</span>
                </div>
              )}
            </div>
          </div>
          <div className="canvas-footer">
            <span>
              <Icon name="image" size={15} />
              {uploadedImage ? "Foto unggahan" : "Foto contoh"} · {preset}
            </span>
            <span>
              100%<span className="canvas-divider">|</span>1080 × 1080 px
            </span>
          </div>
          <div className="editor-tip">
            <Icon name="spark" size={18} />
            <p>
              <strong>Tip studio:</strong> Gunakan foto produk dengan pencahayaan merata untuk hasil
              terbaik. Semua perubahan di sini adalah pratinjau demo.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

const starterResults = [
  {
    title: "Caption",
    text: "Kulit sehat dimulai dari hal sederhana.\n\nKenalan dengan Rona Botanical Serum — kebaikan bahan alami yang menemani ritual merawat dirimu, setiap hari.\n\nRingan di kulit, bermakna untuk dirimu. Karena kamu layak mendapatkan yang terbaik.",
  },
  { title: "Headline", text: "Kebaikan alam. Untuk kulit yang kamu cintai." },
  {
    title: "Deskripsi produk",
    text: "Rona Botanical Serum adalah serum harian dengan ekstrak botanikal pilihan. Teksturnya ringan dan mudah meresap, membantu menjaga kelembapan alami kulit tanpa rasa lengket. Diracik dengan perhatian, untuk ritual perawatan yang lebih bermakna.",
  },
  {
    title: "Call to Action",
    text: "Mulai ritual baikmu hari ini. Temukan Rona Botanical Serum di link bio.",
  },
  {
    title: "Hashtags",
    text: "#RonaBotanicals #RawatDiri #SkincareLokal #CantikAlami #ProdukLokalIndonesia #SelfCareEveryday",
  },
];

function CopyStudio({
  businessName,
  notify,
  copyText,
  onSave,
  useCredits,
}: {
  businessName: string;
  notify: (m: string) => void;
  copyText: (t: string) => void;
  onSave: (n: string) => void;
  useCredits: () => void;
}) {
  const [product, setProduct] = useState("Rona Botanical Serum");
  const [details, setDetails] = useState(
    "Serum wajah berbahan alami, tekstur ringan, melembapkan tanpa rasa lengket. Dibuat dengan ekstrak botanikal pilihan.",
  );
  const [tone, setTone] = useState("Hangat & ramah");
  const [platform, setPlatform] = useState("Instagram");
  const [audience, setAudience] = useState("Perempuan 20–35 tahun");
  const [objective, setObjective] = useState("Mengenalkan produk");
  const [results, setResults] = useState(starterResults);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(1);
  const generate = async () => {
    if (!product.trim() || !details.trim()) {
      notify("Isi nama dan deskripsi produk terlebih dahulu.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.ai.generateCopywriting({
        productName: product,
        productDescription: details,
        targetAudience: audience,
        marketingObjective: objective,
        platform,
        tone,
      });
      setVersion((v) => v + 1);
      setResults(res.data.results);
      useCredits();
      notify(
        res.data.isAiDemoMode
          ? "Draf AI Engine siap! Sesuaikan dengan suara brand-mu."
          : "Konten AI siap! Lihat hasilnya di panel kanan.",
      );
    } catch (err: any) {
      notify(err.message || "Gagal menghasilkan copywriting. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="WORDS THAT WORK"
        title="Studio Copywriting"
        description="Bukan sekadar kata-kata. Ini awal percakapan dengan pelangganmu."
        actions={
          <Button
            variant="secondary"
            icon="folder"
            onClick={() => onSave(`${product} — Copywriting`)}
          >
            Simpan semua
          </Button>
        }
      />
      <div className="copy-layout">
        <aside className="copy-form editor-panel">
          <div className="panel-heading">
            <h3>Ceritakan produkmu</h3>
            <Icon name="pen" size={18} />
          </div>
          <div className="panel-form">
            <Field label="Nama produk">
              <input
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="Apa nama produkmu?"
              />
            </Field>
            <Field label="Apa yang membuatnya istimewa?">
              <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
            </Field>
            <Field label="Target audiens">
              <select value={audience} onChange={(e) => setAudience(e.target.value)}>
                <option>Perempuan 20–35 tahun</option>
                <option>Profesional muda</option>
                <option>Keluarga Indonesia</option>
                <option>Pecinta produk lokal</option>
                <option>Semua kalangan</option>
              </select>
            </Field>
            <Field label="Platform">
              <div className="platform-options">
                {["Instagram", "TikTok", "WhatsApp", "Marketplace"].map((p) => (
                  <button
                    className={platform === p ? "selected" : ""}
                    key={p}
                    onClick={() => setPlatform(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Gaya bahasa">
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                <option>Hangat & ramah</option>
                <option>Profesional</option>
                <option>Playful & ceria</option>
              </select>
            </Field>
            <Field label="Tujuan pemasaran">
              <select value={objective} onChange={(e) => setObjective(e.target.value)}>
                <option>Mengenalkan produk</option>
                <option>Meningkatkan penjualan</option>
                <option>Membangun komunitas</option>
              </select>
            </Field>
          </div>
          <div className="generate-bottom">
            <Button icon="spark" disabled={busy} onClick={generate}>
              {busy ? "Merangkai kata…" : "Buat keajaiban kata"}
            </Button>
            <span>1 kredit AI · Studio Copywriting</span>
          </div>
        </aside>
        <section className={`copy-results ${busy ? "is-generating" : ""}`}>
          <div className="subheading">
            <div>
              <h2>Kata-kata untuk ceritamu.</h2>
              <p>
                {platform} · {tone} · Versi {version}
              </p>
            </div>
            <button onClick={generate} disabled={busy}>
              <Icon name="refresh" size={16} />
              Buat ulang
            </button>
          </div>
          <div className="copy-demo-label">
            <Icon name="spark" size={15} />
            Draf contoh interaktif · Klik teks untuk mengedit
          </div>
          {results.map((r, i) => (
            <article className="result-block" key={r.title}>
              <div className="result-block-head">
                <span>
                  <i>{String(i + 1).padStart(2, "0")}</i>
                  {r.title}
                </span>
                <div>
                  <button aria-label={`Salin ${r.title}`} onClick={() => copyText(r.text)}>
                    <Icon name="copy" size={16} />
                  </button>
                  <button
                    aria-label={`Simpan ${r.title}`}
                    onClick={() => onSave(`${product} — ${r.title}`)}
                  >
                    <Icon name="folder" size={16} />
                  </button>
                </div>
              </div>
              <textarea
                aria-label={`Edit ${r.title}`}
                value={r.text}
                rows={i === 0 ? 6 : i === 2 ? 4 : 2}
                onChange={(e) =>
                  setResults((prev) =>
                    prev.map((x, n) => (n === i ? { ...x, text: e.target.value } : x)),
                  )
                }
              />
            </article>
          ))}
          <Button
            variant="secondary"
            icon="copy"
            onClick={() => copyText(results.map((r) => `${r.title}\n${r.text}`).join("\n\n"))}
          >
            Salin semua hasil
          </Button>
        </section>
      </div>
    </>
  );
}

function DesignStudio({
  onExport,
  onSave,
  brandColor,
  setBrandColor,
  notify,
}: {
  onExport: () => void;
  onSave: () => void;
  brandColor: string;
  setBrandColor: (s: string) => void;
  notify?: (m: string) => void;
}) {
  const [template, setTemplate] = useState(0);
  const [tab, setTab] = useState("Template");
  const [headline, setHeadline] = useState("Alami.\nUntuk dirimu.");
  const [subline, setSubline] = useState("Ritual sederhana. Kebaikan yang terasa.");
  const [brand, setBrand] = useState("RONA BOTANICALS");
  const [size, setSize] = useState("Instagram Post");
  const [showGuides, setShowGuides] = useState(false);
  const [recommending, setRecommending] = useState(false);

  const askAIDesign = async () => {
    setRecommending(true);
    try {
      const res = await api.ai.recommendDesign({
        businessCategory: "Retail UMKM",
        marketingObjective: "Promosi Penjualan",
        targetPlatform: size,
      });
      if (res?.data) {
        if (res.data.suggestedHeadline) setHeadline(res.data.suggestedHeadline);
        if (res.data.suggestedCta) setSubline(res.data.suggestedCta);
        if (res.data.suggestedColorPalette && res.data.suggestedColorPalette[0]) {
          setBrandColor(res.data.suggestedColorPalette[0]);
        }
        notify?.(`Rekomendasi AI diterapkan: ${res.data.recommendedDesignStyle}!`);
      }
    } catch (err: any) {
      notify?.(err.message || "Gagal meminta rekomendasi desain.");
    } finally {
      setRecommending(false);
    }
  };

  const templates = ["Botanical Story", "The Good Things", "Fresh Arrivals", "Weekend Treat"];
  return (
    <>
      <PageHeading
        eyebrow="MAKE AN IMPRESSION"
        title="Desain Promosi"
        description="Desain yang punya karakter. Seperti usahamu."
        actions={
          <>
            <Button
              variant="secondary"
              icon={recommending ? "refresh" : "spark"}
              disabled={recommending}
              onClick={askAIDesign}
            >
              {recommending ? "Merumuskan…" : "Rekomendasi AI"}
            </Button>
            <Button variant="secondary" onClick={onSave}>
              Simpan proyek
            </Button>
            <Button icon="download" onClick={onExport}>
              Ekspor desain
            </Button>
          </>
        }
      />
      <div className="studio-layout design-layout">
        <aside className="editor-panel">
          <div className="editor-tabs three-tabs">
            {["Template", "Teks", "Brand"].map((t) => (
              <button className={tab === t ? "active" : ""} key={t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="panel-form">
            {tab === "Template" ? (
              <>
                <Field label="Ukuran desain">
                  <select value={size} onChange={(e) => setSize(e.target.value)}>
                    <option>Instagram Post</option>
                    <option>Instagram Story</option>
                    <option>Facebook Post</option>
                  </select>
                </Field>
                <span className="field-label">Pilih titik awalmu</span>
                <div className="template-grid">
                  {templates.map((t, i) => (
                    <button
                      key={t}
                      className={`template-option ${template === i ? "selected" : ""}`}
                      onClick={() => {
                        setTemplate(i);
                        setHeadline(
                          i === 0
                            ? "Alami.\nUntuk dirimu."
                            : i === 1
                              ? "Good things.\nBetter skin."
                              : i === 2
                                ? "Halo,\nkebaikan baru."
                                : "Waktu untuk\ndirimu.",
                        );
                      }}
                    >
                      <div className={`template-art template-art-${i}`}>
                        <span>RONA</span>
                        <strong>
                          {
                            [
                              "Alami.\nUntuk dirimu.",
                              "Good things.\nBetter skin.",
                              "Halo,\nkebaikan baru.",
                              "Self-care\nweekend.",
                            ][i]
                          }
                        </strong>
                        <img src={hero} alt={`Template ${t}`} />
                        {template === i && (
                          <i>
                            <Icon name="check" size={13} />
                          </i>
                        )}
                      </div>
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : tab === "Teks" ? (
              <>
                <Field label="Headline utama">
                  <textarea
                    rows={3}
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                </Field>
                <Field label="Deskripsi pendukung">
                  <textarea rows={3} value={subline} onChange={(e) => setSubline(e.target.value)} />
                </Field>
                <Field label="Nama brand">
                  <input value={brand} onChange={(e) => setBrand(e.target.value)} />
                </Field>
                <div className="editor-tip">
                  <Icon name="pen" size={18} />
                  <p>Teks pada kanvas berubah langsung sesuai isianmu.</p>
                </div>
              </>
            ) : (
              <>
                <span className="field-label">Palet identitas brand</span>
                <div className="color-options">
                  {["#7C9A83", "#182B3A", "#BC7151", "#D8AC87", "#675F79", "#252525"].map((c) => (
                    <button
                      key={c}
                      style={{ background: c }}
                      className={brandColor === c ? "selected" : ""}
                      aria-label={`Warna ${c}`}
                      onClick={() => setBrandColor(c)}
                    >
                      {brandColor === c && <Icon name="check" size={17} />}
                    </button>
                  ))}
                </div>
                <Field label="Warna kustom">
                  <div className="color-input">
                    <input
                      aria-label="Pilih warna brand"
                      type="color"
                      value={brandColor}
                      onChange={(e) => setBrandColor(e.target.value)}
                    />
                    <span>{brandColor.toUpperCase()}</span>
                  </div>
                </Field>
                <Field label="Identitas pada desain">
                  <input value={brand} onChange={(e) => setBrand(e.target.value)} />
                </Field>
                <p className="muted">
                  Warna ini juga tersinkronisasi dengan profil brand dalam sesi demo ini.
                </p>
              </>
            )}
          </div>
          <div className="panel-bottom-note">
            <Icon name="check" size={15} />
            Semua perubahan ditampilkan langsung
          </div>
        </aside>
        <div className="canvas-area">
          <div className="canvas-toolbar">
            <span>Untitled — {templates[template]}</span>
            <button
              className={showGuides ? "canvas-toggle active" : "canvas-toggle"}
              onClick={() => setShowGuides(!showGuides)}
            >
              <Icon name="grid" size={16} />
              Garis bantu
            </button>
          </div>
          <div className="design-canvas-container">
            <div
              className={`design-canvas composition-${template} ${size === "Instagram Story" ? "portrait" : size === "Facebook Post" ? "landscape" : ""}`}
              style={{ backgroundColor: brandColor }}
            >
              <span className="design-brand">{brand}</span>
              <div
                className="design-headline"
                onClick={() => setTab("Teks")}
                title="Klik untuk mengedit"
              >
                {headline}
              </div>
              <p className="design-subline">{subline}</p>
              <img src={hero} alt="Foto produk dalam desain promosi" />
              <div className="design-bottom">
                <span>BAHAN ALAMI. DIBUAT DENGAN HATI.</span>
                <span className="design-cta">
                  Temukan kebaikannya <Icon name="arrow" size={14} />
                </span>
              </div>
              {showGuides && (
                <div className="design-guides">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>
          </div>
          <div className="canvas-footer">
            <span>
              {templates[template]}
              <span className="canvas-divider">|</span>
              {size}
            </span>
            <button onClick={() => setTab("Teks")}>
              <Icon name="pen" size={14} />
              Edit teks
            </button>
          </div>
          <div className="editor-tip">
            <Icon name="spark" size={18} />
            <p>
              <strong>Ruang untuk karaktermu.</strong> Klik headline untuk mengedit, atau pilih tab
              Brand untuk mengubah suasana warna.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function Catalog({
  businessName,
  copyText,
  notify,
  catalogSlug,
  onOpenProductModal,
  onViewPublicCatalog,
}: {
  businessName: string;
  copyText: (s: string) => void;
  notify: (m: string) => void;
  catalogSlug: string;
  onOpenProductModal: (p: Product | null) => void;
  onViewPublicCatalog: () => void;
}) {
  const [category, setCategory] = useState("Semua Produk");
  const [query, setQuery] = useState("");
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [catalogData, setCatalogData] = useState<{ slug: string; description: string } | null>(
    null,
  );
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selected, setSelected] = useState<Product | null>(null);
  const [preview, setPreview] = useState(false);
  const [share, setShare] = useState(false);

  useEffect(() => {
    setLoadingProducts(true);
    Promise.all([api.products.list(), api.catalog.getMy()])
      .then(([prodRes, catRes]) => {
        setApiProducts(prodRes.data.products || []);
        setCatalogData(catRes.data.catalog || null);
      })
      .catch(() => {
        // fall back to static demo products when backend unavailable
        setApiProducts(
          products.map((p, i) => {
            const rawPrice = parseInt(p.price.replace(/\D/g, "")) || 0;
            return {
              id: `prod_${i + 1}`,
              user_id: "usr_demo",
              name: p.name,
              description: p.desc,
              price: rawPrice,
              formatted_price: p.price,
              category: p.category,
              status: "ACTIVE" as const,
              image_url: p.image,
              is_featured: 0,
              created_at: new Date().toISOString(),
            };
          })
        );
      })
      .finally(() => setLoadingProducts(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini dari katalog?")) return;
    try {
      await api.products.delete(id);
      setApiProducts((prev) => prev.filter((p) => p.id !== id));
      notify("Produk berhasil dihapus.");
    } catch {
      notify("Gagal menghapus produk.");
    }
  };

  const displayProducts = apiProducts;
  const categories = ["Semua Produk", ...Array.from(new Set(displayProducts.map((p) => p.category || "Lainnya")))];
  const filtered = displayProducts.filter(
    (p) =>
      (category === "Semua Produk" || p.category === category) &&
      (p.name || "").toLowerCase().includes(query.toLowerCase()),
  );

  const formatPrice = (p: Product) =>
    p.price ? `Rp ${p.price.toLocaleString("id-ID")}` : "Harga tidak tersedia";

  const shareUrl = catalogSlug
    ? `${window.location.origin}/#/katalog/${catalogSlug}`
    : null;

  const store = (
    <div className="catalog-store">
      <div className="store-cover">
        <img src={hero} alt={`Koleksi produk ${businessName}`} />
        <div>
          <span>THOUGHTFULLY MADE, LOCALLY LOVED.</span>
          <h2>
            Kebaikan kecil.
            <br />
            Untuk setiap hari.
          </h2>
        </div>
        <span className="store-logo">r.</span>
      </div>
      <div className="store-heading">
        <div>
          <h2>
            {businessName}
            <span className="verified-badge">
              <Icon name="check" size={12} />
            </span>
          </h2>
          <p>{catalogData?.description || "Produk pilihan, dibuat dengan hati. Dari kami, untuk keseharianmu."}</p>
          <span>
            Indonesia <i /> Brand lokal pilihan
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            className="icon-btn"
            title="Tambah produk"
            onClick={() => onOpenProductModal(null)}
            style={{ padding: "6px 12px", borderRadius: 8, background: "#F28C45", color: "#fff", border: "none", cursor: "pointer", fontSize: 13 }}
          >
            + Tambah Produk
          </button>
          <span className="store-note">
            <span className="status-dot" />
            {displayProducts.length} produk
          </span>
        </div>
      </div>
      <div className="catalog-controls">
        <div className="filter-tabs">
          {categories.map((c) => (
            <button
              className={category === c ? "active" : ""}
              onClick={() => setCategory(c)}
              key={c}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="search-field">
          <Icon name="search" size={17} />
          <input
            aria-label="Cari produk"
            placeholder="Cari produk…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {loadingProducts ? (
        <div className="empty-state">
          <Icon name="spark" size={28} />
          <p>Memuat produk…</p>
        </div>
      ) : (
        <div className="catalog-grid">
          {filtered.map((p) => (
            <div key={p.id} style={{ position: "relative" }}>
              <button className="product-card" onClick={() => setSelected(p)}>
                <div className="product-photo">
                  {p.image_url ? (
                    <img
                      src={p.image_url.startsWith("/") ? p.image_url : p.image_url}
                      alt={p.name}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        aspectRatio: "1",
                        background: "#e8e3da",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="image" size={32} />
                    </div>
                  )}
                  <span>
                    Lihat detail <Icon name="arrow" size={16} />
                  </span>
                </div>
                <span className="product-category">{p.category || "Produk"}</span>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <strong>{formatPrice(p)}</strong>
              </button>
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  display: "flex",
                  gap: 4,
                  zIndex: 2,
                }}
              >
                <button
                  className="icon-btn"
                  title="Edit produk"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenProductModal(p);
                  }}
                  style={{ background: "rgba(255,255,255,0.9)", borderRadius: 6, padding: 5 }}
                >
                  <Icon name="pen" size={14} />
                </button>
                <button
                  className="icon-btn"
                  title="Hapus produk"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(p.id);
                  }}
                  style={{ background: "rgba(255,255,255,0.9)", borderRadius: 6, padding: 5 }}
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {!loadingProducts && filtered.length === 0 && (
        <div className="empty-state">
          <Icon name="search" size={30} />
          <h3>{displayProducts.length === 0 ? "Belum ada produk." : "Produk belum ditemukan."}</h3>
          <p>
            {displayProducts.length === 0
              ? "Tambahkan produk pertamamu untuk mengisi katalog."
              : "Coba kata kunci atau kategori lainnya."}
          </p>
          {displayProducts.length === 0 && (
            <Button onClick={() => onOpenProductModal(null)} icon="plus">
              Tambah produk pertama
            </Button>
          )}
        </div>
      )}
      <div className="store-footer">
        <Logo onClick={() => setCategory("Semua Produk")} />
        <span>Curated with care. Powered by UMKM Creative Studio.</span>
      </div>
    </div>
  );
  return (
    <>
      <PageHeading
        eyebrow="YOUR LITTLE CORNER OF THE INTERNET"
        title="Katalog Digital"
        description="Etalase yang menceritakan keunikan produkmu."
        actions={
          <>
            <Button variant="secondary" icon="eye" onClick={() => setPreview(true)}>
              Pratinjau
            </Button>
            <Button icon="external" onClick={onViewPublicCatalog}>
              Lihat katalog publik
            </Button>
            <Button icon="link" onClick={() => setShare(true)}>
              Bagikan
            </Button>
          </>
        }
      />
      {store}
      {preview && (
        <Modal title="Pratinjau katalog publik" wide onClose={() => setPreview(false)}>
          <div className="preview-address">
            <span className="status-dot" />
            {shareUrl || "Aktifkan katalog publik terlebih dahulu"} <span>PRATINJAU</span>
          </div>
          {store}
        </Modal>
      )}
      {share && (
        <Modal title="Bagikan cerita brand-mu" onClose={() => setShare(false)}>
          <div className="plan-modal-icon">
            <Icon name="link" size={30} />
          </div>
          {shareUrl ? (
            <>
              <p className="muted">
                Bagikan link katalog publikmu kepada pelanggan. Mereka dapat melihat semua produkmu
                langsung dari browser.
              </p>
              <div className="share-preview">
                <strong>Link Katalog Publikmu</strong>
                <p style={{ wordBreak: "break-all", fontSize: 13 }}>{shareUrl}</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  className="full-width"
                  icon="copy"
                  onClick={() => {
                    copyText(shareUrl);
                    notify("Link katalog berhasil disalin!");
                  }}
                >
                  Salin link
                </Button>
                <Button
                  className="full-width"
                  variant="secondary"
                  icon="external"
                  onClick={onViewPublicCatalog}
                >
                  Buka katalog
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="muted">
                Salin ringkasan katalog untuk dibagikan melalui WhatsApp atau media sosial.
              </p>
              <div className="share-preview">
                <strong>{businessName} — Katalog Pilihan</strong>
                <p>{displayProducts.slice(0, 5).map((p) => `${p.name} · ${formatPrice(p)}`).join("\n")}</p>
              </div>
              <Button
                className="full-width"
                icon="copy"
                onClick={() => {
                  copyText(
                    `${businessName}\nKatalog Produk\n\n${displayProducts.slice(0, 5).map((p) => `${p.name} — ${formatPrice(p)}\n${p.description}`).join("\n\n")}`,
                  );
                  notify("Ringkasan katalog berhasil disalin!");
                }}
              >
                Salin ringkasan katalog
              </Button>
            </>
          )}
        </Modal>
      )}
      {selected && (
        <Modal title="Dibuat untuk keseharianmu" wide onClose={() => setSelected(null)}>
          <div className="product-detail">
            {selected.image_url ? (
              <img src={selected.image_url} alt={selected.name} />
            ) : (
              <div
                style={{
                  width: 200,
                  height: 200,
                  background: "#e8e3da",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 12,
                }}
              >
                <Icon name="image" size={48} />
              </div>
            )}
            <div>
              <span className="eyebrow">{selected.category || "Produk"}</span>
              <h2>{selected.name}</h2>
              <strong className="detail-price">{formatPrice(selected)}</strong>
              <p>{selected.description}</p>
              <div className="product-qualities">
                <span>
                  <Icon name="check" size={16} />
                  Produk lokal pilihan
                </span>
                <span>
                  <Icon name="check" size={16} />
                  Dibuat dengan penuh perhatian
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  icon="copy"
                  onClick={() => copyText(`${selected.name} — ${formatPrice(selected)}\n${selected.description}`)}
                >
                  Salin info produk
                </Button>
                <Button
                  variant="secondary"
                  icon="pen"
                  onClick={() => {
                    setSelected(null);
                    onOpenProductModal(selected);
                  }}
                >
                  Edit
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

type HistoryProject = { id?: string; name: string; type: string; image?: string; thumbnail_url?: string; date?: string; created_at?: string; status?: string };

function History({
  go,
  savedProjects,
  notify,
  onRefresh,
}: {
  go: (p: Page) => void;
  savedProjects: HistoryProject[];
  notify: (m: string) => void;
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState("Semua proyek");
  const [query, setQuery] = useState("");
  const [view, setView] = useState("grid");
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (proj: HistoryProject, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!proj.id) return;
    if (!confirm(`Hapus proyek "${proj.name}"?`)) return;
    setDeleting(proj.id);
    try {
      await api.projects.delete(proj.id);
      notify("Proyek berhasil dihapus.");
      onRefresh();
    } catch {
      notify("Gagal menghapus proyek.");
    } finally {
      setDeleting(null);
    }
  };

  const demoProjects: HistoryProject[] = [
    { name: "Rona — Botanical Series", type: "Foto Produk", image: hero, date: "23 Feb 2026" },
    { name: "Kopi pagi, cerita baru", type: "Desain Promosi", image: images.coffee, date: "22 Feb 2026" },
    { name: "Cerita di setiap tetes", type: "Copywriting", image: images.skincare, date: "22 Feb 2026" },
    { name: "Everyday Essentials", type: "Foto Produk", image: images.bag, date: "21 Feb 2026" },
    { name: "Rona — Weekend Ritual", type: "Desain Promosi", image: hero, date: "20 Feb 2026" },
    { name: "A little self-care", type: "Copywriting", image: images.skincare, date: "19 Feb 2026" },
  ];

  const allProjects = savedProjects.length > 0 ? savedProjects : demoProjects;

  const getImg = (p: HistoryProject) => p.image || p.thumbnail_url || hero;
  const getDate = (p: HistoryProject) => {
    if (p.date) return p.date;
    if (p.created_at) {
      try { return new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }); } catch { return p.created_at; }
    }
    return "";
  };

  const filtered = allProjects.filter(
    (p) =>
      (filter === "Semua proyek" || p.type === filter) &&
      p.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeading
        eyebrow="EVERY IDEA HAS A STORY"
        title="Semua Proyek"
        description="Ide yang pernah kamu mulai. Karya yang siap kamu lanjutkan."
        actions={
          <Button icon="plus" onClick={() => go("workspace")}>
            Buat proyek baru
          </Button>
        }
      />
      <div className="history-controls">
        <div className="filter-tabs">
          {["Semua proyek", "Foto Produk", "Copywriting", "Desain Promosi"].map((f) => (
            <button className={filter === f ? "active" : ""} key={f} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
        <div className="history-search">
          <div className="search-field">
            <Icon name="search" size={17} />
            <input
              aria-label="Cari proyek"
              placeholder="Cari karyamu…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            aria-label="Tampilan grid"
            className={`icon-btn ${view === "grid" ? "selected" : ""}`}
            onClick={() => setView("grid")}
          >
            <Icon name="grid" size={18} />
          </button>
          <button
            aria-label="Tampilan daftar"
            className={`icon-btn ${view === "list" ? "selected" : ""}`}
            onClick={() => setView("list")}
          >
            <Icon name="menu" size={18} />
          </button>
        </div>
      </div>
      <div className="history-summary">
        <span>{filtered.length} karya kreatif</span>
        <span>Terbaru lebih dulu</span>
      </div>
      <div className={`history-grid ${view === "list" ? "list-view" : ""}`}>
        {filtered.map((p, idx) => (
          <div key={p.id ?? idx} style={{ position: "relative" }}>
            <button
              className="history-card project-card"
              onClick={() =>
                go(p.type === "Foto Produk" ? "photo" : p.type === "Copywriting" ? "copy" : "design")
              }
            >
              <div className="project-thumbnail">
                <img src={getImg(p)} alt={p.name} />
                <span>{p.type}</span>
              </div>
              <div className="history-card-info">
                <h3>{p.name}</h3>
                <span>
                  {getDate(p)}
                  <Icon name="arrow" size={17} />
                </span>
              </div>
            </button>
            {!!p.id && (
              <button
                className="icon-btn"
                title="Hapus proyek"
                disabled={deleting === p.id}
                onClick={(e) => handleDelete(p, e)}
                style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  background: "rgba(255,255,255,0.9)",
                  borderRadius: 6,
                  padding: 5,
                  zIndex: 2,
                  opacity: deleting === p.id ? 0.5 : 1,
                }}
              >
                <Icon name="trash" size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Icon name="folder" size={32} />
          <h3>Belum ada karya di sini.</h3>
          <p>Coba pencarian lain atau mulai proyek baru.</p>
          <Button onClick={() => go("workspace")}>Mulai berkarya</Button>
        </div>
      )}
      <div className="history-note">
        <Icon name="spark" size={17} />
        {savedProjects.length > 0
          ? `${savedProjects.length} proyek tersimpan di akun kamu.`
          : "Proyek contoh ditampilkan. Login untuk menyimpan proyekmu."}
      </div>
    </>
  );
}

function PasswordModal({ onClose, notify }: { onClose: () => void; notify: (m: string) => void }) {
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    if (!oldPw || !newPw || !confirmPw) { notify("Semua kolom harus diisi."); return; }
    if (newPw.length < 8) { notify("Kata sandi baru minimal 8 karakter."); return; }
    if (newPw !== confirmPw) { notify("Konfirmasi kata sandi tidak cocok."); return; }
    setSaving(true);
    try {
      await api.users.updatePassword({ old_password: oldPw, new_password: newPw, new_password_confirmation: confirmPw });
      notify("Kata sandi berhasil diubah.");
      onClose();
    } catch (err: any) {
      notify(err.message || "Gagal mengubah kata sandi. Periksa kata sandi lama.");
    } finally { setSaving(false); }
  };
  return (
    <Modal title="Ubah kata sandi" onClose={onClose}>
      <Field label="Kata sandi saat ini">
        <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} placeholder="Masukkan kata sandi lama" />
      </Field>
      <Field label="Kata sandi baru">
        <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Minimal 8 karakter" />
      </Field>
      <Field label="Konfirmasi kata sandi baru">
        <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Ulangi kata sandi baru" />
      </Field>
      <div style={{ display: "flex", gap: 8 }}>
        <Button className="full-width" icon="check" disabled={saving} onClick={handleSave}>
          {saving ? "Menyimpan…" : "Simpan perubahan"}
        </Button>
        <Button className="full-width" variant="secondary" onClick={onClose}>Batal</Button>
      </div>
    </Modal>
  );
}

function Settings({
  businessName,
  setBusinessName,
  brandColor,
  setBrandColor,
  credits,
  plan,
  notify,
  onUpgrade,
  currentUser,
}: {
  businessName: string;
  setBusinessName: (s: string) => void;
  brandColor: string;
  setBrandColor: (s: string) => void;
  credits: number;
  plan: string;
  notify: (s: string) => void;
  onUpgrade: () => void;
  currentUser: User | null;
}) {
  const [tab, setTab] = useState("Profil bisnis");
  const [name, setName] = useState(businessName);
  const [logo, setLogo] = useState<string | null>(null);
  const [email, setEmail] = useState(currentUser?.email || "");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (currentUser?.email) setEmail(currentUser.email); }, [currentUser]);
  const changeLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
      notify("Gunakan gambar dengan ukuran maksimal 2 MB.");
      return;
    }
    const r = new FileReader();
    r.onload = () => setLogo(r.result as string);
    r.readAsDataURL(file);

    try {
      notify("Mengunggah logo bisnis ke server…");
      const res = await api.business.uploadLogo(file);
      setLogo(res.logo_url);
      notify("Logo bisnis berhasil disimpan.");
    } catch (err: any) {
      notify(err.message || "Gagal mengunggah logo bisnis.");
    }
  };
  const avatarInitials = currentUser?.full_name
    ? currentUser.full_name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase()
    : "AN";
  return (
    <>
      <PageHeading
        eyebrow="MAKE YOURSELF AT HOME"
        title="Pengaturan"
        description="Ruang kecil untuk hal-hal yang membuat brand-mu unik."
      />
      <div className="settings-layout">
        <nav className="settings-nav">
          {["Profil bisnis", "Identitas brand", "Akun saya", "Paket & kredit"].map((t) => (
            <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
              {t}
              <Icon name="arrow" size={15} />
            </button>
          ))}
        </nav>
        <div className="settings-panel">
          <div className="settings-section-head">
            <h2>{tab}</h2>
            <p>
              {tab === "Profil bisnis"
                ? "Ceritakan sedikit tentang usaha yang kamu bangun."
                : tab === "Identitas brand"
                  ? "Buat setiap karya terasa seperti brand-mu."
                  : tab === "Akun saya"
                    ? "Informasi personal dan keamanan akunmu."
                    : "Lebih banyak ruang untuk ide-ide hebatmu."}
            </p>
          </div>
          {tab === "Profil bisnis" ? (
            <>
              <div className="logo-upload">
                <span className="settings-brand-logo">
                  {logo ? <img src={logo} alt="Logo bisnis" /> : "r."}
                </span>
                <div>
                  <Button
                    variant="secondary"
                    icon="upload"
                    onClick={() => fileRef.current?.click()}
                  >
                    Unggah logo
                  </Button>
                  <small>PNG, JPG atau SVG · Maks. 2 MB</small>
                  <input hidden ref={fileRef} type="file" accept="image/*" onChange={changeLogo} />
                </div>
              </div>
              <div className="form-row">
                <Field label="Nama bisnis">
                  <input value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Kategori bisnis">
                  <select defaultValue="Kecantikan & perawatan">
                    <option>Kecantikan & perawatan</option>
                    <option>Makanan & minuman</option>
                    <option>Fashion & lifestyle</option>
                    <option>Kerajinan tangan</option>
                  </select>
                </Field>
              </div>
              <Field label="Tentang bisnismu">
                <textarea
                  rows={4}
                  defaultValue="Rona Botanicals adalah brand skincare lokal yang percaya pada kebaikan bahan alami. Dibuat dengan perhatian, untuk ritual merawat diri yang lebih bermakna."
                />
              </Field>
              <div className="form-row">
                <Field label="Lokasi bisnis">
                  <input defaultValue="Bandung, Jawa Barat" />
                </Field>
                <Field label="Instagram">
                  <input defaultValue="@ronabotanicals" />
                </Field>
              </div>
              <div className="settings-save">
                <Button
                  disabled={savingProfile}
                  onClick={async () => {
                    if (!name.trim()) { notify("Nama bisnis tidak boleh kosong."); return; }
                    setSavingProfile(true);
                    try {
                      await api.business.update({ business_name: name });
                      setBusinessName(name);
                      notify("Profil bisnis berhasil disimpan.");
                    } catch {
                      setBusinessName(name);
                      notify("Profil bisnis diperbarui.");
                    } finally { setSavingProfile(false); }
                  }}
                  icon="check"
                >
                  {savingProfile ? "Menyimpan…" : "Simpan perubahan"}
                </Button>
              </div>
            </>
          ) : tab === "Identitas brand" ? (
            <>
              <Field label="Warna utama">
                <div className="color-options">
                  {["#7C9A83", "#182B3A", "#BC7151", "#D8AC87", "#675F79"].map((c) => (
                    <button
                      key={c}
                      aria-label={`Pilih ${c}`}
                      style={{ backgroundColor: c }}
                      className={brandColor === c ? "selected" : ""}
                      onClick={() => setBrandColor(c)}
                    >
                      {brandColor === c && <Icon name="check" size={18} />}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Warna kustom">
                <div className="color-input">
                  <input
                    type="color"
                    aria-label="Warna brand"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                  />
                  <span>{brandColor.toUpperCase()}</span>
                </div>
              </Field>
              <div className="brand-preview" style={{ background: brandColor }}>
                <span>BRAND PREVIEW</span>
                <h2>{businessName}</h2>
                <p>Natural care. Thoughtfully made.</p>
              </div>
              <Field label="Karakter suara brand">
                <select defaultValue="Hangat, tulus, dan menenangkan">
                  <option>Hangat, tulus, dan menenangkan</option>
                  <option>Profesional dan terpercaya</option>
                  <option>Ceria dan penuh energi</option>
                </select>
              </Field>
              <Button
                icon="check"
                onClick={async () => {
                  try {
                    await api.business.updateBrand({ primary_color: brandColor });
                    notify("Identitas brand berhasil disimpan.");
                  } catch {
                    notify("Identitas brand diperbarui.");
                  }
                }}
              >
                Simpan identitas
              </Button>
            </>
          ) : tab === "Akun saya" ? (
            <>
              <div className="account-avatar">
                <span className="avatar">{avatarInitials}</span>
                <div>
                  <h3>{currentUser?.full_name || "Pengguna"}</h3>
                  <span>{currentUser?.role === "ADMIN" ? "Administrator" : "Pemilik workspace"}</span>
                </div>
              </div>
              <div className="form-row">
                <Field label="Nama lengkap">
                  <input defaultValue={currentUser?.full_name || ""} />
                </Field>
                <Field label="Email">
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
              </div>
              <Field label="Nomor WhatsApp">
                <input type="tel" defaultValue="+62 812 3456 7890" />
              </Field>
              <div className="security-setting">
                <div>
                  <h3>Kata sandi</h3>
                  <p>Kelola keamanan akunmu.</p>
                </div>
                <Button variant="secondary" onClick={() => setPasswordOpen(true)}>
                  Ubah kata sandi
                </Button>
              </div>
              <Button
                icon="check"
                onClick={() =>
                  notify(email.includes("@") ? "Informasi akun berhasil diperbarui." : "Masukkan alamat email yang valid.")
                }
              >
                Simpan perubahan
              </Button>
            </>
          ) : (
            <>
              <div className="subscription-card">
                <span className="eyebrow">PAKET AKTIF</span>
                <div>
                  <h2>{plan}</h2>
                </div>
                <p>Semua yang kamu butuhkan untuk naik kelas.</p>
                <Button variant="orange" icon="arrow" onClick={onUpgrade}>
                  Jelajahi paket
                </Button>
              </div>
              <div className="credit-usage-head">
                <h3>Penggunaan kredit AI</h3>
                <span>{new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</span>
              </div>
              <div className="usage-number">
                <strong>{100 - credits}</strong>
                <span>/ 100 kredit digunakan</span>
              </div>
              <div className="progress">
                <i style={{ width: `${100 - credits}%` }} />
              </div>
              <p className="muted">Masih ada {credits} kredit untuk karya hebatmu selanjutnya.</p>
              <div className="usage-table">
                <div>
                  <span>Studio Foto AI</span>
                  <strong>2 kredit / proses</strong>
                </div>
                <div>
                  <span>Studio Copywriting</span>
                  <strong>1 kredit / proses</strong>
                </div>
                <div>
                  <span>Desain & katalog</span>
                  <strong>Tanpa kredit</strong>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {passwordOpen && <PasswordModal onClose={() => setPasswordOpen(false)} notify={notify} />}
    </>
  );
}
