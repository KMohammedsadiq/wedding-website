import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  RotateCcw,
  SwitchCamera,
  X,
} from 'lucide-react';

export default function LiveCameraModal({
  onCapture,
  onNativeFallback,
  onClose,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [starting, setStarting] = useState(true);
  const [cameraError, setCameraError] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState(null); // { file, previewUrl }

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (targetFacingMode) => {
      stopStream();
      setStarting(true);
      setCameraError('');

      if (!navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setCameraError(
          'Live in-browser camera is not supported in this browser. Please use your phone’s native camera below.'
        );
        return;
      }

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacingMode },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch {
          // Fallback if device rejects ideal resolution/facing constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings, or open your phone’s native camera below.'
          );
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setCameraError(
            'No camera was detected on this device. You can still upload from your gallery or native camera below.'
          );
        } else {
          setCameraError(
            'Could not start live camera preview. Use your phone’s native camera below.'
          );
        }
      } finally {
        setStarting(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    startCamera(facingMode);

    return () => {
      document.body.style.overflow = '';
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  useEffect(() => {
    return () => {
      if (capturedPhoto?.previewUrl) {
        URL.revokeObjectURL(capturedPhoto.previewUrl);
      }
    };
  }, [capturedPhoto]);

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `wedding-snap-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const previewUrl = URL.createObjectURL(blob);
        setCapturedPhoto({ file, previewUrl });
      },
      'image/jpeg',
      0.94
    );
  };

  const handleRetake = () => {
    if (capturedPhoto?.previewUrl) {
      URL.revokeObjectURL(capturedPhoto.previewUrl);
    }
    setCapturedPhoto(null);
  };

  const handleConfirm = () => {
    if (!capturedPhoto?.file) return;
    const fileToUpload = capturedPhoto.file;
    stopStream();
    onCapture(fileToUpload);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live camera"
      className="fixed inset-0 z-50 flex flex-col bg-black text-ivory"
    >
      {/* Top Controls */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-6 bg-gradient-to-b from-black/70 to-transparent z-10">
        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          className="rounded-full bg-white/15 p-2.5 text-ivory backdrop-blur-sm hover:bg-white/25"
          aria-label="Close camera"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-light">
          Live Camera
        </span>

        {!capturedPhoto && !cameraError ? (
          <button
            type="button"
            onClick={handleFlipCamera}
            className="rounded-full bg-white/15 p-2.5 text-ivory backdrop-blur-sm hover:bg-white/25"
            aria-label="Switch camera"
            title="Switch front/back camera"
          >
            <SwitchCamera className="h-5 w-5" />
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      {/* Viewfinder or Captured Preview */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {capturedPhoto ? (
          <img
            src={capturedPhoto.previewUrl}
            alt="Captured preview"
            className="max-h-full max-w-full object-contain"
          />
        ) : cameraError ? (
          <div className="mx-6 max-w-sm rounded-3xl border border-white/15 bg-white/10 p-6 text-center backdrop-blur-md">
            <Camera className="mx-auto mb-3 h-10 w-10 text-gold-light" />
            <p className="text-sm text-ivory/90 leading-relaxed">{cameraError}</p>
            <label className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-charcoal hover:bg-gold-light">
              <Camera className="h-4 w-4" />
              <span>Open Native Camera</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  stopStream();
                  onNativeFallback(e);
                }}
                className="sr-only"
              />
            </label>
          </div>
        ) : (
          <>
            {starting && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/80">
                <Loader2 className="h-8 w-8 animate-spin text-gold-light" />
                <p className="text-xs text-ivory/75">Starting camera…</p>
              </div>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${
                facingMode === 'user' ? 'scale-x-[-1]' : ''
              }`}
            />
          </>
        )}
      </div>

      {/* Bottom Shutter / Confirm Bar */}
      <div className="flex items-center justify-around gap-4 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-6 pb-8 pt-5">
        {capturedPhoto ? (
          <>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-ivory hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retake</span>
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-charcoal shadow-soft hover:bg-gold-light"
            >
              <Check className="h-4 w-4" />
              <span>Use Photo</span>
            </button>
          </>
        ) : !cameraError ? (
          <div className="flex w-full max-w-md items-center justify-between">
            <label className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-ivory/85 hover:bg-white/20">
              <span>Native Cam</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  stopStream();
                  onNativeFallback(e);
                }}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleSnap}
              disabled={starting}
              aria-label="Capture photo"
              className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-white/20 p-1.5 transition active:scale-95 disabled:opacity-40"
            >
              <span className="block h-14 w-14 rounded-full bg-white" />
            </button>

            <div className="w-20" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
