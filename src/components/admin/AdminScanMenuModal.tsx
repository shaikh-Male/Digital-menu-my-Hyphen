import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MenuItem } from '../../data/menu';
import { BUILT_IN_IMAGES, CategoryConfig, slugifyId } from '../../data/store';
import {
  ScannedDishDraft,
  makeShortName,
  normalizeScannedMenuResponse,
  pickBestImageForCategory,
  scannedDraftToMenuItem,
  validateScannedDraft,
} from '../../data/menuScanner';
import { FoodImage } from '../FoodImage';
import { useModalLock } from './useModalLock';

interface AdminScanMenuModalProps {
  categories: CategoryConfig[];
  currency: string;
  existingMenuItems: MenuItem[];
  onClose: () => void;
  onImportDishes: (dishes: MenuItem[], newCategoryNames: string[]) => void;
}

type ModalStep = 'upload' | 'scanning' | 'review';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION = 1600;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image file.'));
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageForScan(file: File): Promise<{ dataUrl: string; mimeType: string; base64: string }> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const mimeTypeRaw = (file.type || 'image/jpeg').toLowerCase();
  const normalizedMime = mimeTypeRaw === 'image/jpg' ? 'image/jpeg' : mimeTypeRaw;

  // Keep HEIC/HEIF and compact photos untouched; optimize larger JPG/PNG/WebP photos for fast upload & OCR
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(normalizedMime) ||
    file.size <= 600 * 1024
  ) {
    const base64 = rawDataUrl.includes(',')
      ? rawDataUrl.slice(rawDataUrl.indexOf(',') + 1)
      : rawDataUrl;
    return { dataUrl: rawDataUrl, mimeType: normalizedMime, base64 };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const largest = Math.max(img.naturalWidth, img.naturalHeight);
      if (largest <= MAX_DIMENSION) {
        const base64 = rawDataUrl.includes(',')
          ? rawDataUrl.slice(rawDataUrl.indexOf(',') + 1)
          : rawDataUrl;
        resolve({ dataUrl: rawDataUrl, mimeType: normalizedMime, base64 });
        return;
      }
      const scale = Math.min(1, MAX_DIMENSION / largest);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const base64 = rawDataUrl.includes(',')
          ? rawDataUrl.slice(rawDataUrl.indexOf(',') + 1)
          : rawDataUrl;
        resolve({ dataUrl: rawDataUrl, mimeType: normalizedMime, base64 });
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const resizedUrl = canvas.toDataURL('image/jpeg', 0.86);
      const base64 = resizedUrl.slice(resizedUrl.indexOf(',') + 1);
      resolve({ dataUrl: resizedUrl, mimeType: 'image/jpeg', base64 });
    };
    img.onerror = () => {
      const base64 = rawDataUrl.includes(',')
        ? rawDataUrl.slice(rawDataUrl.indexOf(',') + 1)
        : rawDataUrl;
      resolve({ dataUrl: rawDataUrl, mimeType: normalizedMime, base64 });
    };
    img.src = rawDataUrl;
  });
}

function createBlankDraft(defaultCategory: string): ScannedDishDraft {
  return {
    tempId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    selected: true,
    name: '',
    shortName: '',
    category: defaultCategory,
    description: '',
    prepMinutes: '15 min',
    sizes: [{ id: 'regular', label: 'Regular', price: 0 }],
    flavors: [],
    extras: [],
    ingredients: [],
    dietaryTags: [],
    dealSummary: '',
    popular: false,
    available: true,
    image: pickBestImageForCategory(defaultCategory, ''),
    confidence: 'high',
    rawPriceText: '',
  };
}

export function AdminScanMenuModal({
  categories,
  currency,
  existingMenuItems,
  onClose,
  onImportDishes,
}: AdminScanMenuModalProps) {
  useModalLock(true);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [step, setStep] = useState<ModalStep>('upload');
  const [dragging, setDragging] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [imageFileName, setImageFileName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [drafts, setDrafts] = useState<ScannedDishDraft[]>([]);
  const [detectedCurrency, setDetectedCurrency] = useState('');
  const [detectedRestaurant, setDetectedRestaurant] = useState('');
  const [scanNotes, setScanNotes] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showOriginalZoom, setShowOriginalZoom] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const existingCategoryNames = useMemo(
    () => categories.map((c) => c.name),
    [categories]
  );

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showOriginalZoom) {
        setShowOriginalZoom(false);
        return;
      }
      if (step === 'scanning') return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, showOriginalZoom, step]);

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMessage('');
    const mime = (file.type || '').toLowerCase();
    const isImage = mime.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
    if (!isImage) {
      setErrorMessage('Please upload a JPG, PNG, WebP, or HEIC image of your menu.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('Image is larger than 10 MB. Please choose a smaller photo.');
      return;
    }
    try {
      const prepared = await prepareImageForScan(file);
      setImagePreviewUrl(prepared.dataUrl);
      setImageBase64(prepared.base64);
      setImageMimeType(prepared.mimeType);
      setImageFileName(file.name);
    } catch {
      setErrorMessage('Could not load this image. Please try another photo.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleSelectedFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleSelectedFile(e.dataTransfer.files?.[0]);
  };

  const runMenuScan = async () => {
    if (!imageBase64) {
      setErrorMessage('Please select a photo of your menu first.');
      return;
    }
    setErrorMessage('');
    setStep('scanning');
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/scan-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMimeType,
          currency,
          existingCategories: existingCategoryNames,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setStep('upload');
        setErrorMessage(
          payload.error || 'Could not scan this menu photo. Please try again.'
        );
        return;
      }

      const normalized = normalizeScannedMenuResponse(payload, existingCategoryNames);
      if (normalized.items.length === 0) {
        setStep('upload');
        setErrorMessage(
          'No dishes or prices were found in this photo. Try a sharper, well-lit image taken straight-on.'
        );
        return;
      }

      setDrafts(normalized.items);
      setDetectedCurrency(normalized.detectedCurrency);
      setDetectedRestaurant(normalized.detectedRestaurantName);
      setScanNotes(normalized.scanNotes);
      setExpandedIds({});
      setSubmitAttempted(false);
      setStep('review');
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setStep('upload');
        return;
      }
      setStep('upload');
      setErrorMessage(
        'Network error while scanning the menu. Please check your connection and try again.'
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const updateDraft = (tempId: string, patch: Partial<ScannedDishDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
    );
  };

  const removeDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const toggleExpand = (tempId: string) => {
    setExpandedIds((prev) => ({ ...prev, [tempId]: !prev[tempId] }));
  };

  const selectedDrafts = useMemo(() => drafts.filter((d) => d.selected), [drafts]);
  const allSelected = drafts.length > 0 && selectedDrafts.length === drafts.length;

  const detectedNewCategories = useMemo(() => {
    const existingLower = new Set(existingCategoryNames.map((c) => c.toLowerCase()));
    const fresh = new Set<string>();
    selectedDrafts.forEach((d) => {
      const clean = d.category.trim();
      if (clean && !existingLower.has(clean.toLowerCase())) {
        fresh.add(clean);
      }
    });
    return Array.from(fresh);
  }, [selectedDrafts, existingCategoryNames]);

  const invalidSelectedCount = useMemo(
    () => selectedDrafts.filter((d) => validateScannedDraft(d).length > 0).length,
    [selectedDrafts]
  );

  const handleImportAll = () => {
    setSubmitAttempted(true);
    if (selectedDrafts.length === 0) {
      setErrorMessage('Select at least one dish to add.');
      return;
    }
    if (invalidSelectedCount > 0) {
      setErrorMessage(
        `Please fix ${invalidSelectedCount} highlighted ${
          invalidSelectedCount === 1 ? 'item' : 'items'
        } before adding.`
      );
      return;
    }

    const existingIds = new Set(existingMenuItems.map((m) => m.id));
    const converted = selectedDrafts.map((d) => scannedDraftToMenuItem(d, existingIds));
    onImportDishes(converted, detectedNewCategories);
  };

  const displayCurrency = detectedCurrency || currency || 'PKR';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overscroll-none touch-none"
      role="dialog"
      aria-modal="true"
      aria-label="Scan menu from photo"
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-modal-backdrop"
        onClick={() => {
          if (step !== 'scanning') onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl max-h-[92vh] sm:h-[88vh] rounded-2xl bg-surface-container-lowest border border-outline-variant/80 shadow-2xl flex flex-col overflow-hidden touch-auto animate-surface-in">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-outline-variant/70 flex items-center justify-between gap-3 shrink-0 bg-surface-container-lowest">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary-soft text-on-primary-soft flex items-center justify-center shrink-0">
              <ScanLine className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-bold text-on-surface leading-tight truncate">
                Scan Menu
              </h2>
              <p className="font-label text-[12px] text-on-surface-variant truncate">
                {step === 'upload' && 'Upload or photograph a physical menu to extract dishes automatically'}
                {step === 'scanning' && 'Reading dishes, prices, sizes, and descriptions from your photo'}
                {step === 'review' && 'Review and edit every extracted item before adding to your menu'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={step === 'scanning'}
            aria-label="Close scan menu"
            className="w-9 h-9 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container-low disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-surface p-4 sm:p-6">
          {step === 'upload' && (
            <div className="max-w-2xl mx-auto flex flex-col gap-5 py-2">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-error/40 bg-error-soft px-4 py-3 flex items-start gap-2.5 text-[13px] text-on-error-soft"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!imagePreviewUrl ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-4 transition-colors ${
                    dragging
                      ? 'border-primary bg-primary-soft/40'
                      : 'border-outline-variant bg-surface-container-lowest hover:border-primary/60'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-primary-soft text-on-primary-soft flex items-center justify-center">
                    <Upload className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1 max-w-md">
                    <p className="font-title text-[16px] font-semibold text-on-surface">
                      Drop your physical menu photo here
                    </p>
                    <p className="font-body text-[13px] text-on-surface-variant">
                      Supports JPG, PNG, WebP, and HEIC up to 10 MB. Clear, straight-on photos extract names, sizes, prices, and descriptions accurately.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="min-h-[42px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-primary-container transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      Upload Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-surface-container-low transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Take Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-outline-variant/80 bg-surface-container-lowest overflow-hidden flex flex-col">
                  <div className="bg-surface-container-low p-3 sm:p-4 flex items-center justify-center max-h-[380px] overflow-hidden">
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded physical menu preview"
                      className="max-h-[348px] w-auto rounded-lg object-contain shadow-sm"
                    />
                  </div>
                  <div className="p-4 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                        {imageFileName || 'Menu photo ready'}
                      </p>
                      <p className="font-label text-[11px] text-on-surface-variant">
                        Make sure all dish names and prices are legible before scanning.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => uploadInputRef.current?.click()}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg border border-outline-variant font-label text-[12px] font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
                      >
                        Change Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => void runMenuScan()}
                        className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-primary-container cursor-pointer"
                      >
                        <ScanLine className="w-4 h-4" aria-hidden="true" />
                        Scan Menu Now
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                <div>
                  <p className="font-label font-semibold text-on-surface">1. Capture clearly</p>
                  <p className="text-on-surface-variant mt-0.5">Good lighting and flat pages improve price accuracy.</p>
                </div>
                <div>
                  <p className="font-label font-semibold text-on-surface">2. Review &amp; edit</p>
                  <p className="text-on-surface-variant mt-0.5">Adjust any name, size, price, category, or description.</p>
                </div>
                <div>
                  <p className="font-label font-semibold text-on-surface">3. Add all at once</p>
                  <p className="text-on-surface-variant mt-0.5">Import every selected dish directly to your live menu.</p>
                </div>
              </div>
            </div>
          )}

          {step === 'scanning' && (
            <div className="min-h-[360px] flex flex-col items-center justify-center gap-5 text-center py-8">
              {imagePreviewUrl && (
                <div className="relative w-44 h-56 rounded-xl overflow-hidden border border-outline-variant shadow-md bg-surface-container-lowest">
                  <img
                    src={imagePreviewUrl}
                    alt="Scanning menu"
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-primary/15 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-surface-container-lowest/95 shadow-lg flex items-center justify-center text-primary">
                      <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1.5 max-w-md">
                <h3 className="font-display text-[19px] font-bold text-on-surface">
                  Scanning your menu...
                </h3>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Extracting every dish name, size, price, description, deal, and dietary detail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => abortControllerRef.current?.abort()}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                Cancel Scan
              </button>
            </div>
          )}

          {step === 'review' && (
            <div className="flex flex-col gap-4">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-error/40 bg-error-soft px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-on-error-soft"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Summary & Bulk Toolbar */}
              <div className="rounded-xl border border-outline-variant/75 bg-surface-container-lowest p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {imagePreviewUrl && (
                    <button
                      type="button"
                      onClick={() => setShowOriginalZoom(true)}
                      aria-label="View original menu photo"
                      className="relative w-12 h-14 rounded-lg overflow-hidden border border-outline-variant shrink-0 group cursor-pointer"
                    >
                      <img
                        src={imagePreviewUrl}
                        alt="Original menu thumbnail"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title text-[14px] font-bold text-on-surface">
                        {drafts.length} {drafts.length === 1 ? 'dish' : 'dishes'} found
                      </span>
                      <span className="font-label text-[12px] text-on-surface-variant">
                        · {selectedDrafts.length} selected
                      </span>
                      {detectedRestaurant && (
                        <span className="px-2 py-0.5 rounded-md bg-surface-container text-[11px] font-label text-on-surface">
                          {detectedRestaurant}
                        </span>
                      )}
                      {detectedCurrency && (
                        <span className="px-2 py-0.5 rounded-md bg-primary-soft text-on-primary-soft text-[11px] font-mono font-semibold">
                          {detectedCurrency}
                        </span>
                      )}
                    </div>
                    {detectedNewCategories.length > 0 && (
                      <p className="font-label text-[11px] text-on-surface-variant mt-0.5">
                        New categories to create: <strong className="text-on-surface">{detectedNewCategories.join(', ')}</strong>
                      </p>
                    )}
                    {scanNotes && (
                      <p className="font-label text-[11px] text-on-surface-variant mt-0.5">
                        Note: {scanNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {imagePreviewUrl && (
                    <button
                      type="button"
                      onClick={() => setShowOriginalZoom(true)}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant text-[12px] font-label font-medium text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Original Photo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setDrafts((prev) =>
                        prev.map((d) => ({ ...d, selected: !allSelected }))
                      )
                    }
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant text-[12px] font-label font-medium text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    {allSelected ? 'Deselect All' : 'Select All'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDrafts((prev) => [
                        createBlankDraft(categories[0]?.name ?? 'Menu'),
                        ...prev,
                      ])
                    }
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant text-[12px] font-label font-medium text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Row
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('upload');
                      setErrorMessage('');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant text-[12px] font-label font-medium text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Rescan
                  </button>
                </div>
              </div>

              {/* Category datalist for easy selection or custom category entry */}
              <datalist id="scan-menu-categories">
                {categories.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>

              {/* Editable Extracted Dishes */}
              <div className="flex flex-col gap-3">
                {drafts.map((draft, index) => {
                  const issues = validateScannedDraft(draft);
                  const hasError = submitAttempted && draft.selected && issues.length > 0;
                  const expanded = Boolean(expandedIds[draft.tempId]);

                  return (
                    <article
                      key={draft.tempId}
                      className={`rounded-xl border bg-surface-container-lowest p-3.5 sm:p-4 flex flex-col gap-3 transition-colors ${
                        hasError
                          ? 'border-error'
                          : draft.selected
                            ? 'border-outline-variant/85'
                            : 'border-outline-variant/45 opacity-65'
                      }`}
                    >
                      {/* Top row: select checkbox, index, badges, delete */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.selected}
                            onChange={(e) =>
                              updateDraft(draft.tempId, { selected: e.target.checked })
                            }
                            aria-label={`Include ${draft.name || `item ${index + 1}`}`}
                            className="w-4 h-4 accent-primary rounded cursor-pointer"
                          />
                          <span className="font-mono text-[11px] font-semibold text-on-surface-variant">
                            #{index + 1}
                          </span>
                          {draft.confidence !== 'high' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-label text-[10px] font-semibold inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              Check price
                            </span>
                          )}
                          {draft.rawPriceText && (
                            <span className="font-label text-[11px] text-on-surface-variant">
                              On menu: <span className="font-mono">{draft.rawPriceText}</span>
                            </span>
                          )}
                        </label>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleExpand(draft.tempId)}
                            className="min-h-[30px] px-2.5 py-1 rounded-md border border-outline-variant/80 text-[11px] font-label font-medium text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1 cursor-pointer"
                          >
                            {expanded ? (
                              <>
                                Less <ChevronUp className="w-3 h-3" aria-hidden="true" />
                              </>
                            ) : (
                              <>
                                More details <ChevronDown className="w-3 h-3" aria-hidden="true" />
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDraft(draft.tempId)}
                            aria-label={`Remove ${draft.name || `item ${index + 1}`}`}
                            className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {hasError && (
                        <p className="text-[12px] font-label font-medium text-error">
                          {issues.join(' · ')}
                        </p>
                      )}

                      {/* Main editable grid */}
                      <div className="grid grid-cols-1 md:grid-cols-[88px_1fr] gap-3.5">
                        {/* Image thumbnail + selector */}
                        <div className="flex md:flex-col gap-2 items-center md:items-stretch">
                          <div className="w-20 h-16 md:w-full md:h-[68px] rounded-lg overflow-hidden bg-surface-container-low shrink-0 border border-outline-variant/60">
                            <FoodImage
                              src={draft.image}
                              alt={draft.name || 'Dish'}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <select
                            value={draft.image}
                            onChange={(e) => updateDraft(draft.tempId, { image: e.target.value })}
                            aria-label={`Photo for ${draft.name || `item ${index + 1}`}`}
                            className="h-8 flex-1 md:w-full rounded-md border border-outline-variant bg-surface px-1.5 text-[11px] text-on-surface focus:outline-none focus:border-primary"
                          >
                            {BUILT_IN_IMAGES.map((img) => (
                              <option key={img.url} value={img.url}>
                                {img.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Fields */}
                        <div className="flex flex-col gap-3 min-w-0">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <label className="flex flex-col gap-1 sm:col-span-1">
                              <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                Dish Name *
                              </span>
                              <input
                                type="text"
                                value={draft.name}
                                onChange={(e) => {
                                  const nextName = e.target.value;
                                  updateDraft(draft.tempId, {
                                    name: nextName,
                                    shortName:
                                      !draft.shortName ||
                                      draft.shortName === makeShortName(draft.name)
                                        ? makeShortName(nextName)
                                        : draft.shortName,
                                  });
                                }}
                                placeholder="e.g. Classic Beef Burger"
                                className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                Short Title
                              </span>
                              <input
                                type="text"
                                value={draft.shortName}
                                onChange={(e) =>
                                  updateDraft(draft.tempId, { shortName: e.target.value })
                                }
                                placeholder="Card title"
                                className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                Category *
                              </span>
                              <input
                                type="text"
                                list="scan-menu-categories"
                                value={draft.category}
                                onChange={(e) =>
                                  updateDraft(draft.tempId, { category: e.target.value })
                                }
                                placeholder="e.g. Burgers"
                                className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                              />
                            </label>
                          </div>

                          {/* Sizes & Prices */}
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                Sizes &amp; Prices ({displayCurrency}) *
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(draft.tempId, {
                                    sizes: [
                                      ...draft.sizes,
                                      {
                                        id: `size-${Date.now()}`,
                                        label: 'Large',
                                        price: draft.sizes[draft.sizes.length - 1]?.price ?? 0,
                                      },
                                    ],
                                  })
                                }
                                className="font-label text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                                Add Size
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {draft.sizes.map((size, sIdx) => (
                                <div
                                  key={`${draft.tempId}-size-${sIdx}`}
                                  className="flex items-center gap-1.5 rounded-lg border border-outline-variant/80 bg-surface p-1.5"
                                >
                                  <input
                                    type="text"
                                    value={size.label}
                                    aria-label={`Size label for ${draft.name || `item ${index + 1}`}`}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, {
                                        sizes: draft.sizes.map((s, idx) =>
                                          idx === sIdx
                                            ? {
                                                ...s,
                                                label: e.target.value,
                                                id: slugifyId(e.target.value || `size-${idx}`),
                                              }
                                            : s
                                        ),
                                      })
                                    }
                                    placeholder="Size"
                                    className="w-full min-w-0 h-7 rounded px-1.5 text-[12px] text-on-surface bg-surface-container-lowest border border-outline-variant/60 focus:outline-none focus:border-primary"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={size.price}
                                    aria-label={`${size.label || 'Size'} price for ${draft.name || `item ${index + 1}`}`}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, {
                                        sizes: draft.sizes.map((s, idx) =>
                                          idx === sIdx
                                            ? { ...s, price: Number(e.target.value) }
                                            : s
                                        ),
                                      })
                                    }
                                    className="w-24 shrink-0 h-7 rounded px-1.5 text-[12px] font-mono text-right tabular-nums text-on-surface bg-surface-container-lowest border border-outline-variant/60 focus:outline-none focus:border-primary"
                                  />
                                  {draft.sizes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft(draft.tempId, {
                                          sizes: draft.sizes.filter((_, idx) => idx !== sIdx),
                                        })
                                      }
                                      aria-label={`Remove size ${size.label}`}
                                      className="w-6 h-6 rounded flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer shrink-0"
                                    >
                                      <X className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Description */}
                          <label className="flex flex-col gap-1">
                            <span className="font-label text-[11px] font-medium text-on-surface-variant">
                              Description
                            </span>
                            <textarea
                              rows={2}
                              value={draft.description}
                              onChange={(e) =>
                                updateDraft(draft.tempId, { description: e.target.value })
                              }
                              placeholder="Short description extracted from menu (or write your own)..."
                              className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[12px] text-on-surface focus:outline-none focus:border-primary resize-y"
                            />
                          </label>

                          {/* Expandable extra fields */}
                          {expanded && (
                            <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <label className="flex flex-col gap-1">
                                  <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                    Prep Time
                                  </span>
                                  <input
                                    type="text"
                                    value={draft.prepMinutes}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, { prepMinutes: e.target.value })
                                    }
                                    placeholder="e.g. 15 min"
                                    className="h-8 rounded-lg border border-outline-variant bg-surface px-2.5 text-[12px] text-on-surface focus:outline-none focus:border-primary"
                                  />
                                </label>
                                <label className="flex flex-col gap-1">
                                  <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                    Deal / Combo Summary
                                  </span>
                                  <input
                                    type="text"
                                    value={draft.dealSummary}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, { dealSummary: e.target.value })
                                    }
                                    placeholder="e.g. 1 Burger + Fries + Drink"
                                    className="h-8 rounded-lg border border-outline-variant bg-surface px-2.5 text-[12px] text-on-surface focus:outline-none focus:border-primary"
                                  />
                                </label>
                                <label className="flex flex-col gap-1">
                                  <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                    Ingredients (comma-separated)
                                  </span>
                                  <input
                                    type="text"
                                    value={draft.ingredients.join(', ')}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, {
                                        ingredients: e.target.value
                                          .split(',')
                                          .map((x) => x.trim())
                                          .filter(Boolean),
                                      })
                                    }
                                    placeholder="Beef, Cheddar, Brioche Bun"
                                    className="h-8 rounded-lg border border-outline-variant bg-surface px-2.5 text-[12px] text-on-surface focus:outline-none focus:border-primary"
                                  />
                                </label>
                                <label className="flex flex-col gap-1">
                                  <span className="font-label text-[11px] font-medium text-on-surface-variant">
                                    Dietary Tags (comma-separated)
                                  </span>
                                  <input
                                    type="text"
                                    value={draft.dietaryTags.join(', ')}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, {
                                        dietaryTags: e.target.value
                                          .split(',')
                                          .map((x) => x.trim())
                                          .filter(Boolean),
                                      })
                                    }
                                    placeholder="Halal, Spicy, Vegetarian"
                                    className="h-8 rounded-lg border border-outline-variant bg-surface px-2.5 text-[12px] text-on-surface focus:outline-none focus:border-primary"
                                  />
                                </label>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[12px] font-label">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.available}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, { available: e.target.checked })
                                    }
                                    className="accent-primary"
                                  />
                                  In Stock
                                </label>
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.popular}
                                    onChange={(e) =>
                                      updateDraft(draft.tempId, { popular: e.target.checked })
                                    }
                                    className="accent-primary"
                                  />
                                  Mark as Popular
                                </label>
                                {draft.flavors.length > 0 && (
                                  <span className="text-on-surface-variant">
                                    Flavors: {draft.flavors.map((f) => f.label).join(', ')}
                                  </span>
                                )}
                                {draft.extras.length > 0 && (
                                  <span className="text-on-surface-variant">
                                    Add-ons: {draft.extras.map((ex) => `${ex.label} (+${ex.price})`).join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'review' && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-outline-variant/70 bg-surface-container-lowest flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <p className="font-label text-[12px] text-on-surface-variant">
              {selectedDrafts.length === 0
                ? 'Select at least one dish to import.'
                : invalidSelectedCount > 0
                  ? `${invalidSelectedCount} selected ${
                      invalidSelectedCount === 1 ? 'item needs' : 'items need'
                    } attention.`
                  : `Ready to add ${selectedDrafts.length} ${
                      selectedDrafts.length === 1 ? 'dish' : 'dishes'
                    }${
                      detectedNewCategories.length > 0
                        ? ` and ${detectedNewCategories.length} new ${
                            detectedNewCategories.length === 1 ? 'category' : 'categories'
                          }`
                        : ''
                    }.`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportAll}
                disabled={selectedDrafts.length === 0}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-container disabled:opacity-45 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {allSelected
                  ? `Add All Dishes (${selectedDrafts.length})`
                  : `Add Selected Dishes (${selectedDrafts.length})`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full-size original photo overlay for side-by-side verification */}
      {showOriginalZoom && imagePreviewUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowOriginalZoom(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Original menu photo"
        >
          <button
            type="button"
            onClick={() => setShowOriginalZoom(false)}
            aria-label="Close photo preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          <img
            src={imagePreviewUrl}
            alt="Original physical menu photo"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>,
    document.body
  );
}
