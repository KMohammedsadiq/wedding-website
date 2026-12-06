import { Link, NavLink, useLocation } from 'react-router-dom';
import { Camera, Images, QrCode, ShieldCheck, Sparkles } from 'lucide-react';

const WEDDING_TITLE =
  import.meta.env.VITE_WEDDING_TITLE || 'Our Wedding Celebration';
const WEDDING_SUBTITLE =
  import.meta.env.VITE_WEDDING_SUBTITLE || 'Live Guest Photo Album';

export default function Layout({ children }) {
  const location = useLocation();
  const isGallery = location.pathname === '/';
  const isUpload = location.pathname === '/upload';

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden text-charcoal print:h-auto print:overflow-visible">
      {/* Transparent full-site couple background: blurred edge fill + centered uncropped couple */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden bg-ivory"
      >
        <img
          src="/wedding-bg.jpg"
          alt=""
          className="absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-25 blur-2xl"
        />
        <img
          src="/wedding-bg.jpg"
          alt=""
          className="relative h-full w-full object-contain object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ivory/45 via-ivory/25 to-ivory/50" />
      </div>

      {/* Subtle decorative top accent */}
      <div className="no-print relative z-30 h-1 shrink-0 w-full bg-gradient-to-r from-sage/40 via-gold/70 to-sage/40" />

      {/* Header */}
      <header className="no-print relative z-30 shrink-0 border-b border-gold/15 bg-ivory/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-cream text-gold-dark transition-colors group-hover:bg-gold/10">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-xl sm:text-2xl font-semibold tracking-tight text-charcoal leading-none">
                {WEDDING_TITLE}
              </h1>
              <p className="mt-0.5 truncate text-[11px] uppercase tracking-[0.16em] text-muted">
                {WEDDING_SUBTITLE}
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <NavLink
              to="/qr"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-charcoal text-ivory'
                    : 'text-muted hover:bg-cream hover:text-charcoal'
                }`
              }
              title="Venue QR Code"
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">QR Code</span>
            </NavLink>

            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-charcoal text-ivory'
                    : 'text-muted hover:bg-cream hover:text-charcoal'
                }`
              }
              title="Admin Moderation"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Admin</span>
            </NavLink>
          </nav>
        </div>
      </header>

      {/* Main Content (locked to viewport; child cards handle internal scrolling) */}
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 sm:py-5 print:overflow-visible">
        {children}
      </main>

      {/* Sticky Mobile-First Bottom Bar */}
      <nav
        aria-label="Primary navigation"
        className="no-print relative z-40 shrink-0 border-t border-gold/20 bg-ivory/85 backdrop-blur-lg pb-safe"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-3 px-4 pt-2.5">
          <Link
            to="/"
            className={`flex flex-1 items-center justify-center gap-2 rounded-full py-3 px-4 text-sm font-semibold transition-all ${
              isGallery
                ? 'bg-cream text-charcoal ring-1 ring-gold/30 shadow-card'
                : 'text-muted hover:bg-cream/70 hover:text-charcoal'
            }`}
          >
            <Images className="h-4 w-4" />
            <span>Gallery</span>
          </Link>

          <Link
            to="/upload"
            className={`flex flex-[1.25] items-center justify-center gap-2 rounded-full py-3 px-5 text-sm font-semibold shadow-soft transition-all active:scale-[0.98] ${
              isUpload
                ? 'bg-gold-dark text-white ring-2 ring-gold/40'
                : 'bg-charcoal text-ivory hover:bg-charcoal/90'
            }`}
          >
            <Camera className="h-4 w-4 text-gold-light" />
            <span>Snap Photo</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
