import { useCallback, useEffect, useState } from 'react';
import { Loader2, LogOut, ShieldCheck, Trash2, User } from 'lucide-react';
import PinGate from '../components/PinGate';
import { useToast } from '../context/ToastContext';
import { deletePhoto, fetchPhotos, verifyPin } from '../lib/api';
import { getSavedAdminPin, setSavedAdminPin } from '../lib/storage';

const PAGE_LIMIT = 40;

export default function AdminPage() {
  const toast = useToast();

  const [adminPin, setAdminPin] = useState(() => getSavedAdminPin());
  const [authorized, setAuthorized] = useState(false);
  const [checkingSaved, setCheckingSaved] = useState(() =>
    Boolean(getSavedAdminPin())
  );
  const [verifying, setVerifying] = useState(false);
  const [pinError, setPinError] = useState('');

  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadPhotos = useCallback(
    async (targetPage = 1, append = false) => {
      setLoadingPhotos(true);
      try {
        const data = await fetchPhotos({ page: targetPage, limit: PAGE_LIMIT });
        const fetched = data.photos || [];
        setPhotos((prev) => (append ? [...prev, ...fetched] : fetched));
        setPage(targetPage);
        setHasMore(Boolean(data.pagination?.hasMore));
      } catch (err) {
        toast.error(err.message || 'Failed to load photos.');
      } finally {
        setLoadingPhotos(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    let active = true;
    const saved = getSavedAdminPin();
    if (!saved) {
      setCheckingSaved(false);
      return;
    }

    verifyPin('admin', saved)
      .then(() => {
        if (active) {
          setAdminPin(saved);
          setAuthorized(true);
        }
      })
      .catch(() => {
        if (active) {
          setSavedAdminPin('');
          setAdminPin('');
          setAuthorized(false);
        }
      })
      .finally(() => {
        if (active) setCheckingSaved(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authorized) {
      loadPhotos(1, false);
    }
  }, [authorized, loadPhotos]);

  const handlePinSubmit = async (enteredPin) => {
    setVerifying(true);
    setPinError('');
    try {
      await verifyPin('admin', enteredPin);
      setSavedAdminPin(enteredPin);
      setAdminPin(enteredPin);
      setAuthorized(true);
      toast.success('Admin moderation unlocked.');
    } catch (err) {
      setPinError(err.message || 'Incorrect Admin PIN.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLock = () => {
    setSavedAdminPin('');
    setAdminPin('');
    setAuthorized(false);
    setPhotos([]);
  };

  const handleDelete = async (photoId) => {
    setDeletingId(photoId);
    try {
      await deletePhoto(photoId, adminPin);
      setPhotos((prev) => prev.filter((p) => p._id !== photoId));
      setConfirmDeleteId(null);
      toast.success('Photo permanently deleted from gallery and storage.');
    } catch (err) {
      if (err.status === 401) {
        handleLock();
        toast.error('Admin session expired. Please re-enter Admin PIN.');
      } else {
        toast.error(err.message || 'Could not delete photo.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (checkingSaved) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="h-7 w-7 animate-spin text-gold-dark" />
        <p className="text-sm">Verifying admin session…</p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <PinGate
        title="Admin Moderation"
        description="Enter the Admin PIN to review guest uploads and remove blurry or unwanted photos."
        placeholder="Admin PIN"
        buttonLabel="Unlock Moderation"
        maxLength={24}
        onSubmit={handlePinSubmit}
        isVerifying={verifying}
        error={pinError}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* Admin Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-white/85 px-4 py-3.5 shadow-card backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage-dark">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold text-charcoal leading-none">
              Moderation Queue
            </h2>
            <p className="mt-1 text-xs text-muted">
              Deleting removes both Cloudinary images and the database record.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLock}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-ivory px-3.5 py-2 text-xs font-semibold text-charcoal hover:bg-cream"
        >
          <LogOut className="h-3.5 w-3.5 text-muted" />
          <span>Lock</span>
        </button>
      </div>

      {/* Scrollable Moderation Card Area */}
      <div className="card-scroll min-h-0 flex-1 overflow-y-auto rounded-3xl border border-gold/20 bg-white/35 p-3 sm:p-4 backdrop-blur-[2px]">
        {loadingPhotos && photos.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-gold-dark" />
          </div>
        ) : photos.length === 0 ? (
          <div className="rounded-3xl border border-gold/20 bg-white/85 p-10 text-center shadow-card backdrop-blur-md">
            <p className="font-serif text-2xl font-semibold text-charcoal">
              No photos to moderate yet
            </p>
            <p className="mt-1 text-sm text-muted">
              Guest uploads will appear here as soon as they are shared.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4">
              {photos.map((photo) => {
                const isConfirming = confirmDeleteId === photo._id;
                const isDeleting = deletingId === photo._id;

                return (
                  <div
                    key={photo._id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-gold/20 bg-white/85 shadow-card backdrop-blur-sm"
                  >
                    <div className="relative aspect-square w-full bg-cream overflow-hidden">
                      <img
                        src={photo.thumbUrl}
                        alt={photo.caption || `Photo by ${photo.guestName}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3 gap-2.5">
                      <div>
                        <p className="flex items-center gap-1 truncate text-xs font-semibold text-charcoal">
                          <User className="h-3 w-3 shrink-0 text-gold-dark" />
                          <span className="truncate">
                            {photo.guestName || 'Wedding Guest'}
                          </span>
                        </p>
                        {photo.caption && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">
                            {photo.caption}
                          </p>
                        )}
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(photo._id)}
                            disabled={isDeleting}
                            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-rose-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <span>Confirm</span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="rounded-xl border border-gold/25 bg-ivory px-2.5 py-2 text-xs font-medium text-charcoal hover:bg-cream"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(photo._id)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-4 pb-2">
                <button
                  type="button"
                  onClick={() => loadPhotos(page + 1, true)}
                  disabled={loadingPhotos}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/90 px-5 py-2 text-xs font-semibold text-charcoal shadow-card hover:bg-cream disabled:opacity-60"
                >
                  {loadingPhotos ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  <span>Load more</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
