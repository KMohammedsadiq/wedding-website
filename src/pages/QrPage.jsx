import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Printer, QrCode } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const WEDDING_TITLE =
  import.meta.env.VITE_WEDDING_TITLE || 'Our Wedding Celebration';

export default function QrPage() {
  const toast = useToast();
  const svgWrapperRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [displayPin, setDisplayPin] = useState('');

  const uploadUrl = `${window.location.origin}/upload`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(uploadUrl);
      setCopied(true);
      toast.success('Upload link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy automatically. Please copy the link manually.');
    }
  };

  const handleDownloadSvg = () => {
    const svg = svgWrapperRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'wedding-photo-upload-qr.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('QR code SVG downloaded!');
  };

  return (
    <div className="card-scroll mx-auto min-h-0 w-full max-w-xl flex-1 overflow-y-auto pr-1 space-y-5 print:overflow-visible">
      {/* Controls (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/20 bg-white/85 p-4 shadow-card backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <QrCode className="h-5 w-5 text-gold-dark" />
          <div>
            <h2 className="font-serif text-xl font-semibold text-charcoal leading-none">
              Venue QR Code
            </h2>
            <p className="mt-1 text-xs text-muted">
              Print for reception tables or signage
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-ivory px-3.5 py-2 text-xs font-semibold text-charcoal hover:bg-cream"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-sage-dark" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-gold-dark" />
            )}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-ivory px-3.5 py-2 text-xs font-semibold text-charcoal hover:bg-cream"
          >
            <Download className="h-3.5 w-3.5 text-gold-dark" />
            <span>SVG</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold text-ivory hover:bg-charcoal/90"
          >
            <Printer className="h-3.5 w-3.5 text-gold-light" />
            <span>Print Card</span>
          </button>
        </div>
      </div>

      {/* Optional local-only PIN display field for printed table cards */}
      <div className="no-print rounded-2xl border border-gold/15 bg-cream/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="card-pin" className="text-xs font-medium text-muted">
          Optional: Show Wedding PIN on printed card
        </label>
        <input
          id="card-pin"
          type="text"
          maxLength={8}
          value={displayPin}
          onChange={(e) => setDisplayPin(e.target.value)}
          placeholder="e.g. 2026"
          className="w-28 rounded-xl border border-gold/30 bg-white px-3 py-1.5 text-center text-xs font-semibold tracking-widest text-charcoal focus:border-gold focus:outline-none"
        />
      </div>

      {/* Printable Table Tent Card */}
      <section className="print-only-card rounded-[2rem] border border-gold/30 bg-white/90 p-8 sm:p-12 text-center shadow-soft backdrop-blur-md print:bg-white">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-dark">
          Share Your View
        </p>

        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-charcoal">
          {WEDDING_TITLE}
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm text-muted leading-relaxed">
          Scan the code below with your phone camera to snap and upload candid
          moments straight to our live wedding album.
        </p>

        <div
          ref={svgWrapperRef}
          className="mx-auto my-8 inline-flex rounded-3xl border border-gold/25 bg-ivory p-5 shadow-card"
        >
          <QRCodeSVG
            value={uploadUrl}
            size={220}
            bgColor="#FAF8F5"
            fgColor="#242220"
            level="M"
          />
        </div>

        {displayPin.trim() && (
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-cream px-5 py-2">
            <span className="text-xs uppercase tracking-widest text-muted">
              Wedding PIN
            </span>
            <span className="font-mono text-base font-bold tracking-[0.25em] text-charcoal">
              {displayPin.trim()}
            </span>
          </div>
        )}

        <p className="break-all text-xs text-muted/80">{uploadUrl}</p>
      </section>
    </div>
  );
}
