import React, { useEffect, useState } from 'react';
import LoadingScreenVar1 from '../components/LoadingScreenVar1';
import LoadingScreenVar2 from '../components/LoadingScreenVar2';

const STORAGE_KEY = 'gradey_last_loading_variant';

const STATUS_MESSAGES = [
  'Loading your learning space',
  'Syncing your quests and XP…',
  'Preparing your dashboard…',
];

function pickNonRepeatingVariant(forcedVariant) {
  if (forcedVariant === 1 || forcedVariant === 2) {
    try {
      sessionStorage.setItem(STORAGE_KEY, String(forcedVariant));
    } catch {
      // Ignore storage failures
    }
    return forcedVariant;
  }

  let next = 1;
  try {
    const last = Number(sessionStorage.getItem(STORAGE_KEY));
    if (last === 1) {
      next = 2;
    } else if (last === 2) {
      next = 1;
    } else {
      next = Math.random() < 0.5 ? 1 : 2;
    }
    sessionStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    next = Math.random() < 0.5 ? 1 : 2;
  }
  return next;
}

export default function LoadingPage({
  forcedVariant = null,
  redirectTo = '/Dashboard',
  durationMs = 2800,
}) {
  const [variant, setVariant] = useState(() =>
    pickNonRepeatingVariant(forcedVariant)
  );
  const [progress, setProgress] = useState(14);
  const [paused, setPaused] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    if (paused) return;

    const startTime = performance.now();
    const startProgress = progress >= 99 ? 14 : progress;
    const remainingFraction = (100 - startProgress) / 86;
    const effectiveDuration = Math.max(600, durationMs * remainingFraction);

    let rafId = 0;
    let redirected = false;

    const tick = (now) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / effectiveDuration);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const nextProgress = startProgress + (100 - startProgress) * eased;
      setProgress(nextProgress);

      if (ratio < 0.55) {
        setStatusIndex(0);
      } else if (ratio < 0.85) {
        setStatusIndex(1);
      } else {
        setStatusIndex(2);
      }

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!redirected) {
        redirected = true;
        setTimeout(() => {
          window.location.replace(redirectTo || '/Dashboard');
        }, 220);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, variant, durationMs, redirectTo]);

  function switchVariant(nextVariant) {
    setVariant(nextVariant);
    setProgress(14);
    try {
      sessionStorage.setItem(STORAGE_KEY, String(nextVariant));
    } catch {
      // Ignore storage errors
    }
  }

  const controls = (
    <div className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-[#FFF2D1]/75 px-2.5 py-1 text-[11px] font-semibold text-[#5E4E3D] shadow-sm backdrop-blur-sm border border-[#E5CFA0]/60">
      <button
        type="button"
        onClick={() => switchVariant(1)}
        className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
          variant === 1
            ? 'bg-[#2A253E] text-[#FFF4D6]'
            : 'hover:bg-[#FDE7A8]/80'
        }`}
      >
        Var 1
      </button>
      <button
        type="button"
        onClick={() => switchVariant(2)}
        className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
          variant === 2
            ? 'bg-[#2A253E] text-[#FFF4D6]'
            : 'hover:bg-[#FDE7A8]/80'
        }`}
      >
        Var 2
      </button>
      <span className="mx-0.5 h-3 w-px bg-[#C9AE79]" />
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        className="cursor-pointer rounded-full px-2.5 py-1 hover:bg-[#FDE7A8]/80 transition-colors"
      >
        {paused ? 'Resume' : 'Pause'}
      </button>
    </div>
  );

  const ScreenComponent = variant === 2 ? LoadingScreenVar2 : LoadingScreenVar1;

  return (
    <ScreenComponent
      progress={progress}
      statusText={STATUS_MESSAGES[statusIndex]}
      controls={controls}
    />
  );
}
