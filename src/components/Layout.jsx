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
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-white text-zinc-900 print:h-auto print:overflow-visible">
      {/* Full-width & full-height transparent couple background centered on the couple */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white"
      >
        <img
          src="/wedding-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-[50%_25%] sm:object-[50%_12%] opacity-40"
        />
      </div>

      {/* Header */}
      <header className="no-print relative z-30 shrink-0 border-b border-zinc-200/80 bg-white/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-amber-700 transition-colors group-hover:bg-zinc-200">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 leading-none">
                {WEDDING_TITLE}
              </h1>
              <p className="mt-0.5 truncate text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-600">
                {WEDDING_SUBTITLE}
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <NavLink
              to="/qr"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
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
                `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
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

      {/* Main Content Area */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden print:bg-white print:overflow-visible">
        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 sm:py-5 print:overflow-visible">
          {children}
        </div>
      </main>

      {/* Sticky Mobile-First Bottom Bar */}
      <nav
        aria-label="Primary navigation"
        className="no-print relative z-40 shrink-0 border-t border-zinc-200/80 bg-white/85 backdrop-blur-sm pb-safe"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-3 px-4 pt-2.5">
          <Link
            to="/"
            className={`flex flex-1 items-center justify-center gap-2 rounded-full py-3 px-4 text-sm font-semibold transition-all ${
              isGallery
                ? 'bg-zinc-100 text-zinc-900 ring-1 ring-zinc-300'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Images className="h-4 w-4" />
            <span>Gallery</span>
          </Link>

          <Link
            to="/upload"
            className={`flex flex-[1.25] items-center justify-center gap-2 rounded-full py-3 px-5 text-sm font-semibold shadow-sm transition-all active:scale-[0.98] ${
              isUpload
                ? 'bg-amber-700 text-white'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
          >
            <Camera className="h-4 w-4" />
            <span>Snap Photo</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
