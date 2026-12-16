import React, { useEffect, useRef, useState } from 'react';
import heroPoster from '../../assets/hero-poster.png';

interface HeroScrollVideoProps {
  activeVoicePrompt?: string;
  setActiveVoicePrompt?: (val: string) => void;
  headerHeightMobile?: number;
  headerHeightDesktop?: number;
  scrollLengthMobile?: number;
  children?: React.ReactNode;
}

const TOTAL_FRAMES = 94;

/**
 * 60-120 FPS Ultra-Smooth Video Scroll Scrub Engine
 * - On mobile (< 640px), pins the entire hero (headline + video) in place until 100% of the video scrolls
 * - Preloaded 94-frame cache + hardware-accelerated canvas with iOS-primed MP4 fallback
 */
export const HeroScrollVideo: React.FC<HeroScrollVideoProps> = ({
  headerHeightMobile = 56,
  headerHeightDesktop = 64,
  scrollLengthMobile = 280,
  children,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const mobileStickyRef = useRef<HTMLDivElement>(null);
  const desktopTrackRef = useRef<HTMLDivElement>(null);
  const desktopStickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Smooth scroll interpolation tracking
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastTickRef = useRef(performance.now());
  const lastDrawnFrameRef = useRef(-1);

  // Preloaded frame memory cache for instantaneous 60-120fps scrubbing
  const framesRef = useRef<HTMLImageElement[]>([]);
  const [, setFramesLoaded] = useState(false);

  // Preload frames with keyframe priority first so mobile connections show scrubbing immediately
  useEffect(() => {
    let isCancelled = false;
    const images: HTMLImageElement[] = new Array(TOTAL_FRAMES);
    let loadedCount = 0;

    const loadOrder: number[] = [];
    for (let i = 0; i < TOTAL_FRAMES; i += 4) loadOrder.push(i);
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      if (i % 4 !== 0) loadOrder.push(i);
    }

    const loadFrame = (i: number) => {
      const img = new Image();
      const frameNum = String(i).padStart(3, '0');
      img.src = `/frames/frame_${frameNum}.webp`;

      img.onload = () => {
        if (isCancelled) return;
        loadedCount++;

        // Draw initial frame as soon as frame 0 loads if nothing drawn yet
        if (i === 0 && canvasRef.current && lastDrawnFrameRef.current === -1) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            ctx.drawImage(img, 0, 0, canvasRef.current.width, canvasRef.current.height);
            lastDrawnFrameRef.current = 0;
          }
        }

        if (loadedCount >= 1) {
          setFramesLoaded(true);
        }
      };

      images[i] = img;
    };

    for (const idx of loadOrder) {
      loadFrame(idx);
    }
    framesRef.current = images;

    return () => {
      isCancelled = true;
    };
  }, []);

  // Native 60-120 FPS render loop reading live scroll geometry every frame (reliable on iOS/Android touch momentum)
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current as (HTMLVideoElement & { fastSeek?: (t: number) => void }) | null;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animId: number;

    // Prime fallback video for iOS Safari so seeked frames paint immediately if frames are still loading
    const prime = () => {
      if (video) {
        video.play().then(() => video.pause()).catch(() => {});
      }
    };
    prime();
    window.addEventListener('touchstart', prime, { once: true });

    // Draw initial poster frame immediately
    const posterImg = new Image();
    posterImg.src = heroPoster;
    const drawPoster = () => {
      if (lastDrawnFrameRef.current === -1 && canvas) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(posterImg, 0, 0, canvas.width, canvas.height);
      }
    };

    if (posterImg.complete) {
      drawPoster();
    } else {
      posterImg.onload = drawPoster;
    }

    const renderLoop = (time: number) => {
      const dt = Math.min(64, time - lastTickRef.current);
      lastTickRef.current = time;

      const isMobile = window.innerWidth < 640;
      if (isMobile && sectionRef.current && mobileStickyRef.current) {
        const { top, height } = sectionRef.current.getBoundingClientRect();
        const pinned = mobileStickyRef.current.offsetHeight;
        const span = Math.max(220, height - pinned);
        targetProgressRef.current = Math.max(0, Math.min(1, (headerHeightMobile - top) / span));
      } else if (desktopTrackRef.current && desktopStickyRef.current) {
        const { top, height } = desktopTrackRef.current.getBoundingClientRect();
        const pinned = desktopStickyRef.current.offsetHeight;
        const span = Math.max(220, height - pinned);
        targetProgressRef.current = Math.max(0, Math.min(1, (headerHeightDesktop - top) / span));
      }

      // Responsive exponential easing for buttery video motion
      const factor = 1 - Math.exp(-dt / 28);
      currentProgressRef.current +=
        (targetProgressRef.current - currentProgressRef.current) * factor;

      const frameIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.max(0, Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1)))
      );

      // Find target frame or closest loaded frame
      let targetImg = framesRef.current[frameIndex];
      if (!targetImg || !targetImg.complete || targetImg.naturalWidth === 0) {
        for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
          const down = framesRef.current[frameIndex - offset];
          if (down && down.complete && down.naturalWidth > 0) {
            targetImg = down;
            break;
          }
          const up = framesRef.current[frameIndex + offset];
          if (up && up.complete && up.naturalWidth > 0) {
            targetImg = up;
            break;
          }
        }
      }

      if (targetImg && targetImg.complete && targetImg.naturalWidth > 0) {
        if (lastDrawnFrameRef.current !== frameIndex) {
          ctx.drawImage(targetImg, 0, 0, canvas.width, canvas.height);
          lastDrawnFrameRef.current = frameIndex;
        }
      } else if (video && video.duration && !isNaN(video.duration)) {
        // Fallback to all-intra video
        const targetTime = currentProgressRef.current * video.duration;
        if (Math.abs(video.currentTime - targetTime) > 0.015) {
          if (typeof video.fastSeek === 'function') {
            video.fastSeek(targetTime);
          } else {
            video.currentTime = targetTime;
          }
        }
        if (lastDrawnFrameRef.current !== frameIndex && video.readyState >= 2) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          lastDrawnFrameRef.current = frameIndex;
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('touchstart', prime);
    };
  }, [headerHeightMobile, headerHeightDesktop]);

  return (
    <section
      ref={sectionRef}
      style={{ ['--hero-scroll-len' as string]: `${scrollLengthMobile}svh` }}
      className="relative w-full h-[var(--hero-scroll-len)] sm:h-auto select-none"
    >
      {/* Mobile: full-viewport sticky stage holding both headline + video until video completes */}
      <div
        ref={mobileStickyRef}
        className="sticky top-[56px] h-[calc(100svh-56px)] flex flex-col overflow-hidden bg-white sm:static sm:h-auto sm:block sm:overflow-visible"
      >
        {children && <div className="shrink-0 relative z-10">{children}</div>}

        {/* Desktop: dedicated scroll track & sticky video stage */}
        <div
          ref={desktopTrackRef}
          className="flex-1 min-h-0 flex items-center justify-center sm:block sm:w-full sm:h-[180vh] sm:min-h-[1350px] sm:relative"
        >
          <div
            ref={desktopStickyRef}
            className="w-full h-full flex items-center justify-center sm:block sm:h-auto sm:sticky sm:top-[64px] sm:pt-4 overflow-hidden"
          >
            {/* Video Canvas Frame - Crops cleanly to center portrait+phone ([30%, 73%]) on phones so side labels never clip at screen edges */}
            <div className="relative w-full h-full sm:h-auto flex items-center justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                width={1920}
                height={960}
                className="h-full w-auto max-w-none max-h-[115vw] -translate-x-[1.5%] sm:translate-x-0 sm:w-full sm:h-auto sm:max-h-none sm:max-w-full block select-none bg-white"
                style={{ aspectRatio: '1920 / 960' }}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white via-white/70 to-transparent sm:hidden" />

              {/* Fallback All-Intra video element (kept in DOM with zero opacity so decoder stays active) */}
              <video
                ref={videoRef}
                src="/hero-video.mp4"
                poster={heroPoster}
                playsInline
                muted
                preload="auto"
                disablePictureInPicture
                disableRemotePlayback
                style={{
                  position: 'absolute',
                  opacity: 0,
                  pointerEvents: 'none',
                  width: 1,
                  height: 1,
                  zIndex: -1,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
