// High quality medical silhouette profile SVG data URL for realistic orthodontic profile visualization
export const SAMPLE_PROFILE_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="%231e293b"/>
      <stop offset="100%" stop-color="%230f172a"/>
    </linearGradient>
    <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="%23e2e8f0" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="%23cbd5e1" stop-opacity="0.9"/>
    </linearGradient>
    <filter id="softShadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="%23000000" flood-opacity="0.25"/>
    </filter>
  </defs>

  <!-- Background grid mimicking clinical millimeter photography backdrop -->
  <rect width="800" height="1000" fill="url(%23bgGrad)"/>
  
  <g stroke="%23334155" stroke-width="0.7" opacity="0.35">
    <!-- Grid lines at 50px intervals -->
    <path d="M 0,100 H 800 M 0,200 H 800 M 0,300 H 800 M 0,400 H 800 M 0,500 H 800 M 0,600 H 800 M 0,700 H 800 M 0,800 H 800 M 0,900 H 800" />
    <path d="M 100,0 V 1000 M 200,0 V 1000 M 300,0 V 1000 M 400,0 V 1000 M 500,0 V 1000 M 600,0 V 1000 M 700,0 V 1000" />
  </g>

  <!-- Metric scale reference bar on side -->
  <g transform="translate(40, 100)" opacity="0.7">
    <rect x="0" y="0" width="6" height="200" fill="%230284c7" rx="3"/>
    <text x="14" y="15" fill="%2394a3b8" font-size="12" font-family="monospace">0 mm</text>
    <text x="14" y="105" fill="%2394a3b8" font-size="12" font-family="monospace">50 mm</text>
    <text x="14" y="200" fill="%2394a3b8" font-size="12" font-family="monospace">100 mm [Calibrated]</text>
  </g>

  <!-- Pediatric Facial Profile Soft-Tissue Contour (facing right) -->
  <!-- Aligned with normalized coordinates:
       Tr: (352, 120), G: (392, 240), N': (368, 330), Prn: (480, 450), 
       Cm: (432, 500), Sn: (392, 530), A': (384, 560), Ls: (424, 600), 
       St: (400, 635), Li: (408, 670), B': (368, 720), Pog': (392, 770), 
       Me': (368, 830), C: (232, 820)
  -->
  <g filter="url(%23softShadow)">
    <!-- Head back and cranium contour -->
    <path d="
      M 160,980 
      L 160,780 
      C 160,650 140,450 180,300 
      C 210,180 270,100 352,120
      C 370,160 385,200 392,240 
      C 385,280 375,305 368,330 
      C 375,360 430,420 480,450 
      C 460,480 445,495 432,500 
      C 415,505 400,518 392,530 
      C 386,545 382,555 384,560 
      C 390,570 415,585 424,600 
      C 416,615 405,628 400,635 
      C 404,648 412,658 408,670 
      C 395,685 372,705 368,720 
      C 374,740 388,755 392,770 
      C 394,795 382,820 368,830 
      C 340,845 280,840 232,820 
      C 220,860 215,920 210,980 
      Z" 
      fill="url(%2 skinGrad)" 
      stroke="%2394a3b8" 
      stroke-width="2.5" 
      stroke-linejoin="round"
      fill-opacity="0.22"
    />

    <!-- Ear silhouette -->
    <path d="M 230,460 C 255,440 275,470 265,510 C 255,540 240,560 225,550 C 215,540 220,500 230,460 Z" 
      fill="%23475569" 
      stroke="%2364748b" 
      stroke-width="1.5" 
      opacity="0.35"
    />

    <!-- Subtle eye orbit / brow outline -->
    <path d="M 330,340 C 350,335 370,345 380,355" stroke="%2364748b" stroke-width="2" fill="none" opacity="0.4"/>
    <path d="M 345,360 C 360,355 375,360 380,365" stroke="%23475569" stroke-width="1.5" fill="none" opacity="0.4"/>
  </g>

  <!-- Clinical watermark label -->
  <g transform="translate(480, 930)" opacity="0.5">
    <text x="0" y="0" fill="%2394a3b8" font-size="13" font-family="sans-serif" font-weight="600">STANDARD LATERAL FACIAL PROFILE</text>
    <text x="0" y="18" fill="%2364748b" font-size="11" font-family="sans-serif">True Horizontal / Natural Head Position (NHP)</text>
    <text x="0" y="34" fill="%230284c7" font-size="10" font-family="monospace">Cohort: 3–5 yr Preschool (Kerala Norm)</text>
  </g>
</svg>`;

