import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, Check, X, FlipHorizontal, AlertCircle, Smartphone } from 'lucide-react';
import { Button } from '../common/Button';
import { UploadedImageData } from './ImageUploader';

export interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageData: UploadedImageData) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef<number>(0);

  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isVideoReady, setIsVideoReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedFilename, setCapturedFilename] = useState<string | null>(null);
  const [facingRight, setFacingRight] = useState<boolean>(true);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [isInitializing, setIsInitializing] = useState<boolean>(false);

  const stopCameraStream = useCallback(() => {
    requestIdRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActiveStream(null);
    setIsVideoReady(false);
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
    try {
      await videoEl.play();
    } catch (playErr) {
      console.warn('Video play deferred until user interaction/metadata:', playErr);
    }
  }, []);

  // Ensure video element always receives the stream even across conditional re-renders
  useEffect(() => {
    if (activeStream && !capturedPreview && videoRef.current) {
      attachStreamToVideo(activeStream);
    }
  }, [activeStream, capturedPreview, attachStreamToVideo]);

  const startCameraStream = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setIsInitializing(true);
    setCameraError(null);
    setCapturedPreview(null);
    setCapturedBlob(null);
    setCapturedFilename(null);
    setIsVideoReady(false);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setActiveStream(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const secureHint =
          typeof window !== 'undefined' && !window.isSecureContext
            ? 'Live browser camera requires HTTPS (or localhost). Use "Device Camera" below instead.'
            : 'Live browser camera API is not available. Use "Device Camera" below to capture a photo.';
        throw new Error(secureHint);
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: cameraFacingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch (constraintErr: any) {
        // Fallback to unconstrained video if device rejects ideal facingMode/resolution
        if (
          constraintErr?.name === 'OverconstrainedError' ||
          constraintErr?.name === 'NotFoundError' ||
          constraintErr?.name === 'ConstraintNotSatisfiedError'
        ) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      // Discard stream if modal closed or user switched cameras while request was in flight
      if (reqId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      setActiveStream(stream);
      setHasCameraPermission(true);
      await attachStreamToVideo(stream);
    } catch (err: any) {
      if (reqId !== requestIdRef.current) return;
      console.error('Camera access error:', err);
      setHasCameraPermission(false);
      setCameraError(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Camera permission denied. Allow camera access in browser settings or use "Device Camera" below.'
          : err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'
            ? 'No live camera sensor detected. You can still capture using "Device Camera" below.'
            : err.name === 'NotReadableError'
              ? 'Camera is currently in use by another app or tab. Close it and tap Retry.'
              : err.message || 'Failed to initialize live camera.'
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setIsInitializing(false);
      }
    }
  }, [cameraFacingMode, attachStreamToVideo]);

  useEffect(() => {
    if (isOpen) {
      startCameraStream();
    } else {
      stopCameraStream();
      setCapturedPreview(null);
      setCapturedBlob(null);
      setCapturedFilename(null);
    }

    return () => {
      stopCameraStream();
    };
  }, [isOpen, startCameraStream, stopCameraStream]);

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedPreview(dataUrl);
    setCapturedFilename(null);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedBlob(blob);
        }
      },
      'image/jpeg',
      0.95
    );
  };

  // Native OS camera fallback handler (<input capture="environment" />)
  const handleNativeCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      if (url) {
        setCameraError(null);
        setCapturedBlob(file);
        setCapturedFilename(file.name);
        setCapturedPreview(url);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRetake = () => {
    setCapturedPreview(null);
    setCapturedBlob(null);
    setCapturedFilename(null);
    if (activeStream) {
      attachStreamToVideo(activeStream);
    } else {
      startCameraStream();
    }
  };

  const handleConfirmPhoto = () => {
    if (!capturedPreview) return;

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const filename = capturedFilename || `webcam_profile_${timestamp}.jpg`;
    const approxSizeKb = capturedBlob ? Math.max(1, Math.round(capturedBlob.size / 1024)) : 450;

    const file = capturedBlob
      ? capturedBlob instanceof File
        ? capturedBlob
        : new File([capturedBlob], filename, { type: 'image/jpeg' })
      : undefined;

    const img = new Image();
    img.onload = () => {
      onCapture({
        file,
        previewUrl: capturedPreview,
        name: filename,
        sizeKb: approxSizeKb,
        dimensions: {
          width: img.naturalWidth || 1280,
          height: img.naturalHeight || 720,
        },
        isSample: false,
      });
      onClose();
    };
    img.src = capturedPreview;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150">
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture={cameraFacingMode}
        onChange={handleNativeCameraFile}
        className="hidden"
      />

      <div className="relative w-full max-w-2xl my-auto max-h-[95dvh] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-y-auto flex flex-col text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-5 h-5 text-sky-400 shrink-0" />
            <h3 className="font-bold text-sm text-slate-100 truncate">
              Capture Lateral Profile Photograph
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="relative w-full aspect-[3/4] sm:aspect-video max-h-[58dvh] sm:max-h-none bg-black flex items-center justify-center overflow-hidden">
          {cameraError && !capturedPreview ? (
            <div className="p-5 sm:p-6 text-center space-y-3 max-w-md z-10">
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-950/80 border border-rose-800 text-rose-400 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-rose-300">Live Camera Unavailable</h4>
              <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={startCameraStream}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Retry Live Camera
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="bg-sky-600 hover:bg-sky-500"
                >
                  <Smartphone className="w-3.5 h-3.5 mr-1.5" />
                  Open Device Camera
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Live Video stays mounted so videoRef.current is always bound when getUserMedia resolves */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => setIsVideoReady(true)}
                onPlaying={() => setIsVideoReady(true)}
                className={`w-full h-full object-contain sm:object-cover ${capturedPreview ? 'hidden' : 'block'}`}
              />

              {/* Loading Overlay while initializing */}
              {isInitializing && !capturedPreview && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center space-y-2 z-20">
                  <div className="w-8 h-8 border-3 border-sky-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-slate-300">Connecting camera sensor...</p>
                </div>
              )}

              {/* Captured Frame Preview */}
              {capturedPreview && (
                <img
                  src={capturedPreview}
                  alt="Captured Profile"
                  className="w-full h-full object-contain"
                />
              )}

              {/* Alignment Silhouette Overlay (only during live preview) */}
              {!capturedPreview && !isInitializing && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <svg
                    viewBox="0 0 640 480"
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full opacity-60"
                    style={{
                      transform: facingRight ? 'scaleX(1)' : 'scaleX(-1)',
                    }}
                  >
                    {/* Natural Head Position (NHP) Horizontal True Level Line */}
                    <line
                      x1="40"
                      y1="240"
                      x2="600"
                      y2="240"
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                      strokeDasharray="6 4"
                      opacity="0.7"
                    />
                    {/* Vertical reference plumb line */}
                    <line
                      x1="320"
                      y1="40"
                      x2="320"
                      y2="440"
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                      strokeDasharray="6 4"
                      opacity="0.5"
                    />

                    {/* Pediatric Sagittal Profile Silhouette Guide */}
                    <path
                      d="M 280,70 Q 320,60 360,80 Q 395,100 400,140 Q 403,165 390,195 Q 380,210 395,230 Q 405,245 420,250 Q 405,260 395,270 Q 390,285 410,295 Q 395,305 385,320 Q 390,345 375,365 Q 355,385 320,385 Q 290,380 270,360 L 260,420"
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                    />

                    {/* Landmark Guide Markers */}
                    <circle cx="395" cy="195" r="4" fill="#38bdf8" />
                    <text x="405" y="198" fill="#38bdf8" fontSize="11" fontFamily="sans-serif">
                      Glabella (GLA)
                    </text>

                    <circle cx="380" cy="210" r="4" fill="#38bdf8" />
                    <text x="325" y="213" fill="#38bdf8" fontSize="11" fontFamily="sans-serif">
                      Nasion (N)
                    </text>

                    <circle cx="395" cy="270" r="4" fill="#38bdf8" />
                    <text x="320" y="273" fill="#38bdf8" fontSize="11" fontFamily="sans-serif">
                      Subnasale (SN)
                    </text>

                    <circle cx="385" cy="320" r="4" fill="#38bdf8" />
                    <text x="400" y="323" fill="#38bdf8" fontSize="11" fontFamily="sans-serif">
                      Pogonion (POG)
                    </text>
                  </svg>

                  {/* Positioning instructions pill */}
                  <div className="hidden sm:block absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700/80 text-[11px] font-medium text-slate-300 backdrop-blur-md whitespace-nowrap">
                    Align patient's profile with the guide outline • Natural Head Position (NHP)
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 bg-slate-900 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {!capturedPreview && !cameraError && (
              <>
                <button
                  type="button"
                  onClick={() => setFacingRight((prev) => !prev)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  title="Switch alignment orientation"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Facing {facingRight ? 'Right' : 'Left'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCameraFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  title="Switch between rear and front camera"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{cameraFacingMode === 'environment' ? 'Rear Cam' : 'Front Cam'}</span>
                </button>
              </>
            )}
            {!capturedPreview && (
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-300 hover:text-white bg-sky-950/70 hover:bg-sky-900 border border-sky-800/70 transition-colors"
                title="Capture using your phone's native camera app"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="sm:hidden">Device Cam</span>
                <span className="hidden sm:inline">Device Camera App</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {capturedPreview ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={handleRetake}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  Retake Photo
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={handleConfirmPhoto}>
                  <Check className="w-4 h-4 mr-1" />
                  Use This Photograph
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleCaptureSnapshot}
                  disabled={!hasCameraPermission || isInitializing || !isVideoReady}
                  className="bg-sky-600 hover:bg-sky-500 shadow-lg shadow-sky-600/30"
                >
                  <Camera className="w-4 h-4 mr-1.5" />
                  Capture Photo
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

