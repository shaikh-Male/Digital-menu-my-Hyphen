import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, ScanLine, Trash2, Upload, X } from 'lucide-react';
import { ExtraOption, FlavorOption, MenuItem, SizeOption } from '../../data/menu';
import {
  BUILT_IN_IMAGES,
  CategoryConfig,
  DishValidationErrors,
  slugifyId,
  validateDishInput,
} from '../../data/store';
import { FoodImage } from '../FoodImage';
import { useModalLock } from './useModalLock';

interface AdminDishEditorModalProps {
  initialDish: MenuItem | null;
  categories: CategoryConfig[];
  currency: string;
  onClose: () => void;
  onSave: (dish: MenuItem, isNew: boolean) => void;
  onOpenScanMenu?: () => void;
}

type EditorTab = 'basics' | 'image' | 'pricing' | 'options';

const MAX_DISH_IMAGE_BYTES = 900 * 1024;

function buildEmptyDish(defaultCategory: string): MenuItem {
  const defaultSizeId = 'regular';
  return {
    id: `dish-${Date.now()}`,
    name: '',
    shortName: '',
    category: defaultCategory,
    available: true,
    availabilityNote: '',
    popular: false,
    recommended: false,
    dealSummary: '',
    prepMinutes: '15 min',
    description: '',
    image: BUILT_IN_IMAGES[0].url,
    imageMood: 'burgundy',
    ingredients: [],
    dietaryTags: ['Halal'],
    sizes: [{ id: defaultSizeId, label: 'Regular', price: 850 }],
    defaultSizeId,
    flavors: [],
    defaultFlavorId: undefined,
    extras: [],
  };
}

export function AdminDishEditorModal({
  initialDish,
  categories,
  currency,
  onClose,
  onSave,
  onOpenScanMenu,
}: AdminDishEditorModalProps) {
  const isNew = initialDish === null;
  const fallbackCategory = categories[0]?.name ?? 'Burgers';
  const [tab, setTab] = useState<EditorTab>('basics');
  const [draft, setDraft] = useState<MenuItem>(() =>
    initialDish
      ? {
          ...initialDish,
          ingredients: [...initialDish.ingredients],
          dietaryTags: [...initialDish.dietaryTags],
          sizes: initialDish.sizes.map((s) => ({ ...s })),
          flavors: initialDish.flavors ? initialDish.flavors.map((f) => ({ ...f })) : [],
          extras: initialDish.extras.map((e) => ({ ...e })),
        }
      : buildEmptyDish(fallbackCategory)
  );
  const [ingredientsText, setIngredientsText] = useState(
    (initialDish?.ingredients ?? []).join(', ')
  );
  const [dietaryText, setDietaryText] = useState(
    (initialDish?.dietaryTags ?? ['Halal']).join(', ')
  );
  const [errors, setErrors] = useState<DishValidationErrors>({});
  const [uploadError, setUploadError] = useState('');

  useModalLock(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > MAX_DISH_IMAGE_BYTES) {
      setUploadError('Image must be smaller than 900 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.onerror = () => setUploadError('Could not read the selected image.');
    reader.readAsDataURL(file);
  };

  const updateSize = (idx: number, patch: Partial<SizeOption>) => {
    setDraft((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const addSize = () => {
    const newId = `size-${Date.now()}`;
    setDraft((prev) => ({
      ...prev,
      sizes: [...prev.sizes, { id: newId, label: '', price: 0 }],
    }));
  };

  const removeSize = (idx: number) => {
    setDraft((prev) => {
      if (prev.sizes.length <= 1) return prev;
      const nextSizes = prev.sizes.filter((_, i) => i !== idx);
      const nextDefault = nextSizes.some((s) => s.id === prev.defaultSizeId)
        ? prev.defaultSizeId
        : nextSizes[0].id;
      return { ...prev, sizes: nextSizes, defaultSizeId: nextDefault };
    });
  };

  const updateFlavor = (idx: number, patch: Partial<FlavorOption>) => {
    setDraft((prev) => ({
      ...prev,
      flavors: (prev.flavors ?? []).map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  const addFlavor = () => {
    const newId = `flavor-${Date.now()}`;
    setDraft((prev) => {
      const next = [...(prev.flavors ?? []), { id: newId, label: '', priceDelta: 0 }];
      return {
        ...prev,
        flavors: next,
        defaultFlavorId: prev.defaultFlavorId ?? newId,
      };
    });
  };

  const removeFlavor = (idx: number) => {
    setDraft((prev) => {
      const next = (prev.flavors ?? []).filter((_, i) => i !== idx);
      const nextDefault = next.some((f) => f.id === prev.defaultFlavorId)
        ? prev.defaultFlavorId
        : next[0]?.id;
      return { ...prev, flavors: next, defaultFlavorId: nextDefault };
    });
  };

  const updateExtra = (idx: number, patch: Partial<ExtraOption>) => {
    setDraft((prev) => ({
      ...prev,
      extras: prev.extras.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex)),
    }));
  };

  const addExtra = (kind: 'addon' | 'preference') => {
    setDraft((prev) => ({
      ...prev,
      extras: [
        ...prev.extras,
        { id: `extra-${Date.now()}`, label: '', price: kind === 'addon' ? 100 : 0, kind },
      ],
    }));
  };

  const removeExtra = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      extras: prev.extras.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedIngredients = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedDietary = dietaryText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedFlavors = (draft.flavors ?? []).filter((f) => f.label.trim());
    const cleanedExtras = draft.extras.filter((ex) => ex.label.trim()).map((ex) => ({
      ...ex,
      label: ex.label.trim(),
      price: ex.kind === 'preference' ? 0 : Math.max(0, Math.round(Number(ex.price) || 0)),
    }));

    const prepared: MenuItem = {
      ...draft,
      id: isNew ? slugifyId(draft.name || `dish-${Date.now()}`) : draft.id,
      name: draft.name.trim(),
      shortName: draft.shortName.trim(),
      prepMinutes: draft.prepMinutes.trim(),
      description: draft.description.trim(),
      dealSummary: draft.dealSummary?.trim() || undefined,
      availabilityNote: draft.availabilityNote?.trim() || undefined,
      ingredients: cleanedIngredients,
      dietaryTags: cleanedDietary,
      sizes: draft.sizes.map((s) => ({
        ...s,
        label: s.label.trim(),
        price: Number(s.price),
      })),
      flavors: cleanedFlavors.length > 0 ? cleanedFlavors.map((f) => ({
        ...f,
        label: f.label.trim(),
        priceDelta: Math.max(0, Math.round(Number(f.priceDelta) || 0)) || undefined,
      })) : undefined,
      defaultFlavorId:
        cleanedFlavors.length > 0
          ? cleanedFlavors.some((f) => f.id === draft.defaultFlavorId)
            ? draft.defaultFlavorId
            : cleanedFlavors[0].id
          : undefined,
      extras: cleanedExtras,
    };

    const validation = validateDishInput(prepared);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      if (validation.sizes) setTab('pricing');
      else setTab('basics');
      return;
    }

    onSave(prepared, isNew);
  };

  const tabs: { id: EditorTab; label: string }[] = [
    { id: 'basics', label: 'Basics' },
    { id: 'image', label: 'Picture' },
    { id: 'pricing', label: 'Sizes & Prices' },
    { id: 'options', label: 'Flavors & Extras' },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-editor-title"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full sm:max-w-2xl max-h-[92dvh] rounded-t-2xl sm:rounded-xl bg-surface-container-lowest border border-outline-variant/80 shadow-2xl flex flex-col overflow-hidden animate-modal-sheet"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-outline-variant/70 flex items-center justify-between gap-3 shrink-0">
          <h2 id="dish-editor-title" className="type-title-lg text-on-surface">
            {isNew ? 'Add New Dish' : `Edit ${initialDish.shortName}`}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            {isNew && onOpenScanMenu && (
              <button
                type="button"
                onClick={onOpenScanMenu}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant bg-surface text-on-surface font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-soft hover:text-on-primary-soft hover:border-primary/40 transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
                Scan Menu
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish editor"
              className="w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Dish editor sections"
          className="px-5 pt-2.5 border-b border-outline-variant/70 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2.5 font-label text-[13px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {tab === 'basics' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Full Dish Name
                  </span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        name: val,
                        shortName: prev.shortName || val.slice(0, 22),
                      }));
                    }}
                    placeholder="e.g. Classic Smash Burger"
                    aria-invalid={Boolean(errors.name)}
                    className={`rounded-lg border bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary ${
                      errors.name ? 'border-error' : 'border-outline-variant'
                    }`}
                  />
                  {errors.name && (
                    <span className="font-label text-[11px] text-error">{errors.name}</span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Short Card Title
                  </span>
                  <input
                    type="text"
                    value={draft.shortName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, shortName: e.target.value }))}
                    placeholder="e.g. Classic Smash"
                    aria-invalid={Boolean(errors.shortName)}
                    className={`rounded-lg border bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary ${
                      errors.shortName ? 'border-error' : 'border-outline-variant'
                    }`}
                  />
                  {errors.shortName && (
                    <span className="font-label text-[11px] text-error">{errors.shortName}</span>
                  )}
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Category
                  </span>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                    className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Prep Time
                  </span>
                  <input
                    type="text"
                    value={draft.prepMinutes}
                    onChange={(e) => setDraft((prev) => ({ ...prev, prepMinutes: e.target.value }))}
                    placeholder="e.g. 15 min"
                    aria-invalid={Boolean(errors.prepMinutes)}
                    className={`rounded-lg border bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary ${
                      errors.prepMinutes ? 'border-error' : 'border-outline-variant'
                    }`}
                  />
                  {errors.prepMinutes && (
                    <span className="font-label text-[11px] text-error">{errors.prepMinutes}</span>
                  )}
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface">
                  Description
                </span>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe flavor, ingredients, and how it is served..."
                  aria-invalid={Boolean(errors.description)}
                  className={`rounded-lg border bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary ${
                    errors.description ? 'border-error' : 'border-outline-variant'
                  }`}
                />
                {errors.description && (
                  <span className="font-label text-[11px] text-error">{errors.description}</span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface">
                  Deal Summary (optional, shown on cards for bundles)
                </span>
                <input
                  type="text"
                  value={draft.dealSummary ?? ''}
                  onChange={(e) => setDraft((prev) => ({ ...prev, dealSummary: e.target.value }))}
                  placeholder="e.g. 1 Burger · Loaded Fries · Thick Shake"
                  className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Ingredients (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={ingredientsText}
                    onChange={(e) => setIngredientsText(e.target.value)}
                    placeholder="Beef Patty, Cheddar, Brioche Bun"
                    className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Dietary &amp; Allergens (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={dietaryText}
                    onChange={(e) => setDietaryText(e.target.value)}
                    placeholder="Halal, Spicy, Contains Dairy"
                    className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-outline-variant/60 flex flex-wrap gap-5">
                <label className="flex items-center gap-2 cursor-pointer font-label text-[13px] text-on-surface">
                  <input
                    type="checkbox"
                    checked={draft.available}
                    onChange={(e) => setDraft((prev) => ({ ...prev, available: e.target.checked }))}
                    className="ember-checkbox"
                  />
                  In Stock
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-label text-[13px] text-on-surface">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.popular)}
                    onChange={(e) => setDraft((prev) => ({ ...prev, popular: e.target.checked }))}
                    className="ember-checkbox"
                  />
                  Show in Popular Food
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-label text-[13px] text-on-surface">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.recommended)}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, recommended: e.target.checked }))
                    }
                    className="ember-checkbox"
                  />
                  Show in Recommended
                </label>
              </div>

              {!draft.available && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface-variant">
                    Sold-Out Note (optional)
                  </span>
                  <input
                    type="text"
                    value={draft.availabilityNote ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, availabilityNote: e.target.value }))
                    }
                    placeholder="e.g. Back at 5 PM"
                    className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              )}
            </>
          )}

          {tab === 'image' && (
            <>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-full sm:w-48 aspect-[4/3] rounded-xl overflow-hidden bg-surface-container-low border border-outline-variant/70 shrink-0">
                  <FoodImage
                    src={draft.image}
                    alt={draft.name || 'Dish preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 w-full flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      Image URL
                    </span>
                    <input
                      type="text"
                      value={draft.image}
                      onChange={(e) => setDraft((prev) => ({ ...prev, image: e.target.value }))}
                      placeholder="/src/assets/images/... or https://..."
                      className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="min-h-[38px] px-4 py-1.5 rounded-lg border border-dashed border-outline bg-surface text-on-surface font-label text-[12px] font-semibold inline-flex items-center gap-2 hover:border-primary hover:text-primary cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Upload Photo (max 900 KB)
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>

                    <label className="flex items-center gap-2 font-label text-[12px] text-on-surface-variant">
                      Backdrop mood
                      <select
                        value={draft.imageMood}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            imageMood: e.target.value === 'burgundy' ? 'burgundy' : 'neutral',
                          }))
                        }
                        className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[12px] text-on-surface"
                      >
                        <option value="burgundy">Deep Burgundy</option>
                        <option value="neutral">Bright Crimson</option>
                      </select>
                    </label>
                  </div>
                  {uploadError && (
                    <span className="font-label text-[11px] text-error">{uploadError}</span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-2.5">
                <span className="font-label text-[12px] font-medium text-on-surface">
                  Or Pick From Kitchen Gallery
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {BUILT_IN_IMAGES.map((asset) => {
                    const active = draft.image === asset.url;
                    return (
                      <button
                        key={asset.url}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, image: asset.url }))}
                        className={`rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-2 border-primary'
                            : 'border-outline-variant/70 hover:border-primary/60'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-surface-container-low">
                          <img
                            src={asset.url}
                            alt={asset.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="block px-1.5 py-1 font-label text-[10px] text-on-surface truncate">
                          {asset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'pricing' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="type-title-md text-on-surface">Sizes &amp; Prices ({currency})</h3>
                  <p className="font-label text-[12px] text-on-surface-variant">
                    The lowest size price automatically shows as &quot;From ...&quot; on menu cards.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSize}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-primary-soft text-on-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Size
                </button>
              </div>

              {errors.sizes && (
                <p role="alert" className="font-label text-[12px] text-error">
                  {errors.sizes}
                </p>
              )}

              <div className="divide-y divide-outline-variant/60 rounded-xl border border-outline-variant/70">
                {draft.sizes.map((size, idx) => {
                  const discountPct =
                    size.compareAtPrice && size.compareAtPrice > size.price
                      ? Math.round(((size.compareAtPrice - size.price) / size.compareAtPrice) * 100)
                      : 0;
                  return (
                    <div
                      key={size.id}
                      className="p-3 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
                    >
                      <label className="flex items-center gap-1.5 font-label text-[11px] text-on-surface-variant shrink-0 cursor-pointer">
                        <input
                          type="radio"
                          name="default-size"
                          checked={draft.defaultSizeId === size.id}
                          onChange={() =>
                            setDraft((prev) => ({ ...prev, defaultSizeId: size.id }))
                          }
                          className="accent-primary"
                        />
                        Default
                      </label>
                      <input
                        type="text"
                        value={size.label}
                        onChange={(e) => updateSize(idx, { label: e.target.value })}
                        placeholder="Label (e.g. Double)"
                        aria-label={`Size ${idx + 1} label`}
                        className="flex-1 min-w-[110px] rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                      />
                      <div className="flex items-center gap-1.5">
                        <label className="flex flex-col">
                          <span className="sr-only">Sale or current price</span>
                          <input
                            type="number"
                            min={0}
                            value={size.price}
                            onChange={(e) => updateSize(idx, { price: Number(e.target.value) })}
                            aria-label={`Size ${idx + 1} price`}
                            placeholder="Price"
                            title="Current selling price"
                            className="w-24 rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-mono text-[13px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
                          />
                        </label>
                        <label className="flex flex-col">
                          <span className="sr-only">Was price (optional)</span>
                          <input
                            type="number"
                            min={0}
                            value={size.compareAtPrice ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value;
                              updateSize(idx, {
                                compareAtPrice: raw === '' ? undefined : Math.max(0, Number(raw)),
                              });
                            }}
                            aria-label={`Size ${idx + 1} original was price`}
                            placeholder="Was"
                            title="Optional original price to show strike-through discount"
                            className="w-24 rounded-lg border border-outline-variant/80 bg-surface px-2.5 py-2 font-mono text-[13px] tabular-nums text-on-surface-variant focus:text-on-surface focus:outline-none focus:border-primary"
                          />
                        </label>
                        {discountPct > 0 && (
                          <span className="rounded-md bg-success-soft text-on-success-soft px-1.5 py-1 font-label text-[10px] font-bold whitespace-nowrap tabular-nums">
                            -{discountPct}%
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={draft.sizes.length <= 1}
                        onClick={() => removeSize(idx)}
                        aria-label={`Remove size ${size.label || idx + 1}`}
                        className="w-9 h-9 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="font-label text-[11px] text-on-surface-variant">
                Tip: Enter a higher &quot;Was&quot; price to show a strike-through discount and % off badge on customer cards.
              </p>
            </div>
          )}

          {tab === 'options' && (
            <div className="flex flex-col gap-5">
              {/* Flavors */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="type-title-md text-on-surface">Flavors (Optional)</h3>
                    <p className="font-label text-[12px] text-on-surface-variant">
                      Add sauce, heat, or crust flavors with optional extra charge.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addFlavor}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-primary-soft text-on-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Flavor
                  </button>
                </div>

                {(draft.flavors ?? []).length === 0 ? (
                  <p className="font-label text-[12px] text-on-surface-variant">
                    No flavors added for this dish.
                  </p>
                ) : (
                  <div className="divide-y divide-outline-variant/60 rounded-xl border border-outline-variant/70">
                    {(draft.flavors ?? []).map((flavor, idx) => (
                      <div key={flavor.id} className="p-3 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                        <label className="flex items-center gap-1.5 font-label text-[11px] text-on-surface-variant shrink-0 cursor-pointer">
                          <input
                            type="radio"
                            name="default-flavor"
                            checked={draft.defaultFlavorId === flavor.id}
                            onChange={() =>
                              setDraft((prev) => ({ ...prev, defaultFlavorId: flavor.id }))
                            }
                            className="accent-primary"
                          />
                          Default
                        </label>
                        <input
                          type="text"
                          value={flavor.label}
                          onChange={(e) => updateFlavor(idx, { label: e.target.value })}
                          placeholder="e.g. Fiery Chipotle"
                          className="flex-1 min-w-[120px] rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                        />
                        <input
                          type="number"
                          min={0}
                          value={flavor.priceDelta ?? 0}
                          onChange={(e) =>
                            updateFlavor(idx, { priceDelta: Number(e.target.value) })
                          }
                          aria-label={`Flavor ${idx + 1} extra price`}
                          placeholder="+0"
                          className="w-24 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px] tabular-nums text-on-surface"
                        />
                        <button
                          type="button"
                          onClick={() => removeFlavor(idx)}
                          aria-label={`Remove flavor ${flavor.label || idx + 1}`}
                          className="w-9 h-9 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Extras & Preferences */}
              <div className="flex flex-col gap-2.5 pt-3 border-t border-outline-variant/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="type-title-md text-on-surface">Add-ons &amp; Preferences</h3>
                    <p className="font-label text-[12px] text-on-surface-variant">
                      Paid add-ons (e.g. Extra Cheese) or no-charge notes (e.g. No Pickles).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addExtra('addon')}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-primary-soft text-on-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add-on
                    </button>
                    <button
                      type="button"
                      onClick={() => addExtra('preference')}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-outline-variant text-on-surface font-label text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Preference
                    </button>
                  </div>
                </div>

                {draft.extras.length === 0 ? (
                  <p className="font-label text-[12px] text-on-surface-variant">
                    No add-ons or preferences configured.
                  </p>
                ) : (
                  <div className="divide-y divide-outline-variant/60 rounded-xl border border-outline-variant/70">
                    {draft.extras.map((extra, idx) => (
                      <div key={extra.id} className="p-3 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                        <select
                          value={extra.kind}
                          onChange={(e) =>
                            updateExtra(idx, {
                              kind: e.target.value === 'preference' ? 'preference' : 'addon',
                              price: e.target.value === 'preference' ? 0 : extra.price,
                            })
                          }
                          aria-label={`Extra ${idx + 1} type`}
                          className="rounded-lg border border-outline-variant bg-surface px-2.5 py-2 text-[12px] text-on-surface"
                        >
                          <option value="addon">Add-on</option>
                          <option value="preference">Preference</option>
                        </select>
                        <input
                          type="text"
                          value={extra.label}
                          onChange={(e) => updateExtra(idx, { label: e.target.value })}
                          placeholder="e.g. Extra Aged Cheddar"
                          className="flex-1 min-w-[120px] rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                        />
                        {extra.kind === 'addon' && (
                          <input
                            type="number"
                            min={0}
                            value={extra.price}
                            onChange={(e) => updateExtra(idx, { price: Number(e.target.value) })}
                            aria-label={`Extra ${idx + 1} price`}
                            className="w-24 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px] tabular-nums text-on-surface"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => removeExtra(idx)}
                          aria-label={`Remove option ${extra.label || idx + 1}`}
                          className="w-9 h-9 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-outline-variant/70 bg-surface-container-lowest flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            {isNew ? 'Create Dish' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
