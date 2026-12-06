import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Loader2,
  RotateCcw,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import LiveCameraModal from '../components/LiveCameraModal';
import PinGate from '../components/PinGate';
import { useToast } from '../context/ToastContext';
import {
  requestPresignedUrls,
  savePhotoMetadata,
  uploadFileToCloudinary,
  verifyPin,
} from '../lib/api';
import { compressWeddingPhoto, formatBytes } from '../lib/imageCompression';
import {
  getSavedGuestName,
  getSavedWeddingPin,
  setSavedGuestName,
  setSavedWeddingPin,
} from '../lib/storage';

export default function UploadPage() {
  const toast = useToast();

  const [cameraOpen, setCameraOpen] = useState(false);

  const [weddingPin, setWeddingPin] = useState(() => getSavedWeddingPin());
  const [pinVerified, setPinVerified] = useState(false);
  const [checkingSavedPin, setCheckingSavedPin] = useState(() =>
    Boolean(getSavedWeddingPin())
  );
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState('');

  const [guestName, setGuestName] = useState(() => getSavedGuestName());
  const [caption, setCaption] = useState('');
  const [uploads, setUploads] = useState([]);

  // Verify saved PIN silently on mount
  useEffect(() => {
    let active = true;
    const saved = getSavedWeddingPin();
    if (!saved) {
      setCheckingSavedPin(false);
      return;
    }

    verifyPin('wedding', saved)
      .then(() => {
        if (active) {
          setWeddingPin(saved);
          setPinVerified(true);
        }
      })
      .catch(() => {
        if (active) {
          setSavedWeddingPin('');
          setWeddingPin('');
          setPinVerified(false);
        }
      })
      .finally(() => {
        if (active) setCheckingSavedPin(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Persist guest name automatically
  const handleGuestNameChange = (value) => {
    setGuestName(value);
    setSavedGuestName(value);
  };

  const handlePinSubmit = async (enteredPin) => {
    setVerifyingPin(true);
    setPinError('');
    try {
      await verifyPin('wedding', enteredPin);
      setSavedWeddingPin(enteredPin);
      setWeddingPin(enteredPin);
      setPinVerified(true);
      toast.success('Wedding PIN verified! Ready to snap.');
    } catch (err) {
      setPinError(err.message || 'Incorrect 4-digit Wedding PIN.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleChangePin = () => {
    setSavedWeddingPin('');
    setWeddingPin('');
    setPinVerified(false);
    setPinError('');
  };

  const updateItem = (id, patch) => {
    setUploads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const processSingleUpload = async (item, activePin, activeGuestName, activeCaption) => {
    try {
      // Step 1: Dual client-side compression
      updateItem(item.id, {
        status: 'compressing',
        progress: 8,
        error: '',
      });

      const { thumbFile, fullFile } = await compressWeddingPhoto(item.file);

      updateItem(item.id, {
        status: 'presigning',
        progress: 20,
        thumbSize: formatBytes(thumbFile.size),
        fullSize: formatBytes(fullFile.size),
      });

      // Step 2: Request signed upload params from Node.js API
      const presign = await requestPresignedUrls(activePin);

      // Step 3: Direct POST to Cloudinary with combined live progress
      updateItem(item.id, { status: 'uploading', progress: 25 });

      const totalBytes = thumbFile.size + fullFile.size;
      let thumbLoaded = 0;
      let fullLoaded = 0;

      const updateUploadProgress = () => {
        const fraction =
          totalBytes > 0 ? (thumbLoaded + fullLoaded) / totalBytes : 0;
        const pct = Math.min(92, Math.round(25 + fraction * 67));
        updateItem(item.id, { progress: pct });
      };

      const [thumbResult, fullResult] = await Promise.all([
        uploadFileToCloudinary(
          presign.thumb.uploadUrl,
          presign.thumb.fields,
          thumbFile,
          (loaded) => {
            thumbLoaded = loaded;
            updateUploadProgress();
          }
        ),
        uploadFileToCloudinary(
          presign.full.uploadUrl,
          presign.full.fields,
          fullFile,
          (loaded) => {
            fullLoaded = loaded;
            updateUploadProgress();
          }
        ),
      ]);

      // Step 4: Save metadata in MongoDB
      updateItem(item.id, { status: 'saving', progress: 95 });

      await savePhotoMetadata({
        weddingPin: activePin,
        thumbUrl: thumbResult.url,
        fullUrl: fullResult.url,
        thumbKey: thumbResult.key,
        fullKey: fullResult.key,
        guestName: activeGuestName,
        caption: activeCaption,
      });

      updateItem(item.id, { status: 'done', progress: 100 });
      return true;
    } catch (err) {
      if (err.status === 401) {
        setSavedWeddingPin('');
        setWeddingPin('');
        setPinVerified(false);
        setPinError('Your Wedding PIN expired or changed. Please re-enter it.');
      }
      updateItem(item.id, {
        status: 'error',
        error: err.message || 'Upload failed.',
      });
      return false;
    }
  };

  const enqueueFiles = async (rawFiles) => {
    const files = rawFiles.filter((file) => file.type.startsWith('image/'));
    if (files.length === 0) return;

    const currentGuest = guestName.trim() || 'Wedding Guest';
    const currentCaption = caption.trim();
    setCaption('');

    const newItems = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name || 'photo.jpg',
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
      progress: 0,
      thumbSize: '',
      fullSize: '',
      error: '',
      guestName: currentGuest,
      caption: currentCaption,
    }));

    setUploads((prev) => [...newItems, ...prev]);

    // Process 2 photos concurrently to stay fast yet memory-safe on phones
    let successCount = 0;
    const queue = [...newItems];
    const workers = Array.from({ length: Math.min(2, queue.length) }, async () => {
      while (queue.length > 0) {
        const nextItem = queue.shift();
        if (!nextItem) break;
        const ok = await processSingleUpload(
          nextItem,
          weddingPin,
          nextItem.guestName,
          nextItem.caption
        );
        if (ok) successCount += 1;
      }
    });

    await Promise.all(workers);

    if (successCount > 0) {
      toast.success(
        successCount === 1
          ? 'Photo added to the live wedding album!'
          : `${successCount} photos added to the live wedding album!`
      );
    }
  };

  const handleFilesSelected = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    enqueueFiles(files);
  };

  const handleRetry = async (item) => {
    const ok = await processSingleUpload(
      item,
      weddingPin,
      item.guestName,
      item.caption
    );
    if (ok) {
      toast.success('Photo uploaded successfully!');
    }
  };

  if (checkingSavedPin) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="h-7 w-7 animate-spin text-gold-dark" />
        <p className="text-sm">Checking your wedding pass…</p>
      </div>
    );
  }

  if (!pinVerified) {
    return (
      <PinGate
        title="Enter Wedding PIN"
        description="Please enter the 4-digit celebration PIN shown on your table card to share photos."
        placeholder="4-digit PIN"
        buttonLabel="Enter Album"
        maxLength={8}
        onSubmit={handlePinSubmit}
        isVerifying={verifyingPin}
        error={pinError}
      />
    );
  }

  const completedCount = uploads.filter((u) => u.status === 'done').length;

  return (
    <div className="card-scroll mx-auto min-h-0 w-full max-w-xl flex-1 overflow-y-auto pr-1 space-y-5">
      {/* Guest Details Card */}
      <section className="rounded-3xl border border-zinc-200 bg-white/95 p-5 sm:p-6 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
              Share a Memory
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              Photos appear live in the album seconds after you snap them.
            </p>
          </div>
          <button
            type="button"
            onClick={handleChangePin}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
            title="Change Wedding PIN"
          >
            <KeyRound className="h-3 w-3 text-amber-700" />
            <span>PIN OK</span>
          </button>
        </div>

        <div className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="guest-name"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700"
            >
              <User className="h-3.5 w-3.5 text-amber-700" />
              <span>Your Name (optional)</span>
            </label>
            <input
              id="guest-name"
              type="text"
              maxLength={80}
              value={guestName}
              onChange={(e) => handleGuestNameChange(e.target.value)}
              placeholder="e.g., Aunt Maya & Uncle Raj"
              className="w-full rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15"
            />
          </div>

          <div>
            <label
              htmlFor="photo-caption"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>Caption (optional)</span>
            </label>
            <input
              id="photo-caption"
              type="text"
              maxLength={280}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Cheers to the happy couple!"
              className="w-full rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15"
            />
          </div>
        </div>

        {/* Primary Live Camera, Native Camera Fallback & Gallery Buttons */}
        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-zinc-900 px-6 py-4 text-base font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-amber-300">
              <Camera className="h-5 w-5" />
            </span>
            <span>Take a Photo</span>
          </button>

          <label className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-zinc-300 bg-zinc-50 px-5 py-3.5 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100">
            <ImagePlus className="h-4 w-4 text-zinc-700" />
            <span>Choose from Gallery</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>

          <label className="block cursor-pointer text-center text-xs font-semibold text-zinc-700 underline underline-offset-4 hover:text-zinc-900">
            <span>Or open your phone’s native camera app</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>
        </div>
      </section>

      {cameraOpen && (
        <LiveCameraModal
          onCapture={(file) => {
            setCameraOpen(false);
            enqueueFiles([file]);
          }}
          onNativeFallback={(event) => {
            setCameraOpen(false);
            handleFilesSelected(event);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {/* Live Upload Queue */}
      {uploads.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-serif text-xl font-semibold text-charcoal">
              Upload Activity
            </h3>
            {completedCount > 0 && (
              <Link
                to="/"
                className="text-xs font-semibold text-gold-dark underline underline-offset-4 hover:text-charcoal"
              >
                View in Live Gallery ({completedCount})
              </Link>
            )}
          </div>

          <div className="space-y-2.5">
            {uploads.map((item) => {
              const statusLabel =
                item.status === 'queued'
                  ? 'Waiting…'
                  : item.status === 'compressing'
                  ? 'Optimizing photo…'
                  : item.status === 'presigning'
                  ? 'Preparing upload…'
                  : item.status === 'uploading'
                  ? `Uploading ${item.progress}%`
                  : item.status === 'saving'
                  ? 'Adding to album…'
                  : item.status === 'done'
                  ? 'Shared to gallery'
                  : item.error || 'Failed';

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-zinc-200 bg-white/95 p-3 shadow-card"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover bg-cream"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-charcoal">
                        {item.caption || item.guestName || item.name}
                      </p>
                      {item.status === 'done' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-sage-dark" />
                      ) : item.status === 'error' ? (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      ) : (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gold-dark" />
                      )}
                    </div>

                    <p
                      className={`mt-0.5 text-xs ${
                        item.status === 'error'
                          ? 'text-rose-600 font-medium'
                          : item.status === 'done'
                          ? 'text-sage-dark font-medium'
                          : 'text-muted'
                      }`}
                    >
                      {statusLabel}
                      {item.thumbSize && item.fullSize && item.status !== 'error' && (
                        <span className="ml-1.5 text-[11px] text-muted/80">
                          ({item.thumbSize} / {item.fullSize})
                        </span>
                      )}
                    </p>

                    {item.status !== 'done' && item.status !== 'error' && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream">
                        <div
                          className="h-full rounded-full bg-gold transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {item.status === 'error' && (
                    <button
                      type="button"
                      onClick={() => handleRetry(item)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-gold/30 bg-ivory px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
