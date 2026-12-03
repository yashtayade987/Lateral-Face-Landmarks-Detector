import React, { useEffect, useRef, useState } from 'react';
import heroPoster from '../../assets/hero-poster.png';

interface HeroScrollVideoProps {
  activeVoicePrompt?: string;
  setActiveVoicePrompt?: (val: string) => void;
}

const TOTAL_FRAMES = 94;

/**
 * 60-120 FPS Ultra-Smooth Video Scroll Scrub Engine
 * - Plays smoothly like a real video while scrolling through all 94 continuous frames
 * - Zero jumping between keyframes
 * - Nearest-neighbor frame interpolation while frames stream in
 * - Seamless white background canvas integration
 * - Preloaded frame cache + Canvas hardware acceleration
 */
export const HeroScrollVideo: React.FC<HeroScrollVideoProps> = () => {
  const trackRef = useRef<HTMLDivElement>(null);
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

  // Preload all 94 frames in the background
  useEffect(() => {
    let isCancelled = false;
    const images: HTMLImageElement[] = [];
    let loadedCount = 0;

    for (let i = 0; i < TOTAL_FRAMES; i++) {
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

      images.push(img);
    }
    framesRef.current = images;

    return () => {
      isCancelled = true;
    };
  }, []);

  // Track scroll position across the hero track
  useEffect(() => {
    const handleScroll = () => {
      if (!trackRef.current) return;

      const rect = trackRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const headerOffset = 64;

      // Track distance calculation matching Framer ScrollMedia
      const totalDistance = Math.max(1, rect.height - viewportHeight);
      const scrolled = headerOffset - rect.top;

      const progress = Math.max(0, Math.min(1, scrolled / totalDistance));
      targetProgressRef.current = progress;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // Native 60-120 FPS render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current as (HTMLVideoElement & { fastSeek?: (t: number) => void }) | null;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animId: number;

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
    };
  }, []);

  return (
    <div
      ref={trackRef}
      className="relative w-full h-[110svh] sm:h-[170vh] select-none"
    >
      {/* Sticky presentation stage positioned comfortably below the navigation header */}
      <div className="sticky top-[56px] sm:top-[64px] w-full flex flex-col items-center overflow-hidden pt-0 sm:pt-4">
        {/* Video Canvas Frame - Crops cleanly to center portrait+phone ([30%, 73%]) on phones so side labels never clip at screen edges */}
        <div className="relative w-full flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1920}
            height={960}
            className="w-[235vw] h-auto max-w-none shrink-0 -translate-x-[1.5%] sm:translate-x-0 sm:w-full sm:h-auto sm:max-w-full block select-none bg-white"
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
  );
};
