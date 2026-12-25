import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban,
  Check,
  ChevronLeft,
  Heart,
  MapPin,
  Minus,
  Monitor,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { ExtraOption, FlavorOption, MenuItem } from '../../data/menu';
import {
  StoreConfig,
  formatMoney,
  getSizeDiscountPercent,
  getStartingSize,
  getStoreAvailability,
} from '../../data/store';
import { BrandLogo } from '../BrandLogo';
import { FoodImage } from '../FoodImage';
import { useModalLock } from './useModalLock';

interface AdminMenuPreviewModalProps {
  config: StoreConfig;
  onClose: () => void;
}

type PreviewViewport = 'mobile' | 'desktop';
type PreviewScreen = 'menu' | 'dish' | 'bag';

interface PreviewBagItem {
  key: string;
  itemId: string;
  name: string;
  image: string;
  sizeLabel: string;
  flavorLabel?: string;
  extrasLabel?: string;
  unitPrice: number;
  quantity: number;
}

export function AdminMenuPreviewModal({
  config,
  onClose,
}: AdminMenuPreviewModalProps) {
  useModalLock(true);

  const [viewport, setViewport] = useState<PreviewViewport>('mobile');
  const [screen, setScreen] = useState<PreviewScreen>('menu');
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState<string>('');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);

  // Interactive dish builder state (sandbox only — never touches real cart)
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [selectedFlavorId, setSelectedFlavorId] = useState<string>('');
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [qty, setQty] = useState<number>(1);

  // Sandbox preview bag state
  const [bag, setBag] = useState<PreviewBagItem[]>([]);
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>(
    config.pricing.pickupEnabled ? 'pickup' : 'delivery'
  );
  const [previewNotice, setPreviewNotice] = useState<string>('');

  useEffect(() => {
    if (!previewNotice) return;
    const t = window.setTimeout(() => setPreviewNotice(''), 2000);
    return () => window.clearTimeout(t);
  }, [previewNotice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (screen === 'dish' || screen === 'bag') {
          setScreen('menu');
          setSelectedDish(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, screen]);

  const currency = config.pricing.currency;
  const labels = config.sections.labels;
  const availability = useMemo(
    () => getStoreAvailability(config.hours),
    [config.hours]
  );
  const visibleCategories = useMemo(
    () => [
      'All',
      ...config.categories.filter((c) => c.visible).map((c) => c.name),
    ],
    [config.categories]
  );

  useEffect(() => {
    if (!visibleCategories.includes(category)) {
      setCategory('All');
    }
  }, [visibleCategories, category]);

  const dealsName = config.sections.dealsCategoryName || 'Deals';

  const popularItems = useMemo(
    () => config.menuItems.filter((item) => item.popular),
    [config.menuItems]
  );

  const recommendedItems = useMemo(
    () => config.menuItems.filter((item) => item.recommended),
    [config.menuItems]
  );

  const dealItems = useMemo(
    () => config.menuItems.filter((item) => item.category === dealsName),
    [config.menuItems, dealsName]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return config.menuItems.filter((item) => {
      if (savedOnly && !favoriteIds.includes(item.id)) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [config.menuItems, category, query, savedOnly, favoriteIds]);

  const showCuratedSections = category === 'All' && !query.trim() && !savedOnly;

  const bagCount = bag.reduce((sum, l) => sum + l.quantity, 0);
  const bagSubtotal = bag.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const bagFee =
    bag.length === 0
      ? 0
      : fulfillment === 'pickup'
        ? config.pricing.pickupFee
        : config.pricing.deliveryFee;
  const bagTotal = bagSubtotal + bagFee;

  const openDish = (item: MenuItem) => {
    setSelectedDish(item);
    setSelectedSizeId(item.defaultSizeId || item.sizes[0]?.id || '');
    setSelectedFlavorId(item.defaultFlavorId || item.flavors?.[0]?.id || '');
    setSelectedExtraIds([]);
    setQty(1);
    setScreen('dish');
  };

  const toggleFavorite = (itemId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const addItemToBag = (entry: Omit<PreviewBagItem, 'quantity'>, quantity: number) => {
    setBag((prev) => {
      const existing = prev.find((l) => l.key === entry.key);
      if (existing) {
        return prev.map((l) =>
          l.key === entry.key ? { ...l, quantity: l.quantity + quantity } : l
        );
      }
      return [...prev, { ...entry, quantity }];
    });
    setPreviewNotice(`Added ${quantity}× ${entry.name} to preview bag`);
  };

  const handleQuickAdd = (item: MenuItem) => {
    if (!item.available) return;
    const defaultSize =
      item.sizes.find((s) => s.id === item.defaultSizeId) ?? item.sizes[0];
    if (!defaultSize) return;
    const defaultFlavor = item.flavors?.find((f) => f.id === item.defaultFlavorId);
    const unitPrice = defaultSize.price + (defaultFlavor?.priceDelta ?? 0);
    addItemToBag(
      {
        key: `${item.id}::${defaultSize.id}::${defaultFlavor?.id ?? ''}::`,
        itemId: item.id,
        name: item.shortName,
        image: item.image,
        sizeLabel: defaultSize.label,
        flavorLabel: defaultFlavor?.label,
        unitPrice,
      },
      1
    );
  };

  const activeSize = selectedDish
    ? selectedDish.sizes.find((s) => s.id === selectedSizeId) ?? selectedDish.sizes[0]
    : undefined;
  const activeFlavor: FlavorOption | undefined = selectedDish?.flavors?.find(
    (f) => f.id === selectedFlavorId
  );
  const activeExtras: ExtraOption[] = selectedDish
    ? selectedDish.extras.filter((ex) => selectedExtraIds.includes(ex.id))
    : [];
  const activeUnitPrice =
    (activeSize?.price ?? 0) +
    (activeFlavor?.priceDelta ?? 0) +
    activeExtras.reduce((sum, ex) => sum + ex.price, 0);

  const handleAddConfiguredDish = () => {
    if (!selectedDish || !selectedDish.available || !activeSize) return;
    const extraKey = activeExtras
      .map((e) => e.id)
      .sort()
      .join('|');
    addItemToBag(
      {
        key: `${selectedDish.id}::${activeSize.id}::${activeFlavor?.id ?? ''}::${extraKey}`,
        itemId: selectedDish.id,
        name: selectedDish.shortName,
        image: selectedDish.image,
        sizeLabel: activeSize.label,
        flavorLabel: activeFlavor?.label,
        extrasLabel: activeExtras.map((e) => e.label).join(', ') || undefined,
        unitPrice: activeUnitPrice,
      },
      qty
    );
    setScreen('menu');
    setSelectedDish(null);
  };

  const gridClass =
    viewport === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  const renderCard = (item: MenuItem) => {
    const startingSize = getStartingSize(item);
    const startingPrice = startingSize?.price ?? 0;
    const discountPct = startingSize ? getSizeDiscountPercent(startingSize) : 0;
    const isFav = favoriteIds.includes(item.id);
    const qtyInBag = bag
      .filter((l) => l.itemId === item.id)
      .reduce((sum, l) => sum + l.quantity, 0);

    return (
      <article
        key={item.id}
        className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-2.5 flex flex-col gap-2 shadow-[0_2px_10px_rgba(30,27,27,0.03)] hover:border-primary/50 transition-colors min-w-0"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 font-label text-[10px] font-medium whitespace-nowrap ${
              item.available
                ? 'bg-success-soft text-on-success-soft'
                : 'bg-error-soft text-on-error-soft'
            }`}
          >
            {item.available ? 'In Stock' : 'Sold Out'}
          </span>
          <button
            type="button"
            onClick={() => toggleFavorite(item.id)}
            aria-pressed={isFav}
            aria-label={
              isFav
                ? `Remove ${item.name} from preview favorites`
                : `Save ${item.name} in preview`
            }
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isFav ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <Heart
              className="w-3.5 h-3.5"
              fill={isFav ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => openDish(item)}
          className="text-left flex flex-col gap-2 cursor-pointer min-w-0"
        >
          <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-surface-container-low relative">
            <FoodImage
              src={item.image}
              alt={item.name}
              className={`w-full h-full object-cover ${
                item.available ? '' : 'grayscale opacity-60'
              }`}
            />
            {!item.available && (
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                <Ban className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-0.5 min-w-0">
            <h3 className="font-title text-[13px] font-semibold text-on-surface truncate">
              {item.shortName}
            </h3>
            <p className="font-label text-[11px] text-on-surface-variant truncate">
              {item.category} · {item.prepMinutes}
            </p>
          </div>
        </button>

        <div className="flex items-center justify-between gap-2 pt-0.5 mt-auto">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-[10px] text-on-surface-variant leading-none flex items-center gap-1">
              <span>From</span>
              {discountPct > 0 && startingSize?.compareAtPrice && (
                <span className="line-through tabular-nums">
                  {formatMoney(startingSize.compareAtPrice, currency)}
                </span>
              )}
            </span>
            <span className="font-headline text-[13px] font-bold text-on-surface tabular-nums truncate flex items-center gap-1">
              <span>{formatMoney(startingPrice, currency)}</span>
              {discountPct > 0 && (
                <span className="rounded bg-primary-soft text-on-primary-soft px-1 py-0.2 font-label text-[9px] font-semibold">
                  -{discountPct}%
                </span>
              )}
            </span>
          </div>
          {item.available ? (
            <button
              type="button"
              onClick={() => handleQuickAdd(item)}
              aria-label={`Add ${item.name} to preview bag`}
              className="relative w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              {qtyInBag > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-on-surface text-surface text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-surface-container-lowest">
                  {qtyInBag}
                </span>
              )}
            </button>
          ) : (
            <span
              aria-label={`${item.name} is sold out`}
              className="w-8 h-8 rounded-lg bg-surface-container text-outline flex items-center justify-center shrink-0"
            >
              <Ban className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
        </div>
      </article>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overscroll-none touch-none"
      role="dialog"
      aria-modal="true"
      aria-label="Live menu preview"
      onWheel={(e) => e.stopPropagation()}
    >
      {/* Frozen dark backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl h-[92vh] sm:h-[88vh] rounded-2xl bg-surface-container-low border border-outline-variant/80 shadow-2xl flex flex-col overflow-hidden touch-auto animate-surface-in">
        {/* Preview Controls Header */}
        <div className="h-14 px-4 sm:px-5 bg-surface-container-lowest border-b border-outline-variant/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display text-[14px] sm:text-[15px] font-bold text-on-surface truncate">
              Menu Preview
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-primary-soft text-on-primary-soft font-label text-[11px] font-semibold whitespace-nowrap">
              Interactive Sandbox
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Preview screen size"
              className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-outline-variant/80 bg-surface"
            >
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                aria-pressed={viewport === 'mobile'}
                aria-label="Mobile preview"
                className={`px-2.5 py-1 rounded-md font-label text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                Mobile
              </button>
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                aria-pressed={viewport === 'desktop'}
                aria-label="Desktop preview"
                className={`px-2.5 py-1 rounded-md font-label text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                Desktop
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu preview"
              className="w-9 h-9 rounded-lg border border-outline-variant/80 bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Preview Stage (definite height so inner frame scrolls smoothly) */}
        <div className="flex-1 min-h-0 p-3 sm:p-5 flex justify-center bg-surface-container overflow-hidden">
          <div
            className={`relative w-full h-full bg-surface text-on-surface border border-outline-variant/80 shadow-lg flex flex-col overflow-hidden transition-all ${
              viewport === 'mobile'
                ? 'max-w-[400px] rounded-[24px]'
                : 'max-w-4xl rounded-2xl'
            }`}
          >
            {/* Inner Scroll Area */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
              {screen === 'dish' && selectedDish ? (
                <div className="flex flex-col flex-1">
                  <div className="sticky top-0 z-10 px-4 py-3 border-b border-outline-variant/70 bg-surface-container-lowest/95 backdrop-blur-sm flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScreen('menu');
                        setSelectedDish(null);
                      }}
                      className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-on-surface hover:text-primary cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      Back
                    </button>
                    <span
                      className={`rounded-full px-2 py-0.5 font-label text-[11px] font-medium ${
                        selectedDish.available
                          ? 'bg-success-soft text-on-success-soft'
                          : 'bg-error-soft text-on-error-soft'
                      }`}
                    >
                      {selectedDish.available ? 'In Stock' : 'Sold Out'}
                    </span>
                  </div>

                  <div className="aspect-[16/10] w-full bg-surface-container-low overflow-hidden shrink-0">
                    <FoodImage
                      src={selectedDish.image}
                      alt={selectedDish.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-4 sm:p-5 flex flex-col gap-4 pb-6">
                    <div>
                      <p className="font-label text-[11px] font-medium text-primary">
                        {selectedDish.category} · {selectedDish.prepMinutes}
                      </p>
                      <h2 className="font-headline text-[20px] font-bold text-on-surface mt-0.5">
                        {selectedDish.name}
                      </h2>
                      <p className="font-body text-[13px] text-on-surface-variant mt-1.5 leading-relaxed">
                        {selectedDish.description}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <h3 className="font-label text-[12px] font-semibold text-on-surface">
                        {labels?.chooseSizeLabel || 'Choose Size'}
                      </h3>
                      <div
                        className={`grid gap-2 ${
                          viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
                        }`}
                      >
                        {selectedDish.sizes.map((s) => {
                          const active = s.id === activeSize?.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedSizeId(s.id)}
                              aria-pressed={active}
                              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary-soft/60 text-on-primary-soft'
                                  : 'border-outline-variant/80 bg-surface-container-lowest text-on-surface hover:border-primary/50'
                              }`}
                            >
                              <span className="font-label text-[12px] font-medium truncate">
                                {s.label}
                              </span>
                              <span className="font-mono text-[12px] font-semibold tabular-nums whitespace-nowrap">
                                {formatMoney(s.price, currency)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedDish.flavors && selectedDish.flavors.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="font-label text-[12px] font-semibold text-on-surface">
                          {labels?.chooseFlavorLabel || 'Choose Flavor'}
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedDish.flavors.map((f) => {
                            const active = f.id === activeFlavor?.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setSelectedFlavorId(f.id)}
                                aria-pressed={active}
                                className={`rounded-full border px-3 py-1 font-label text-[11px] font-medium transition-colors cursor-pointer ${
                                  active
                                    ? 'border-primary bg-primary text-on-primary'
                                    : 'border-outline-variant/80 bg-surface-container-lowest text-on-surface hover:border-primary/50'
                                }`}
                              >
                                {f.label}
                                {(f.priceDelta ?? 0) > 0
                                  ? ` (+${formatMoney(f.priceDelta ?? 0, currency)})`
                                  : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {selectedDish.extras.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="font-label text-[12px] font-semibold text-on-surface">
                          {labels?.addExtrasLabel || 'Add Extras'}
                        </h3>
                        <div className="flex flex-col gap-1.5">
                          {selectedDish.extras.map((ex) => {
                            const checked = selectedExtraIds.includes(ex.id);
                            return (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() =>
                                  setSelectedExtraIds((prev) =>
                                    prev.includes(ex.id)
                                      ? prev.filter((id) => id !== ex.id)
                                      : [...prev, ex.id]
                                  )
                                }
                                aria-pressed={checked}
                                className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                  checked
                                    ? 'border-primary bg-primary-soft/50'
                                    : 'border-outline-variant/80 bg-surface-container-lowest hover:border-primary/50'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                      checked
                                        ? 'bg-primary border-primary text-on-primary'
                                        : 'border-outline-variant bg-surface'
                                    }`}
                                  >
                                    {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                                  </span>
                                  <span className="font-label text-[12px] text-on-surface truncate">
                                    {ex.label}
                                  </span>
                                </span>
                                <span className="font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                                  {ex.price > 0 ? `+${formatMoney(ex.price, currency)}` : 'Free'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : screen === 'bag' ? (
                <div className="flex flex-col flex-1">
                  <div className="sticky top-0 z-10 px-4 py-3 border-b border-outline-variant/70 bg-surface-container-lowest/95 backdrop-blur-sm flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setScreen('menu')}
                      className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-on-surface hover:text-primary cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      Back to Menu
                    </button>
                    {bag.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBag([])}
                        className="font-label text-[12px] font-medium text-error hover:underline cursor-pointer"
                      >
                        Clear Bag
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex flex-col gap-4">
                    <div>
                      <h2 className="font-headline text-[19px] font-bold text-on-surface">
                        Preview Bag ({bagCount})
                      </h2>
                      <p className="font-label text-[11px] text-on-surface-variant mt-0.5">
                        Test checkout totals here. Items added in preview never create real orders.
                      </p>
                    </div>

                    {bag.length === 0 ? (
                      <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-8 text-center">
                        <p className="font-body text-[13px] text-on-surface-variant">
                          Your preview bag is empty. Add items from the menu preview to test pricing and fees.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col gap-2.5">
                          {bag.map((line) => (
                            <div
                              key={line.key}
                              className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3 flex items-center gap-3"
                            >
                              <div className="w-14 h-14 rounded-lg overflow-hidden bg-surface-container-low shrink-0">
                                <FoodImage
                                  src={line.image}
                                  alt={line.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                                  {line.name}
                                </p>
                                <p className="font-label text-[11px] text-on-surface-variant truncate">
                                  {line.sizeLabel}
                                  {line.flavorLabel ? ` · ${line.flavorLabel}` : ''}
                                </p>
                                {line.extrasLabel && (
                                  <p className="font-label text-[10px] text-on-surface-variant truncate">
                                    {line.extrasLabel}
                                  </p>
                                )}
                                <p className="font-mono text-[12px] font-semibold text-primary tabular-nums mt-0.5">
                                  {formatMoney(line.unitPrice * line.quantity, currency)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBag((prev) =>
                                      prev
                                        .map((l) =>
                                          l.key === line.key
                                            ? { ...l, quantity: l.quantity - 1 }
                                            : l
                                        )
                                        .filter((l) => l.quantity > 0)
                                    )
                                  }
                                  aria-label={`Decrease quantity for ${line.name}`}
                                  className="w-7 h-7 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                                >
                                  {line.quantity === 1 ? (
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                <span className="w-6 text-center font-mono text-[12px] font-semibold tabular-nums">
                                  {line.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBag((prev) =>
                                      prev.map((l) =>
                                        l.key === line.key
                                          ? { ...l, quantity: l.quantity + 1 }
                                          : l
                                      )
                                    )
                                  }
                                  aria-label={`Increase quantity for ${line.name}`}
                                  className="w-7 h-7 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3.5 flex flex-col gap-3">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setFulfillment('pickup')}
                              disabled={!config.pricing.pickupEnabled}
                              className={`min-h-[38px] rounded-lg border font-label text-[12px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                fulfillment === 'pickup'
                                  ? 'border-primary bg-primary-soft text-on-primary-soft'
                                  : 'border-outline-variant text-on-surface'
                              }`}
                            >
                              Pickup ({formatMoney(config.pricing.pickupFee, currency)})
                            </button>
                            <button
                              type="button"
                              onClick={() => setFulfillment('delivery')}
                              disabled={!config.pricing.deliveryEnabled}
                              className={`min-h-[38px] rounded-lg border font-label text-[12px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                fulfillment === 'delivery'
                                  ? 'border-primary bg-primary-soft text-on-primary-soft'
                                  : 'border-outline-variant text-on-surface'
                              }`}
                            >
                              Delivery ({formatMoney(config.pricing.deliveryFee, currency)})
                            </button>
                          </div>

                          <div className="flex flex-col gap-1.5 text-[13px] pt-2 border-t border-outline-variant/60">
                            <div className="flex justify-between text-on-surface-variant">
                              <span>Subtotal</span>
                              <span className="font-mono tabular-nums">
                                {formatMoney(bagSubtotal, currency)}
                              </span>
                            </div>
                            <div className="flex justify-between text-on-surface-variant">
                              <span>
                                {fulfillment === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatMoney(bagFee, currency)}
                              </span>
                            </div>
                            <div className="flex justify-between font-bold text-on-surface text-[15px] pt-1.5 border-t border-outline-variant/50">
                              <span>Total</span>
                              <span className="font-mono tabular-nums text-primary">
                                {formatMoney(bagTotal, currency)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col">
                  {/* Preview Store Header */}
                  <div className="sticky top-0 z-10 px-4 py-3 flex items-center justify-between gap-2.5 border-b border-outline-variant/50 bg-surface-container-lowest/95 backdrop-blur-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BrandLogo
                        logoStyle={config.branding.logoStyle}
                        logoUrl={config.branding.logoUrl}
                        brandName={config.branding.brand}
                        className="w-9 h-9 shrink-0"
                        iconClassName="w-4 h-4"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-[14px] font-bold text-on-surface truncate">
                            {config.branding.brand}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-label text-[10px] font-medium shrink-0 ${
                              availability.isOpen
                                ? 'bg-success-soft text-on-success-soft'
                                : 'bg-error-soft text-on-error-soft'
                            }`}
                          >
                            {availability.statusLabel}
                          </span>
                        </div>
                        <p className="font-label text-[11px] text-on-surface-variant truncate">
                          {config.contact.area} · {config.hours.hoursShort}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setScreen('bag')}
                      aria-label={`Open preview bag (${bagCount} items)`}
                      className="min-h-[34px] px-2.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer shrink-0 tabular-nums"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{bagCount}</span>
                    </button>
                  </div>

                  {/* Preview Body */}
                  <div className="p-4 flex flex-col gap-4">
                    {config.sections.announcementEnabled &&
                      config.sections.announcementText.trim() && (
                        <div className="rounded-xl bg-primary-soft/75 border border-primary/20 px-3 py-2 flex items-center gap-2">
                          {config.sections.announcementBadge.trim() && (
                            <span className="rounded-md bg-primary text-on-primary px-1.5 py-0.5 font-label text-[10px] font-semibold shrink-0">
                              {config.sections.announcementBadge}
                            </span>
                          )}
                          <p className="font-label text-[11px] font-medium text-on-primary-soft truncate">
                            {config.sections.announcementText}
                          </p>
                        </div>
                      )}

                    {!availability.isOpen && (
                      <div className="rounded-xl bg-error-soft/70 border border-error/20 px-3 py-2 font-label text-[11px] font-medium text-on-error-soft">
                        {availability.bannerMessage}
                      </div>
                    )}

                    <h2 className="font-display text-[25px] sm:text-[28px] font-bold text-on-surface leading-[1.12]">
                      {config.branding.heroLine1}
                      <br />
                      {config.branding.heroLine2Prefix}{' '}
                      <span className="text-primary">
                        {config.branding.heroLine2Highlight}
                      </span>
                    </h2>

                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={config.sections.searchPlaceholder}
                        aria-label="Search menu preview"
                        className="w-full h-10 rounded-full bg-surface-container-lowest border border-outline-variant/80 pl-10 pr-9 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Clear preview search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {visibleCategories.map((cat) => {
                        const active = !savedOnly && category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setSavedOnly(false);
                              setCategory(cat);
                            }}
                            className={`px-3 py-1.5 rounded-full font-label text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                              active
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:border-primary/50'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setSavedOnly((prev) => !prev)}
                        className={`px-3 py-1.5 rounded-full font-label text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                          savedOnly
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:border-primary/50'
                        }`}
                      >
                        <Heart className="w-3 h-3" aria-hidden="true" />
                        Saved ({favoriteIds.length})
                      </button>
                    </div>

                    {showCuratedSections ? (
                      <>
                        {config.sections.showPopularSection && popularItems.length > 0 && (
                          <section className="flex flex-col gap-2.5">
                            <h3 className="font-title text-[15px] font-bold text-on-surface">
                              {config.sections.popularTitle}
                            </h3>
                            <div className={`grid gap-2.5 ${gridClass}`}>
                              {popularItems.map(renderCard)}
                            </div>
                          </section>
                        )}

                        {config.sections.showRecommendedSection &&
                          recommendedItems.length > 0 && (
                            <section className="flex flex-col gap-2.5">
                              <h3 className="font-title text-[15px] font-bold text-on-surface">
                                {config.sections.recommendedTitle}
                              </h3>
                              <div className={`grid gap-2.5 ${gridClass}`}>
                                {recommendedItems.map(renderCard)}
                              </div>
                            </section>
                          )}

                        {dealItems.length > 0 && (
                          <section className="flex flex-col gap-2.5">
                            <h3 className="font-title text-[15px] font-bold text-on-surface">
                              {labels?.dealsTitle || dealsName} ({dealItems.length})
                            </h3>
                            <div className={`grid gap-2.5 ${gridClass}`}>
                              {dealItems
                                .slice(0, Math.max(1, config.sections.dealsPreviewCount))
                                .map(renderCard)}
                            </div>
                          </section>
                        )}

                        <section className="flex flex-col gap-2.5">
                          <h3 className="font-title text-[15px] font-bold text-on-surface">
                            All Dishes ({config.menuItems.length})
                          </h3>
                          <div className={`grid gap-2.5 ${gridClass}`}>
                            {config.menuItems.map(renderCard)}
                          </div>
                        </section>
                      </>
                    ) : (
                      <section className="flex flex-col gap-2.5">
                        <h3 className="font-title text-[15px] font-bold text-on-surface">
                          {savedOnly
                            ? `Saved Favorites (${filteredItems.length})`
                            : category === 'All'
                              ? `Search Results (${filteredItems.length})`
                              : `${category} (${filteredItems.length})`}
                        </h3>
                        {filteredItems.length === 0 ? (
                          <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-6 text-center">
                            <p className="font-body text-[13px] text-on-surface-variant">
                              {savedOnly
                                ? 'Tap the heart icon on any dish to save it here in preview.'
                                : 'No dishes match this filter.'}
                            </p>
                          </div>
                        ) : (
                          <div className={`grid gap-2.5 ${gridClass}`}>
                            {filteredItems.map(renderCard)}
                          </div>
                        )}
                      </section>
                    )}

                    {/* Footer summary */}
                    <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-3.5 flex items-start gap-2.5">
                      <MapPin
                        className="w-4 h-4 text-primary mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-title text-[13px] font-semibold text-on-surface">
                          {config.contact.streetAddress}
                        </p>
                        <p className="font-label text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
                          {config.hours.fulfillmentNote}
                          {!config.hours.fulfillmentNote
                            .toLowerCase()
                            .includes(config.hours.prepRange.toLowerCase()) &&
                          config.hours.prepRange.trim()
                            ? ` · ${config.hours.prepRange}`
                            : ''}{' '}
                          · Pickup {formatMoney(config.pricing.pickupFee, currency)} ·
                          Delivery {formatMoney(config.pricing.deliveryFee, currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Bar for Dish Builder or Toast */}
            {screen === 'dish' && selectedDish && (
              <div className="px-4 py-3 border-t border-outline-variant/70 bg-surface-container-lowest flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQty((n) => Math.max(1, n - 1))}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center font-mono text-[14px] font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((n) => n + 1)}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!selectedDish.available}
                  onClick={handleAddConfiguredDish}
                  className="flex-1 min-h-[40px] px-4 rounded-xl bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:bg-surface-container disabled:text-outline disabled:cursor-not-allowed tabular-nums truncate"
                >
                  {selectedDish.available
                    ? `Add · ${formatMoney(activeUnitPrice * qty, currency)}`
                    : 'Sold Out'}
                </button>
              </div>
            )}

            {screen === 'menu' && bagCount > 0 && (
              <div className="px-4 py-2.5 border-t border-outline-variant/70 bg-surface-container-lowest shrink-0">
                <button
                  type="button"
                  onClick={() => setScreen('bag')}
                  className="w-full min-h-[40px] px-4 rounded-xl bg-primary text-on-primary font-label text-[13px] font-semibold flex items-center justify-between gap-3 hover:bg-primary-container transition-colors cursor-pointer tabular-nums"
                >
                  <span>View Preview Bag ({bagCount})</span>
                  <span className="font-mono">{formatMoney(bagSubtotal, currency)}</span>
                </button>
              </div>
            )}

            {previewNotice && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-full bg-on-surface text-surface px-3.5 py-1.5 font-label text-[11px] font-medium shadow-md whitespace-nowrap"
              >
                {previewNotice}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
