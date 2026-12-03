import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, Check, X, FlipHorizontal, AlertCircle } from 'lucide-react';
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

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [facingRight, setFacingRight] = useState<boolean>(true);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [isInitializing, setIsInitializing] = useState<boolean>(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCameraStream = useCallback(async () => {
    setIsInitializing(true);
    setCameraError(null);
    setCapturedPreview(null);
    setCapturedBlob(null);

    stopCameraStream();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: cameraFacingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setHasCameraPermission(true);
    } catch (err: any) {
      console.error('Camera access error:', err);
      setHasCameraPermission(false);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : err.message || 'Failed to initialize camera.'
      );
    } finally {
      setIsInitializing(false);
    }
  }, [stopCameraStream, cameraFacingMode]);

  useEffect(() => {
    if (isOpen) {
      startCameraStream();
    } else {
      stopCameraStream();
      setCapturedPreview(null);
      setCapturedBlob(null);
    }

    return () => {
      stopCameraStream();
    };
  }, [isOpen, startCameraStream, stopCameraStream]);

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedPreview(dataUrl);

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

  const handleRetake = () => {
    setCapturedPreview(null);
    setCapturedBlob(null);
    if (videoRef.current && streamRef.current) {
      videoRef.current.play().catch(console.error);
    }
  };

  const handleConfirmPhoto = () => {
    if (!capturedPreview) return;

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const filename = `webcam_profile_${timestamp}.jpg`;
    const approxSizeKb = capturedBlob ? Math.round(capturedBlob.size / 1024) : 450;

    const file = capturedBlob
      ? new File([capturedBlob], filename, { type: 'image/jpeg' })
      : undefined;

    // Determine natural dimensions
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
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="relative w-full aspect-[4/3] sm:aspect-video max-h-[55dvh] sm:max-h-none bg-black flex items-center justify-center overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center space-y-3 max-w-md">
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-950/80 border border-rose-800 text-rose-400 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-rose-300">Camera Unavailable</h4>
              <p className="text-xs text-slate-400">{cameraError}</p>
              <Button variant="outline" size="sm" onClick={startCameraStream} className="mt-2">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Retry Camera
              </Button>
            </div>
          ) : isInitializing ? (
            <div className="text-center space-y-2">
              <div className="w-8 h-8 mx-auto border-3 border-sky-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Connecting camera sensor...</p>
            </div>
          ) : (
            <>
              {/* Live Video */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${capturedPreview ? 'hidden' : 'block'}`}
              />

              {/* Captured Frame Preview */}
              {capturedPreview && (
                <img
                  src={capturedPreview}
                  alt="Captured Profile"
                  className="w-full h-full object-cover"
                />
              )}

              {/* Alignment Silhouette Overlay (only during live preview) */}
              {!capturedPreview && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <svg
                    viewBox="0 0 640 480"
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
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {capturedPreview ? (
              <>
                <Button variant="outline" size="sm" onClick={handleRetake}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  Retake Photo
                </Button>
                <Button variant="primary" size="sm" onClick={handleConfirmPhoto}>
                  <Check className="w-4 h-4 mr-1" />
                  Use This Photograph
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCaptureSnapshot}
                  disabled={!hasCameraPermission || isInitializing}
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

