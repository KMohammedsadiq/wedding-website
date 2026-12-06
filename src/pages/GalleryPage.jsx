import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Heart, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { fetchPhotos } from '../lib/api';
import { useToast } from '../context/ToastContext';
import LightboxModal from '../components/LightboxModal';

const POLL_INTERVAL_MS = 10_000;
const PAGE_LIMIT = 30;

function GalleryTile({ photo, onSelect }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group mb-3 sm:mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl border border-gold/15 bg-white/85 text-left shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft focus:outline-none focus:ring-2 focus:ring-gold/40"
    >
      <div className="relative w-full overflow-hidden bg-cream">
        {!loaded && (
          <div className="aspect-[4/5] w-full animate-pulse bg-gradient-to-br from-cream via-ivory to-cream" />
        )}
        <img
          src={photo.thumbUrl}
          alt={photo.caption || `Photo by ${photo.guestName}`}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`block w-full object-cover transition-all duration-500 group-hover:scale-[1.02] ${
            loaded ? 'opacity-100' : 'absolute inset-0 h-full opacity-0'
          }`}
        />
      </div>

      <div className="px-3 py-2.5">
        <p className="truncate text-xs font-semibold text-charcoal">
          {photo.guestName || 'Wedding Guest'}
        </p>
        {photo.caption && (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted leading-snug">
            {photo.caption}
          </p>
        )}
      </div>
    </button>
  );
}

function SkeletonGrid() {
  const heights = [
    'aspect-[3/4]',
    'aspect-square',
    'aspect-[4/5]',
    'aspect-[3/4]',
    'aspect-[4/5]',
    'aspect-square',
    'aspect-[3/4]',
    'aspect-[4/5]',
  ];

  return (
    <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4">
      {heights.map((aspect, idx) => (
        <div
          key={idx}
          className="mb-3 sm:mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-gold/15 bg-white shadow-card"
        >
          <div className={`${aspect} w-full animate-pulse bg-cream`} />
          <div className="space-y-1.5 px-3 py-2.5">
            <div className="h-3 w-24 animate-pulse rounded bg-cream" />
            <div className="h-2.5 w-32 animate-pulse rounded bg-cream/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function GalleryPage() {
  const toast = useToast();
  const [photos, setPhotos] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const latestTimestampRef = useRef(null);

  const loadInitial = useCallback(async () => {
    setError('');
    try {
      const data = await fetchPhotos({ page: 1, limit: PAGE_LIMIT });
      const fetched = data.photos || [];
      setPhotos(fetched);
      setTotalCount(data.pagination?.total ?? fetched.length);
      setHasMore(Boolean(data.pagination?.hasMore));
      setPage(1);

      if (fetched.length > 0) {
        latestTimestampRef.current = fetched[0].createdAt;
      } else if (data.serverTime) {
        latestTimestampRef.current = data.serverTime;
      }
    } catch (err) {
      setError(err.message || 'Could not load the photo gallery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const pollLatest = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const since = latestTimestampRef.current;
        const data = since
          ? await fetchPhotos({ since })
          : await fetchPhotos({ page: 1, limit: PAGE_LIMIT });

        const incoming = data.photos || [];
        if (incoming.length > 0) {
          setPhotos((prev) => {
            const existingIds = new Set(prev.map((p) => p._id));
            const brandNew = incoming.filter((p) => !existingIds.has(p._id));
            if (brandNew.length === 0) return prev;

            setTotalCount((c) => c + brandNew.length);
            latestTimestampRef.current = brandNew[0].createdAt;
            toast.info(
              brandNew.length === 1
                ? `New photo from ${brandNew[0].guestName || 'a guest'}!`
                : `${brandNew.length} new wedding photos added!`
            );
            return [...brandNew, ...prev];
          });
        }
      } catch {
        if (manual) {
          toast.error('Could not check for new photos right now.');
        }
      } finally {
        if (manual) setRefreshing(false);
      }
    },
    [toast]
  );

  // Live 10-second auto-refresh
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pollLatest(false);
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [pollLatest]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const data = await fetchPhotos({ page: nextPage, limit: PAGE_LIMIT });
      const fetched = data.photos || [];

      setPhotos((prev) => {
        const existingIds = new Set(prev.map((p) => p._id));
        const unique = fetched.filter((p) => !existingIds.has(p._id));
        return [...prev, ...unique];
      });
      setPage(nextPage);
      setHasMore(Boolean(data.pagination?.hasMore));
      if (typeof data.pagination?.total === 'number') {
        setTotalCount(data.pagination.total);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load older photos.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* Live Status Banner */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/20 bg-white/80 px-4 py-3 shadow-card backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sage-dark" />
          </span>
          <p className="text-xs sm:text-sm font-medium text-charcoal">
            Live Gallery
            {totalCount > 0 && (
              <span className="ml-1.5 text-muted font-normal">
                • {totalCount} {totalCount === 1 ? 'moment' : 'moments'} shared
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => pollLatest(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-ivory px-3 py-1.5 text-xs font-medium text-charcoal transition hover:bg-cream disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-gold-dark ${
              refreshing ? 'animate-spin' : ''
            }`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Scrollable Gallery Card Area */}
      <div className="card-scroll min-h-0 flex-1 overflow-y-auto rounded-3xl border border-gold/20 bg-white/35 p-3 sm:p-4 backdrop-blur-[2px]">
        {loading ? (
          <SkeletonGrid />
        ) : error ? (
          <div className="mx-auto my-6 max-w-md rounded-3xl border border-rose-200 bg-white/90 p-8 text-center shadow-card">
            <p className="font-serif text-2xl font-semibold text-charcoal">
              Unable to load gallery
            </p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadInitial();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-sm font-semibold text-ivory hover:bg-charcoal/90"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
          </div>
        ) : photos.length === 0 ? (
          <div className="mx-auto my-6 max-w-md rounded-3xl border border-gold/25 bg-white/85 p-8 sm:p-10 text-center shadow-soft backdrop-blur-md">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-soft text-sage-dark">
              <Heart className="h-6 w-6" />
            </div>
            <h2 className="font-serif text-3xl font-semibold text-charcoal">
              Be the first to share a moment
            </h2>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Every candid laugh, toast, and dance floor snapshot shows up here
              live for everyone at the celebration.
            </p>
            <Link
              to="/upload"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-ivory shadow-soft transition hover:bg-charcoal/90"
            >
              <Camera className="h-4 w-4 text-gold-light" />
              <span>Take the First Photo</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4">
              {photos.map((photo, index) => (
                <GalleryTile
                  key={photo._id}
                  photo={photo}
                  onSelect={() => setLightboxIndex(index)}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-4 pb-2">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/90 px-6 py-2.5 text-sm font-semibold text-charcoal shadow-card transition hover:bg-cream disabled:opacity-60"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-gold-dark" />
                      <span>Loading memories…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-gold-dark" />
                      <span>Load earlier photos</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && photos[lightboxIndex] && (
        <LightboxModal
          photos={photos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={(idx) => setLightboxIndex(idx)}
        />
      )}
    </div>
  );
}
