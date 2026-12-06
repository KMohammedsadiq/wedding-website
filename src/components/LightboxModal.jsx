import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  User,
  X,
} from 'lucide-react';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function LightboxModal({
  photos,
  currentIndex,
  onClose,
  onNavigate,
}) {
  const photo = photos[currentIndex];
  const [imageLoaded, setImageLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    setImageLoaded(false);
  }, [photo?._id]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onNavigate(currentIndex - 1);
      } else if (e.key === 'ArrowRight' && currentIndex < photos.length - 1) {
        onNavigate(currentIndex + 1);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentIndex, photos.length, onClose, onNavigate]);

  if (!photo) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(delta) < 45) return;
    if (delta > 0 && hasPrev) {
      onNavigate(currentIndex - 1);
    } else if (delta < 0 && hasNext) {
      onNavigate(currentIndex + 1);
    }
  };

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(photo.fullUrl);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName = (photo.guestName || 'wedding-photo')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.href = blobUrl;
      link.download = `${safeName || 'wedding'}-${photo._id.slice(-6)}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(photo.fullUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo lightbox"
      className="fixed inset-0 z-50 flex flex-col bg-charcoal/95 text-ivory backdrop-blur-sm"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="text-xs font-medium text-ivory/70">
          {currentIndex + 1} / {photos.length}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-white/20 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-ivory transition-colors hover:bg-white/20"
            aria-label="Close lightbox"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Image Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 sm:px-14">
        {hasPrev && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex - 1)}
            className="absolute left-2 sm:left-4 z-10 rounded-full bg-black/45 p-2.5 text-ivory backdrop-blur-sm transition hover:bg-black/70"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <img
              src={photo.thumbUrl}
              alt=""
              className="max-h-[75vh] max-w-full rounded-lg object-contain opacity-45 blur-sm"
            />
            <Loader2 className="absolute h-8 w-8 animate-spin text-gold-light" />
          </div>
        )}

        <img
          key={photo._id}
          src={photo.fullUrl}
          alt={photo.caption || `Photo by ${photo.guestName}`}
          onLoad={() => setImageLoaded(true)}
          className={`max-h-[76vh] max-w-full rounded-lg object-contain transition-opacity duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {hasNext && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex + 1)}
            className="absolute right-2 sm:right-4 z-10 rounded-full bg-black/45 p-2.5 text-ivory backdrop-blur-sm transition hover:bg-black/70"
            aria-label="Next photo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Metadata Footer */}
      <div className="mx-auto w-full max-w-3xl px-4 pb-5 pt-3 text-center">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-gold-light">
          <User className="h-3.5 w-3.5" />
          <span>{photo.guestName || 'Wedding Guest'}</span>
          {photo.createdAt && (
            <span className="text-xs font-normal text-ivory/60">
              • {formatTimestamp(photo.createdAt)}
            </span>
          )}
        </div>
        {photo.caption && (
          <p className="mt-1 text-sm text-ivory/90 leading-relaxed">
            {photo.caption}
          </p>
        )}
      </div>
    </div>
  );
}
