import React, { useState, useRef, useCallback } from 'react';
import {
  UploadCloud,
  FileImage,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Camera,
  Info
} from 'lucide-react';
import { Button } from '../common/Button';
import { CameraCaptureModal } from './CameraCaptureModal';
import { cn } from '../../utils/cn';

export interface UploadedImageData {
  file?: File;
  previewUrl: string;
  name: string;
  sizeKb: number;
  dimensions: { width: number; height: number };
}

export interface ImageUploaderProps {
  image: UploadedImageData | null;
  onImageChange: (data: UploadedImageData | null) => void;
  className?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  image,
  onImageChange,
  className
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);

  const isMobileDevice =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    (/Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && window.innerWidth < 1024));

  const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
  const MAX_SIZE_MB = 15;

  const processFile = useCallback((file: File) => {
    setErrorMessage(null);

    // Validate type (allow any standard image MIME captured by mobile device cameras)
    const isValidImageMime =
      ACCEPTED_TYPES.includes(file.type) || file.type.startsWith('image/');
    if (!isValidImageMime && !file.name.match(/\.(jpg|jpeg|png|webp|svg|heic|heif)$/i)) {
      setErrorMessage('Unsupported file format. Please upload a lateral facial profile in JPG, PNG, or WebP format.');
      return;
    }

    // Validate size
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`File exceeds ${MAX_SIZE_MB}MB limit. Please upload a compressed clinical photograph.`);
      return;
    }

    // Simulate upload progress
    setUploadProgress(10);
    const interval = setInterval(() => {
      setUploadProgress((p) => {
        if (!p || p >= 90) {
          clearInterval(interval);
          return 90;
        }
        return p + 25;
      });
    }, 80);

    const reader = new FileReader();
    reader.onerror = () => {
      clearInterval(interval);
      setUploadProgress(null);
      setErrorMessage('Could not read the selected photograph. Please try capturing or picking again.');
    };
    reader.onload = (e) => {
      const url = e.target?.result as string;
      const img = new Image();
      img.onerror = () => {
        clearInterval(interval);
        setUploadProgress(null);
        setErrorMessage('Unsupported or unreadable image format. Please use JPG, PNG, or WebP.');
      };
      img.onload = async () => {
        clearInterval(interval);
        const natW = img.naturalWidth || 800;
        const natH = img.naturalHeight || 1000;
        const isStandardWebType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
        const needsOptimization =
          file.size > 750 * 1024 || Math.max(natW, natH) > 1600 || !isStandardWebType;

        let finalFile: File = file;
        let finalUrl: string = url;
        let finalW = natW;
        let finalH = natH;
        let finalSizeKb = Math.max(1, Math.round(file.size / 1024));
        let finalName = file.name || `profile_${Date.now()}.jpg`;

        if (needsOptimization) {
          try {
            const scale = Math.min(1, 1600 / Math.max(natW, natH));
            const targetW = Math.max(1, Math.round(natW * scale));
            const targetH = Math.max(1, Math.round(natH * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, targetW, targetH);
              const compressedBlob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob((out) => resolve(out), 'image/jpeg', 0.88)
              );
              if (compressedBlob) {
                const jpgName = finalName.replace(/\.[^.]+$/, '') + '.jpg';
                finalFile = new File([compressedBlob], jpgName, { type: 'image/jpeg' });
                finalName = jpgName;
                finalUrl = canvas.toDataURL('image/jpeg', 0.88);
                finalW = targetW;
                finalH = targetH;
                finalSizeKb = Math.max(1, Math.round(compressedBlob.size / 1024));
              }
            }
          } catch {
            // Keep original decoded image if canvas re-encoding is unavailable
          }
        }

        setUploadProgress(100);
        setTimeout(() => {
          setUploadProgress(null);
          onImageChange({
            file: finalFile,
            previewUrl: finalUrl,
            name: finalName,
            sizeKb: finalSizeKb,
            dimensions: { width: finalW, height: finalH },
          });
        }, 150);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  }, [onImageChange]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  const handleOpenCamera = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isMobileDevice && mobileCameraInputRef.current) {
      mobileCameraInputRef.current.click();
      return;
    }
    setIsCameraOpen(true);
  };

  return (
    <div className={cn('space-y-3', className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        onChange={handleFileSelect}
        className="hidden"
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* When no image is uploaded */}
      {!image && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'group relative flex flex-col items-center justify-center p-5 sm:p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer select-none text-center',
            isDragging
              ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/30'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
          )}
        >
          {uploadProgress !== null ? (
            <div className="w-full max-w-xs space-y-2 py-6">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Reading & Validating Image...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">Simulating client-side buffer preparation</p>
            </div>
          ) : (
            <>
              <div className="w-14 h-14 mb-4 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-900 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
                <UploadCloud className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
                Upload Lateral Facial Profile Photograph
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mb-4">
                Drag and drop your clinical photograph here, or browse files from your computer.
                Supports JPG, PNG, WebP up to 15MB.
              </p>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="w-full sm:w-auto justify-center"
                >
                  Browse Files
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenCamera}
                  className="w-full sm:w-auto justify-center"
                >
                  <Camera className="w-3.5 h-3.5 mr-1.5 text-sky-600 dark:text-sky-400" />
                  Capture with Camera
                </Button>
              </div>
            </>
          )}

          {errorMessage && (
            <div className="mt-4 flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/50 p-2 rounded-lg border border-rose-200">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* When image preview is ready */}
      {image && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6 p-4 sm:p-5">
            {/* Image Preview Box */}
            <div className="relative w-full max-w-[200px] sm:w-44 h-52 sm:h-56 rounded-xl bg-slate-900 border border-slate-700/60 overflow-hidden flex-shrink-0 flex items-center justify-center group shadow-md">
              <img
                src={image.previewUrl}
                alt="Uploaded Profile Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white/90 text-xs h-7 px-2"
                >
                  Change
                </Button>
              </div>
            </div>

            {/* Metadata & Actions */}
            <div className="flex-1 w-full min-w-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-full">
                      {image.name}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ready for facial soft-tissue landmark extraction
                  </p>
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleOpenCamera}
                    title="Capture new photograph with camera"
                    className="flex-1 sm:flex-initial justify-center"
                  >
                    <Camera className="w-3.5 h-3.5 mr-1" />
                    Camera
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    title="Replace photograph"
                    className="flex-1 sm:flex-initial justify-center"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1" />
                    Replace
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onImageChange(null)}
                    title="Remove photograph"
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Technical Specifications Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Dimensions</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {image.dimensions.width} × {image.dimensions.height}px
                  </strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">File Size</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {image.sizeKb > 1024 ? `${(image.sizeKb / 1024).toFixed(1)} MB` : `${image.sizeKb} KB`}
                  </strong>
                </div>
                <div className="col-span-2 sm:col-span-1 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Aspect Ratio</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(image.dimensions.width / image.dimensions.height).toFixed(2)} : 1
                  </strong>
                </div>
              </div>

              <div className="flex items-start sm:items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                <span>Format verified for orthodontic lateral profile photogrammetry.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Webcam Capture Modal */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(capturedData) => {
          onImageChange(capturedData);
        }}
      />
    </div>
  );
};

