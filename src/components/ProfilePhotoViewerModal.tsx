import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Camera,
  Crop,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Check,
  Loader2,
  User,
  AlertCircle,
} from 'lucide-react';
import type { Language, UserProfile } from '../types';
import { useAndroidBackHandler } from '../utils/androidBack';

interface ProfilePhotoViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  lang: Language;
  onUpdateAvatar: (avatarUrl: string) => Promise<void>;
  onShowToast?: (msg: string) => void;
}

export const ProfilePhotoViewerModal: React.FC<ProfilePhotoViewerModalProps> = ({
  isOpen,
  onClose,
  user,
  lang,
  onUpdateAvatar,
  onShowToast,
}) => {
  const [mode, setMode] = useState<'view' | 'crop'>('view');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [confirmingRemove, setConfirmingRemove] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Dragging state
  const dragRef = useRef<{
    isDragging: boolean;
    startX: number;
    startY: number;
    initialPanX: number;
    initialPanY: number;
    lastTouchDist?: number;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    initialPanX: 0,
    initialPanY: 0,
  });

  // Reset when opened
  useEffect(() => {
    if (isOpen) {
      setMode('view');
      setCropImageSrc(null);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setRotation(0);
      setError(null);
      setIsSaving(false);
      setConfirmingRemove(false);
    }
  }, [isOpen]);

  useAndroidBackHandler(isOpen, () => {
    if (confirmingRemove) {
      setConfirmingRemove(false);
      return true;
    }
    if (mode === 'crop') {
      setMode('view');
      return true;
    }
    onClose();
    return true;
  });

  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  // Handle image selection from file picker
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError(
        lang === 'bm'
          ? 'Sila pilih fail imej yang sah (JPG, PNG, WebP).'
          : 'Please select a valid image file (JPG, PNG, WebP).',
      );
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError(
        lang === 'bm'
          ? 'Saiz fail melebihi 8MB. Sila pilih imej yang lebih kecil.'
          : 'File size exceeds 8MB. Please select a smaller image.',
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropImageSrc(reader.result);
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setRotation(0);
        setError(null);
        setMode('crop');
      }
    };
    reader.onerror = () => {
      setError(lang === 'bm' ? 'Gagal membaca fail imej.' : 'Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  // Open cropper for existing photo
  const handleCropExisting = () => {
    if (!user.avatarUrl) return;
    setCropImageSrc(user.avatarUrl);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setError(null);
    setMode('crop');
  };

  // Remove photo (confirmed inline without window.confirm)
  const handleRemovePhoto = async () => {
    setIsSaving(true);
    try {
      await onUpdateAvatar('');
      onShowToast?.(
        lang === 'bm' ? 'Foto profil berjaya dipadam' : 'Profile photo removed',
      );
      setConfirmingRemove(false);
      onClose();
    } catch {
      setError(
        lang === 'bm' ? 'Gagal memadam foto profil.' : 'Failed to remove profile photo.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Dragging handlers for crop viewport
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      initialPanX: pan.x,
      initialPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.initialPanX + dx,
      y: dragRef.current.initialPanY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.isDragging) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore capture error
      }
      dragRef.current.isDragging = false;
    }
  };

  // Wheel zoom handler
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) => Math.min(3.5, Math.max(1, Math.round((prev + delta) * 10) / 10)));
  };

  // Rotate 90 degrees
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Reset adjustments
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
  };

  // Export cropped avatar
  const handleApplyCrop = useCallback(async () => {
    if (!cropImageSrc || !imageRef.current || !containerRef.current) return;
    setIsSaving(true);
    setError(null);

    try {
      const img = imageRef.current;
      const container = containerRef.current;
      const rect = container.getBoundingClientRect();
      const viewportSize = Math.min(rect.width, rect.height);

      const targetSize = 512;
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Fill transparent background with crisp white or dark
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetSize, targetSize);

      ctx.save();
      // Move to center of canvas
      ctx.translate(targetSize / 2, targetSize / 2);
      ctx.rotate((rotation * Math.PI) / 180);

      const scaleFactor = targetSize / viewportSize;
      ctx.scale(zoom * scaleFactor, zoom * scaleFactor);

      // Pan offset scaled
      // Notice pan.x and pan.y are in viewport pixels
      const drawPanX = pan.x / zoom;
      const drawPanY = pan.y / zoom;

      // Calculate natural image aspect ratio
      const naturalWidth = img.naturalWidth || 512;
      const naturalHeight = img.naturalHeight || 512;

      // Fit image into viewportSize initially
      const imgAspect = naturalWidth / naturalHeight;
      let fitW = viewportSize;
      let fitH = viewportSize;
      if (imgAspect > 1) {
        fitH = viewportSize;
        fitW = viewportSize * imgAspect;
      } else {
        fitW = viewportSize;
        fitH = viewportSize / imgAspect;
      }

      ctx.drawImage(
        img,
        drawPanX - fitW / 2,
        drawPanY - fitH / 2,
        fitW,
        fitH,
      );

      ctx.restore();

      // Export as high quality JPEG
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

      await onUpdateAvatar(dataUrl);
      onShowToast?.(
        lang === 'bm'
          ? 'Foto profil berjaya dikemas kini!'
          : 'Profile photo updated successfully!',
      );
      onClose();
    } catch (err) {
      setError(
        lang === 'bm'
          ? 'Gagal memproses foto. Sila cuba lagi.'
          : 'Failed to process photo. Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }, [cropImageSrc, lang, onClose, onShowToast, onUpdateAvatar, pan, rotation, zoom]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bm' ? 'Foto Profil' : 'Profile Photo'}
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none animate-in fade-in duration-200"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* TOP HEADER */}
      <header className="w-full max-w-xl mx-auto flex items-center justify-between py-2 text-white z-10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
            onClick={() => {
              if (mode === 'crop') {
                setMode('view');
              } else {
                onClose();
              }
            }}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center text-white"
          >
            <X size={20} />
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {mode === 'crop'
                ? lang === 'bm'
                  ? 'Laraskan & Potong Foto'
                  : 'Crop & Adjust Photo'
                : user.name}
            </h2>
            <p className="text-xs text-white/70 truncate">
              {mode === 'crop'
                ? lang === 'bm'
                  ? 'Seret untuk ubah kedudukan · Zum untuk saiz'
                  : 'Drag to position · Zoom to resize'
                : user.campus || user.email}
            </p>
          </div>
        </div>

        {mode === 'crop' && (
          <button
            type="button"
            disabled={isSaving}
            onClick={handleApplyCrop}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Check size={16} />
            )}
            <span>{lang === 'bm' ? 'Gunakan' : 'Done'}</span>
          </button>
        )}
      </header>

      {/* Error Alert if any */}
      {error && (
        <div className="w-full max-w-md mx-auto my-1 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-bold underline"
          >
            OK
          </button>
        </div>
      )}

      {/* CENTER VIEWPORT */}
      <main className="flex-1 flex items-center justify-center min-h-0 my-2">
        {mode === 'view' ? (
          /* WHATSAPP-STYLE LIGHTBOX PREVIEW */
          <div className="flex flex-col items-center justify-center gap-4 max-w-sm sm:max-w-md w-full">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-2xl overflow-hidden bg-neutral-900 border border-white/20 shadow-2xl flex items-center justify-center">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-full h-full object-cover select-none"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-white/60">
                  <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center text-3xl font-extrabold text-white">
                    {userInitials || <User size={40} />}
                  </div>
                  <p className="text-xs font-medium text-white/50">
                    {lang === 'bm' ? 'Tiada foto profil' : 'No profile photo'}
                  </p>
                </div>
              )}
            </div>
            <p className="text-xs text-white/60 text-center px-4">
              {lang === 'bm'
                ? 'Foto profil dipaparkan pada semua transaksi, bil kongsi, dan tetapan akaun anda.'
                : 'Profile photo is displayed across your transactions, split bills, and account settings.'}
            </p>
          </div>
        ) : (
          /* INTERACTIVE CROP VIEWPORT */
          <div className="flex flex-col items-center justify-center gap-4 w-full max-w-md">
            {/* Cropping Stage with circular overlay */}
            <div
              ref={containerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden bg-neutral-950 border border-white/25 shadow-2xl cursor-grab active:cursor-grabbing touch-none select-none flex items-center justify-center"
            >
              {/* Scaled & Panned Image */}
              {cropImageSrc && (
                <img
                  ref={imageRef}
                  src={cropImageSrc}
                  alt="Crop preview"
                  draggable={false}
                  className="absolute max-w-none pointer-events-none transition-transform duration-75"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                />
              )}

              {/* WhatsApp-Style Circular Mask Overlay */}
              <div className="absolute inset-0 pointer-events-none">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <mask id="crop-mask">
                      <rect width="100" height="100" fill="white" />
                      <circle cx="50" cy="50" r="46" fill="black" />
                    </mask>
                  </defs>
                  {/* Dark outer shroud */}
                  <rect width="100" height="100" fill="rgba(0,0,0,0.6)" mask="url(#crop-mask)" />
                  {/* Subtle 3x3 framing grid */}
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="rgba(255,255,255,0.7)"
                    strokeWidth="0.75"
                  />
                  <line
                    x1="34"
                    y1="6"
                    x2="34"
                    y2="94"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                  />
                  <line
                    x1="66"
                    y1="6"
                    x2="66"
                    y2="94"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                  />
                  <line
                    x1="6"
                    y1="34"
                    x2="94"
                    y2="34"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                  />
                  <line
                    x1="6"
                    y1="66"
                    x2="94"
                    y2="66"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                  />
                </svg>
              </div>
            </div>

            {/* Interactive Zoom & Rotate Controls */}
            <div className="w-full px-4 flex flex-col gap-3">
              {/* Zoom Slider */}
              <div className="flex items-center gap-3 bg-white/10 px-3.5 py-2 rounded-xl text-white">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.2) * 10) / 10))}
                  className="p-1 hover:bg-white/20 rounded-lg active:scale-95 transition-all"
                >
                  <ZoomOut size={16} />
                </button>
                <input
                  type="range"
                  min="1"
                  max="3.5"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(Number.parseFloat(e.target.value))}
                  className="flex-1 accent-emerald-400 h-1.5 bg-white/20 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(3.5, Math.round((z + 0.2) * 10) / 10))}
                  className="p-1 hover:bg-white/20 rounded-lg active:scale-95 transition-all"
                >
                  <ZoomIn size={16} />
                </button>
                <span className="text-xs font-semibold tabular-nums w-10 text-right">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              {/* Rotate and Reset Tool Buttons */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <RotateCw size={15} />
                  <span>{lang === 'bm' ? 'Putar 90°' : 'Rotate 90°'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <RotateCcw size={15} />
                  <span>{lang === 'bm' ? 'Set Semula' : 'Reset'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM ACTION BAR */}
      <footer className="w-full max-w-xl mx-auto py-2 border-t border-white/15 z-10 shrink-0">
        {mode === 'view' ? (
          confirmingRemove ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-rose-500/15 border border-rose-400/35">
              <p className="text-xs font-semibold text-white">
                {lang === 'bm'
                  ? 'Padam foto profil ini?'
                  : 'Remove this profile photo?'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setConfirmingRemove(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold active:scale-95 transition-all"
                >
                  {lang === 'bm' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleRemovePhoto}
                  className="min-h-[44px] px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  <span>{lang === 'bm' ? 'Ya, Padam' : 'Remove'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* Upload / Change Photo */}
              <button
                type="button"
                disabled={isSaving}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[48px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
              >
                <Camera size={16} />
                <span>
                  {user.avatarUrl
                    ? lang === 'bm'
                      ? 'Tukar Foto'
                      : 'Change Photo'
                    : lang === 'bm'
                      ? 'Muat Naik Foto'
                      : 'Upload Photo'}
                </span>
              </button>

              {/* Crop / Adjust Existing Photo */}
              {user.avatarUrl && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleCropExisting}
                  className="min-h-[48px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
                >
                  <Crop size={16} />
                  <span>{lang === 'bm' ? 'Laraskan' : 'Crop Photo'}</span>
                </button>
              )}

              {/* Remove Photo */}
              {user.avatarUrl && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setConfirmingRemove(true)}
                  className="min-h-[48px] px-3 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  {isSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  <span>{lang === 'bm' ? 'Padam Foto' : 'Remove'}</span>
                </button>
              )}

              {/* Close */}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 text-xs font-semibold inline-flex items-center justify-center gap-1 active:scale-95 transition-all"
              >
                <span>{lang === 'bm' ? 'Tutup' : 'Close'}</span>
              </button>
            </div>
          )
        ) : (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMode('view')}
              className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold active:scale-95 transition-all"
            >
              {lang === 'bm' ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleApplyCrop}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              <span>
                {lang === 'bm' ? 'Tetapkan Foto Profil' : 'Set Profile Photo'}
              </span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
