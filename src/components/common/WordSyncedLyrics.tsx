import React, { useEffect, useRef, useState, useMemo } from 'react';

// Custom inline SVG icons matching the Lóvi video and DESIGN.md specification
const TargetIcon: React.FC<{ active: number }> = ({ active }) => (
  <span
    className="inline-flex items-center justify-center align-middle mx-1.5 transition-all duration-200"
    style={{
      opacity: 0.25 + active * 0.75,
      transform: `scale(${0.92 + active * 0.18})`,
    }}
  >
    <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
      <circle cx="12" cy="12" r="10" stroke="#9f73e6" strokeWidth="2" strokeOpacity={0.3 + active * 0.5} />
      <circle cx="12" cy="12" r="6" stroke="#9f73e6" strokeWidth="2" strokeOpacity={0.5 + active * 0.5} />
      <circle cx="12" cy="12" r="2.5" fill={active > 0.5 ? '#151581' : '#a1a1cd'} />
    </svg>
  </span>
);

const PlanetIcon: React.FC<{ active: number }> = ({ active }) => (
  <span
    className="inline-flex items-center justify-center align-middle mx-1.5 transition-all duration-200"
    style={{
      opacity: 0.25 + active * 0.75,
      transform: `scale(${0.92 + active * 0.18})`,
    }}
  >
    <svg viewBox="0 0 28 24" className="w-6 h-5 sm:w-7 sm:h-6" fill="none">
      <ellipse cx="14" cy="12" rx="6" ry="6" fill={active > 0.4 ? 'url(#planetGradActive)' : '#a1a1cd'} />
      <ellipse cx="14" cy="12" rx="12" ry="3.5" stroke="#9f73e6" strokeWidth="1.6" strokeOpacity={0.3 + active * 0.6} />
      <defs>
        <linearGradient id="planetGradActive" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cba6ff" />
          <stop offset="100%" stopColor="#9f73e6" />
        </linearGradient>
      </defs>
    </svg>
  </span>
);

const SparkleIcon: React.FC<{ active: number }> = ({ active }) => (
  <span
    className="inline-flex items-center justify-center align-middle mx-1.5 transition-all duration-200"
    style={{
      opacity: 0.25 + active * 0.75,
      transform: `scale(${0.92 + active * 0.18})`,
    }}
  >
    <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill={active > 0.4 ? 'url(#sparkleGradActive)' : '#a1a1cd'}>
      <path d="M12 2C12 7.5 7.5 12 2 12C7.5 12 12 16.5 12 22C12 16.5 16.5 12 22 12C16.5 12 12 7.5 12 2Z" />
      <defs>
        <linearGradient id="sparkleGradActive" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#de62de" />
          <stop offset="100%" stopColor="#9f73e6" />
        </linearGradient>
      </defs>
    </svg>
  </span>
);

type Token = { type: 'word'; text: string } | { type: 'icon'; name: 'target' | 'planet' | 'sparkle' };

const PARAGRAPH_1: Token[] = [
  { type: 'word', text: 'Lóvi' },
  { type: 'word', text: 'is' },
  { type: 'word', text: 'a' },
  { type: 'word', text: 'comprehensive' },
  { type: 'word', text: 'approach' },
  { type: 'word', text: 'to' },
  { type: 'word', text: 'orthodontic' },
  { type: 'word', text: 'profile' },
  { type: 'word', text: 'analysis.' },
];

const PARAGRAPH_2: Token[] = [
  { type: 'word', text: 'Detect' },
  { type: 'icon', name: 'target' },
  { type: 'word', text: '14' },
  { type: 'word', text: 'canonical' },
  { type: 'word', text: 'landmarks,' },
  { type: 'word', text: 'compute' },
  { type: 'word', text: '10' },
  { type: 'word', text: 'normative' },
  { type: 'word', text: 'orthodontic' },
  { type: 'word', text: 'angles,' },
  { type: 'word', text: 'evaluate' },
  { type: 'word', text: 'profile' },
  { type: 'word', text: 'divergence' },
  { type: 'word', text: 'with' },
  { type: 'icon', name: 'planet' },
  { type: 'word', text: 'AI' },
  { type: 'word', text: 'scanner,' },
  { type: 'word', text: 'verify' },
  { type: 'word', text: 'clinical' },
  { type: 'icon', name: 'sparkle' },
  { type: 'word', text: 'soft-tissue' },
  { type: 'word', text: 'harmony.' },
];

const PARAGRAPH_3: Token[] = [
  { type: 'word', text: 'Empower' },
  { type: 'word', text: 'diagnosis' },
  { type: 'word', text: 'and' },
  { type: 'word', text: 'certified' },
  { type: 'word', text: 'clinical' },
  { type: 'word', text: 'reports' },
  { type: 'word', text: 'with' },
  { type: 'icon', name: 'sparkle' },
  { type: 'word', text: 'science-backed' },
  { type: 'word', text: 'AI.' },
];

/**
 * High-performance 60-120fps Word-Synced Scroll Lyrics Engine
 * Synchronizes every word and icon individually to the scroll progression.
 */
export const WordSyncedLyrics: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const [smoothProgress, setSmoothProgress] = useState(0);

  // Read live scroll geometry inside RAF loop so iOS/Android touch momentum scrolls smoothly
  useEffect(() => {
    let animId: number;

    const loop = () => {
      if (trackRef.current) {
        const rect = trackRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const isMobile = window.innerWidth < 640;

        if (isMobile) {
          // On compact mobile screens, start revealing smoothly as text enters the lower half of screen
          const startTop = viewportHeight * 0.72;
          const totalDistance = Math.max(360, startTop + rect.height * 0.45);
          const scrolled = startTop - rect.top;
          targetProgressRef.current = Math.max(0, Math.min(1, scrolled / totalDistance));
        } else {
          const totalDistance = Math.max(200, rect.height - viewportHeight * 0.65);
          const scrolled = -rect.top + viewportHeight * 0.25;
          targetProgressRef.current = Math.max(0, Math.min(1, scrolled / totalDistance));
        }
      }

      const diff = targetProgressRef.current - currentProgressRef.current;
      if (Math.abs(diff) > 0.0005) {
        currentProgressRef.current += diff * 0.18;
        setSmoothProgress(currentProgressRef.current);
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Compute activation for each token in a paragraph given its time window
  const renderTokens = (
    tokens: Token[],
    startRange: number,
    endRange: number,
    isHeadline = false
  ) => {
    const total = tokens.length;
    const step = (endRange - startRange) / (total || 1);

    return tokens.map((token, idx) => {
      const tokenStart = startRange + idx * step;
      const tokenEnd = tokenStart + step * 1.15;
      const rawActive = (smoothProgress - tokenStart) / (tokenEnd - tokenStart);
      const active = Math.max(0, Math.min(1, rawActive));

      if (token.type === 'icon') {
        if (token.name === 'target') return <TargetIcon key={idx} active={active} />;
        if (token.name === 'planet') return <PlanetIcon key={idx} active={active} />;
        return <SparkleIcon key={idx} active={active} />;
      }

      // Word element with precise word-synced color & opacity
      return (
        <span
          key={idx}
          className="inline-block mr-[0.28em] transition-colors duration-150"
          style={{
            color: active > 0.5 ? '#151581' : '#a1a1cd',
            opacity: 0.22 + active * 0.78,
            fontWeight: isHeadline ? 400 : active > 0.5 ? 500 : 400,
          }}
        >
          {token.text}
        </span>
      );
    });
  };

  return (
    <div
      ref={trackRef}
      className="relative w-full h-[58vh] min-h-[430px] sm:h-[210vh] sm:min-h-0 select-none"
    >
      {/* Sticky reading stage pinned comfortably in viewport */}
      <div className="sticky top-[10vh] sm:top-[22vh] w-full max-w-3xl mx-auto px-3 sm:px-6">
        <div className="space-y-5 sm:space-y-12 text-left">
          {/* Paragraph 1: Headline Statement (0.00 to 0.22) */}
          <h2 className="font-display text-[23px] sm:text-4xl md:text-5xl leading-[1.15] sm:leading-[1.12] tracking-tight">
            {renderTokens(PARAGRAPH_1, 0.0, 0.24, true)}
          </h2>

          {/* Paragraph 2: Core feature statement with inline icons (0.24 to 0.72) */}
          <p className="font-display text-[19px] sm:text-3xl md:text-4xl leading-[1.3] sm:leading-[1.28] tracking-tight">
            {renderTokens(PARAGRAPH_2, 0.24, 0.72)}
          </p>

          {/* Paragraph 3: AI Questions / Certification (0.72 to 1.00) */}
          <p className="font-display text-[19px] sm:text-3xl md:text-4xl leading-[1.3] sm:leading-[1.28] tracking-tight">
            {renderTokens(PARAGRAPH_3, 0.72, 1.0)}
          </p>
        </div>
      </div>
    </div>
  );
};
