import { useState } from 'react';
import { Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';

export default function PinGate({
  title,
  description,
  placeholder = 'Enter 4-digit PIN',
  buttonLabel = 'Unlock',
  maxLength = 12,
  onSubmit,
  isVerifying = false,
  error = '',
}) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim() || isVerifying) return;
    await onSubmit(pin.trim());
  };

  return (
    <div className="mx-auto mt-4 max-w-md rounded-3xl border border-zinc-200 bg-white/95 p-6 sm:p-8 shadow-soft">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 border border-zinc-200">
        <Lock className="h-5 w-5" />
      </div>

      <h2 className="text-center font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
        {title}
      </h2>
      <p className="mt-2 text-center text-sm text-zinc-600 leading-relaxed">
        {description}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="relative">
          <input
            type={showPin ? 'text' : 'password'}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={maxLength}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={placeholder}
            aria-label={title}
            className="w-full rounded-2xl border border-zinc-300 bg-white px-4 py-3.5 pr-12 text-center text-lg font-semibold tracking-[0.35em] text-zinc-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowPin((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-zinc-500 hover:text-zinc-900"
            aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
          >
            {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700 border border-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!pin.trim() || isVerifying}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-5 py-3.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isVerifying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verifying…</span>
            </>
          ) : (
            <>
              <span>{buttonLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
