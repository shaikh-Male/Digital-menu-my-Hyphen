import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  OrderLineSummary,
  OrderRecord,
  getItemUnitPrice,
} from '../data/menu';
import {
  StoreConfig,
  buildWhatsappUrl,
  computeCheckoutTotals,
  formatMoney,
  generateSafeOrderNumber,
  getStoreAvailability,
  validateCustomerPhone,
} from '../data/store';
import { FoodImage } from './FoodImage';

interface SelectedItemsViewProps {
  config: StoreConfig;
  items: CartItem[];
  existingOrders?: OrderRecord[];
  onBackToMenu: () => void;
  onEditLine: (line: CartItem) => void;
  onUpdateQuantity: (lineId: string, delta: number) => void;
  onRemoveLine: (lineId: string) => void;
  onClearCart: () => void;
  onOrderConfirmed: (record: OrderRecord) => void;
}

type FulfillmentMode = 'pickup' | 'delivery';

export function SelectedItemsView({
  config,
  items,
  existingOrders = [],
  onBackToMenu,
  onEditLine,
  onUpdateQuantity,
  onRemoveLine,
  onClearCart,
  onOrderConfirmed,
}: SelectedItemsViewProps) {
  const currency = config.pricing.currency;
  const defaultMode: FulfillmentMode = config.pricing.pickupEnabled
    ? 'pickup'
    : 'delivery';
  const [fulfillment, setFulfillment] = useState<FulfillmentMode>(defaultMode);
  const [deliveryZoneId, setDeliveryZoneId] = useState<string>(
    config.pricing.deliveryZones?.[0]?.id ?? ''
  );
  const enabledPaymentMethods = useMemo(
    () => config.pricing.paymentMethods.filter((pm) => pm.enabled),
    [config.pricing.paymentMethods]
  );
  const [paymentMethodId, setPaymentMethodId] = useState<string>(
    enabledPaymentMethods[0]?.id ?? ''
  );
  const [promoDraft, setPromoDraft] = useState('');
  const [appliedPromoInput, setAppliedPromoInput] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
  }>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const availability = useMemo(
    () => getStoreAvailability(config.hours),
    [config.hours]
  );

  // Keep selected zone valid if admin edits delivery zones
  useEffect(() => {
    const zones = config.pricing.deliveryZones ?? [];
    if (zones.length === 0) {
      if (deliveryZoneId) setDeliveryZoneId('');
      return;
    }
    if (!zones.some((z) => z.id === deliveryZoneId)) {
      setDeliveryZoneId(zones[0].id);
    }
  }, [config.pricing.deliveryZones, deliveryZoneId]);

  // Keep selected payment method valid if admin disables one
  useEffect(() => {
    if (enabledPaymentMethods.length === 0) {
      if (paymentMethodId) setPaymentMethodId('');
      return;
    }
    if (!enabledPaymentMethods.some((pm) => pm.id === paymentMethodId)) {
      setPaymentMethodId(enabledPaymentMethods[0].id);
    }
  }, [enabledPaymentMethods, paymentMethodId]);

  const phonePreview = useMemo(
    () => validateCustomerPhone('', config.contact),
    [config.contact]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          getItemUnitPrice(item.basePrice, item.selectedExtras, item.flavorPrice ?? 0) *
            item.quantity,
        0
      ),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const effectiveFulfillment: FulfillmentMode =
    fulfillment === 'pickup' && !config.pricing.pickupEnabled && config.pricing.deliveryEnabled
      ? 'delivery'
      : fulfillment === 'delivery' && !config.pricing.deliveryEnabled && config.pricing.pickupEnabled
      ? 'pickup'
      : fulfillment;

  const selectedZone =
    effectiveFulfillment === 'delivery'
      ? config.pricing.deliveryZones.find((z) => z.id === deliveryZoneId)
      : undefined;

  const selectedPayment =
    enabledPaymentMethods.find((pm) => pm.id === paymentMethodId) ??
    enabledPaymentMethods[0];

  const calc = useMemo(
    () =>
      computeCheckoutTotals({
        subtotal,
        fulfillment: effectiveFulfillment,
        pricing: config.pricing,
        deliveryZoneId: selectedZone?.id,
        promoCodeInput: appliedPromoInput,
        itemCount,
      }),
    [subtotal, effectiveFulfillment, config.pricing, selectedZone?.id, appliedPromoInput, itemCount]
  );

  const unavailableLineIds = useMemo(() => {
    const set = new Set<string>();
    for (const line of items) {
      const catalog = config.menuItems.find((m) => m.id === line.itemId);
      if (!catalog || !catalog.available) {
        set.add(line.lineId);
      }
    }
    return set;
  }, [items, config.menuItems]);

  const hasUnavailableItems = unavailableLineIds.size > 0;
  const noFulfillmentEnabled =
    !config.pricing.pickupEnabled && !config.pricing.deliveryEnabled;
  const checkoutBlocked =
    !availability.canOrder ||
    hasUnavailableItems ||
    noFulfillmentEnabled ||
    calc.belowMinOrder;

  const deliveryBaseFeeLabel = useMemo(() => {
    const zones = config.pricing.deliveryZones ?? [];
    if (zones.length > 0) {
      const activeFee = selectedZone?.fee ?? zones[0].fee;
      return formatMoney(activeFee, currency);
    }
    return formatMoney(config.pricing.deliveryFee, currency);
  }, [config.pricing.deliveryZones, config.pricing.deliveryFee, selectedZone, currency]);

  const handleApplyPromo = () => {
    const cleaned = promoDraft.trim().toUpperCase();
    setAppliedPromoInput(cleaned);
  };

  const handleRemovePromo = () => {
    setPromoDraft('');
    setAppliedPromoInput('');
  };

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || checkoutBlocked) return;

    const errors: { name?: string; phone?: string; address?: string } = {};
    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    const phoneCheck = validateCustomerPhone(trimmedPhone, config.contact);
    if (!phoneCheck.valid) {
      errors.phone = phoneCheck.error || `Enter a valid phone number (e.g. ${phoneCheck.example}).`;
    }
    if (effectiveFulfillment === 'delivery' && trimmedAddress.length < 8) {
      errors.address = 'Please enter a complete delivery address.';
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const now = new Date();
    const prefix = (config.pricing.orderPrefix || 'EB').trim().toUpperCase();
    const orderNumber = generateSafeOrderNumber(prefix, existingOrders);
    const paymentLabel = selectedPayment?.label || 'Cash on Delivery';

    const structuredItems: OrderLineSummary[] = items.map((line) => ({
      itemId: line.itemId,
      category: line.category,
      name: line.name,
      sizeLabel: line.flavorLabel ? `${line.sizeLabel}, ${line.flavorLabel}` : line.sizeLabel,
      unitPrice: getItemUnitPrice(
        line.basePrice,
        line.selectedExtras,
        line.flavorPrice ?? 0
      ),
      quantity: line.quantity,
    }));

    const itemLines = items.map((line) => {
      const unit = getItemUnitPrice(
        line.basePrice,
        line.selectedExtras,
        line.flavorPrice ?? 0
      );
      const variantText = line.flavorLabel
        ? `${line.sizeLabel}, ${line.flavorLabel}`
        : line.sizeLabel;
      const extrasText =
        line.selectedExtras.length > 0
          ? ` (${line.selectedExtras.map((ex) => ex.label).join(', ')})`
          : '';
      return `• ${line.quantity}x ${line.name} — ${variantText}${extrasText} · ${formatMoney(unit * line.quantity, currency)}`;
    });

    const modeLine =
      effectiveFulfillment === 'pickup'
        ? `Pickup (${config.contact.area})`
        : selectedZone
        ? `Delivery (${selectedZone.name})`
        : 'Delivery';

    const whatsappMessage = [
      `Order ${orderNumber} — ${config.branding.brand}`,
      `Mode: ${modeLine}`,
      `Payment: ${paymentLabel}`,
      `Name: ${trimmedName}`,
      `Phone: ${trimmedPhone}`,
      effectiveFulfillment === 'delivery' ? `Address: ${trimmedAddress}` : null,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
      '',
      ...itemLines,
      '',
      `Subtotal: ${formatMoney(calc.subtotal, currency)}`,
      calc.discountAmount > 0 && calc.appliedPromo
        ? `Promo (${calc.appliedPromo.code}): -${formatMoney(calc.discountAmount, currency)}`
        : null,
      `${effectiveFulfillment === 'pickup' ? 'Pickup fee' : 'Delivery fee'}: ${
        calc.freeDeliveryApplied ? 'Free' : formatMoney(calc.serviceFee, currency)
      }`,
      calc.packagingFee > 0
        ? `Packaging fee: ${formatMoney(calc.packagingFee, currency)}`
        : null,
      calc.taxAmount > 0
        ? `${config.pricing.taxLabel || 'Tax'} (${config.pricing.taxPercent}%): ${formatMoney(calc.taxAmount, currency)}`
        : calc.taxIncludedAmount > 0
        ? `Includes ${formatMoney(calc.taxIncludedAmount, currency)} ${config.pricing.taxLabel || 'tax'}`
        : null,
      `Total (${paymentLabel}): ${formatMoney(calc.total, currency)}`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const record: OrderRecord = {
      orderNumber,
      createdAt: now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtIso: now.toISOString(),
      fulfillment: effectiveFulfillment,
      customerName: trimmedName,
      phone: trimmedPhone,
      address: effectiveFulfillment === 'delivery' ? trimmedAddress : '',
      deliveryZone: selectedZone?.name,
      notes: notes.trim(),
      paymentMethod: paymentLabel,
      promoCode: calc.appliedPromo?.code,
      discountAmount: calc.discountAmount,
      packagingFee: calc.packagingFee,
      taxAmount: calc.taxAmount + calc.taxIncludedAmount,
      subtotal: calc.subtotal,
      serviceFee: calc.serviceFee,
      total: calc.total,
      itemCount,
      items: structuredItems,
      whatsappMessage,
      status: 'new',
    };

    setConfirmedOrder(record);
    setCopyStatus('idle');
    onOrderConfirmed(record);
    onClearCart();
  };

  const handleCopySummary = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.whatsappMessage);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2500);
    } catch {
      setCopyStatus('failed');
    }
  };

  const whatsappUrl = confirmedOrder
    ? buildWhatsappUrl(config.contact.whatsappNumber, confirmedOrder.whatsappMessage)
    : '#';

  const deliveryEtaText =
    selectedZone?.eta?.trim() || config.hours.deliveryTimeRange || '';

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="w-full max-w-6xl mx-auto min-h-screen bg-surface flex flex-col animate-surface-in">
        {/* Perfectly centered sticky 3-column header */}
        <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/80 px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={onBackToMenu}
            className="justify-self-start min-h-[36px] inline-flex items-center gap-1 font-label text-[13px] font-medium text-on-surface hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            {config.sections.labels?.navMenuLabel || 'Menu'}
          </button>

          <span className="font-display text-lg font-bold text-primary whitespace-nowrap text-center">
            {confirmedOrder ? 'Order Ready' : 'Selected Items'}
          </span>

          <div className="justify-self-end">
            {items.length > 0 && !confirmedOrder && (
              <button
                type="button"
                onClick={onClearCart}
                className="font-label text-[12px] font-medium text-on-surface-variant hover:text-error transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </header>

        {confirmedOrder ? (
          <main className="px-5 sm:px-8 py-10 flex-1 flex flex-col items-center">
            <div className="w-full max-w-xl rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-col items-center text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-success-soft text-on-success-soft flex items-center justify-center">
                  <Check className="w-6 h-6" aria-hidden="true" />
                </div>
                <h1 className="type-headline-lg text-on-surface">
                  Order {confirmedOrder.orderNumber} ready
                </h1>
                <p className="type-body-md text-on-surface-variant max-w-md">
                  {confirmedOrder.fulfillment === 'pickup'
                    ? `Send this summary on WhatsApp to start your ${config.contact.area} pickup (${config.hours.prepRange}). You can track live status in Kitchen Info.`
                    : 'Send this summary on WhatsApp to confirm your delivery. You can track live status in Kitchen Info.'}
                </p>
              </div>

              {selectedPayment?.instructions && (
                <div className="rounded-xl bg-primary-soft/50 border border-primary/20 px-4 py-3 text-left">
                  <p className="font-label text-[11px] font-semibold text-primary">
                    {confirmedOrder.paymentMethod} Instructions
                  </p>
                  <p className="font-body text-[12px] text-on-surface mt-0.5 leading-relaxed">
                    {selectedPayment.instructions}
                  </p>
                </div>
              )}

              <textarea
                readOnly
                aria-label="Formatted WhatsApp order summary"
                value={confirmedOrder.whatsappMessage}
                rows={13}
                onFocus={(e) => e.currentTarget.select()}
                className="rounded-xl bg-surface p-4 border border-outline-variant/70 font-mono text-[12px] leading-relaxed text-on-surface resize-none focus:outline-none focus:border-primary"
              />

              {copyStatus === 'failed' && (
                <p className="font-label text-[12px] text-error text-center">
                  Automatic copy is blocked in this browser. Tap the summary box above to select and copy it manually.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-3 font-label text-[13px] font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  Open in WhatsApp
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface px-5 py-3 font-label text-[13px] font-semibold hover:bg-primary-soft transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="w-4 h-4 text-success" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      Copy message
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onBackToMenu();
                }}
                className="self-center font-label text-[13px] font-semibold text-primary hover:text-primary-container cursor-pointer"
              >
                Back to menu
              </button>
            </div>
          </main>
        ) : items.length === 0 ? (
          <main className="px-5 sm:px-8 py-16 flex-1 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary-soft text-primary flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="type-headline-lg text-on-surface">Your order is empty</h1>
            <p className="type-body-md text-on-surface-variant max-w-sm">
              Browse the {config.branding.brand} menu and customize your favorite dishes, sides, or drinks.
            </p>
            <button
              type="button"
              onClick={onBackToMenu}
              className="mt-1 rounded-full bg-primary text-on-primary px-6 py-3 font-label text-[14px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Browse menu
            </button>
          </main>
        ) : (
          <main className="px-4 sm:px-8 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Store closed / paused alert */}
            {!availability.isOpen && (
              <div
                role="alert"
                className="lg:col-span-12 rounded-2xl border border-error/30 bg-error-soft/70 text-on-error-soft px-4 py-3 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-[13px] font-semibold">
                    {availability.isPaused ? 'Ordering Temporarily Paused' : 'Kitchen Currently Closed'}
                  </p>
                  <p className="font-body text-[12px] opacity-90 mt-0.5">
                    {availability.bannerMessage}
                    {!availability.canOrder ? ' Checkout is paused until we reopen.' : ''}
                  </p>
                </div>
              </div>
            )}

            {/* Left Column: Cart Lines */}
            <section className="lg:col-span-7 flex flex-col gap-4" aria-label="Order items">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h1 className="type-headline-md text-on-surface">
                  Your items ({itemCount})
                </h1>
              </div>

              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 divide-y divide-outline-variant/60">
                {items.map((line) => {
                  const unit = getItemUnitPrice(
                    line.basePrice,
                    line.selectedExtras,
                    line.flavorPrice ?? 0
                  );
                  const lineTotal = unit * line.quantity;
                  const isUnavailable = unavailableLineIds.has(line.lineId);
                  return (
                    <article
                      key={line.lineId}
                      className={`p-4 flex items-start gap-4 ${
                        isUnavailable ? 'bg-error-soft/30' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onEditLine(line)}
                        className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container-low shrink-0 cursor-pointer"
                        aria-label={`Edit ${line.name}`}
                      >
                        <FoodImage
                          src={line.image}
                          alt={line.name}
                          className={`w-full h-full object-cover ${
                            isUnavailable ? 'grayscale opacity-65' : ''
                          }`}
                        />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onEditLine(line)}
                              className="text-left cursor-pointer"
                            >
                              <h2 className="type-title-md text-on-surface hover:text-primary transition-colors">
                                {line.name}
                              </h2>
                            </button>
                            {isUnavailable && (
                              <span className="rounded-full bg-error-soft text-on-error-soft px-2 py-0.5 font-label text-[11px] font-medium">
                                Sold Out
                              </span>
                            )}
                          </div>
                          <span className="font-headline text-[15px] font-bold text-primary tabular-nums shrink-0">
                            {formatMoney(lineTotal, currency)}
                          </span>
                        </div>

                        <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
                          {line.sizeLabel}
                          {line.flavorLabel && <> · {line.flavorLabel}</>}
                          {line.selectedExtras.length > 0 && (
                            <>
                              {' · '}
                              {line.selectedExtras.map((e) => e.label).join(', ')}
                            </>
                          )}
                        </p>

                        <button
                          type="button"
                          onClick={() => onEditLine(line)}
                          className="mt-1 font-label text-[11px] font-semibold text-primary hover:text-primary-container cursor-pointer"
                        >
                          Edit options
                        </button>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2 rounded-full bg-surface px-1 py-1 border border-outline-variant/70">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(line.lineId, -1)}
                              aria-label={`Decrease quantity for ${line.name}`}
                              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="font-title text-[13px] font-semibold text-on-surface w-4 text-center tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(line.lineId, 1)}
                              aria-label={`Increase quantity for ${line.name}`}
                              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveLine(line.lineId)}
                            aria-label={`Remove ${line.name}`}
                            className="min-h-[36px] px-2 inline-flex items-center gap-1 font-label text-[12px] text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onBackToMenu}
                className="self-start inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-primary hover:text-primary-container transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add more items
              </button>
            </section>

            {/* Right Column: Fulfillment & Checkout */}
            <form
              onSubmit={handlePlaceOrder}
              noValidate
              className="lg:col-span-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4"
            >
              <h2 className="type-title-lg text-on-surface">Order Summary</h2>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface border border-outline-variant/70">
                <button
                  type="button"
                  disabled={!config.pricing.pickupEnabled}
                  onClick={() => {
                    setFulfillment('pickup');
                    setFormErrors((e) => ({ ...e, address: undefined }));
                  }}
                  className={`rounded-full py-2 font-label text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    effectiveFulfillment === 'pickup'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Pickup ({formatMoney(config.pricing.pickupFee, currency)})
                </button>
                <button
                  type="button"
                  disabled={!config.pricing.deliveryEnabled}
                  onClick={() => setFulfillment('delivery')}
                  className={`rounded-full py-2 font-label text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    effectiveFulfillment === 'delivery'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Delivery ({deliveryBaseFeeLabel})
                </button>
              </div>

              {effectiveFulfillment === 'pickup' ? (
                <p className="flex items-start gap-2 rounded-xl bg-primary-soft/60 px-3 py-2.5 font-label text-[12px] text-on-primary-soft">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {config.contact.streetAddress} · {config.hours.prepRange}
                  </span>
                </p>
              ) : (
                <>
                  {config.pricing.deliveryZones.length > 0 && (
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-[12px] font-medium text-on-surface-variant">
                        Delivery zone
                      </span>
                      <select
                        value={deliveryZoneId}
                        onChange={(e) => setDeliveryZoneId(e.target.value)}
                        className="rounded-lg border border-outline-variant bg-surface px-3 py-2.5 text-[16px] sm:text-[13px] text-on-surface focus:outline-none focus:border-primary"
                      >
                        {config.pricing.deliveryZones.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name} — {formatMoney(zone.fee, currency)}
                            {zone.eta ? ` (${zone.eta})` : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {config.pricing.freeDeliveryThreshold > 0 && (
                    <div
                      className={`rounded-xl px-3 py-2 font-label text-[12px] flex items-center gap-2 ${
                        calc.freeDeliveryApplied
                          ? 'bg-success-soft text-on-success-soft'
                          : 'bg-surface border border-outline-variant/70 text-on-surface-variant'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {calc.freeDeliveryApplied ? (
                        <span className="font-semibold">Free delivery unlocked!</span>
                      ) : (
                        <span>
                          Add{' '}
                          <strong className="text-on-surface tabular-nums">
                            {formatMoney(calc.freeDeliveryRemaining, currency)}
                          </strong>{' '}
                          more for free delivery
                          {deliveryEtaText ? ` · Est. ${deliveryEtaText}` : ''}.
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium text-on-surface-variant">
                    Full name
                  </span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (formErrors.name) setFormErrors((er) => ({ ...er, name: undefined }));
                    }}
                    placeholder="e.g. Hamza Tariq"
                    aria-invalid={Boolean(formErrors.name)}
                    className={`rounded-lg border bg-surface px-3 py-2.5 text-[16px] sm:text-[13px] text-on-surface focus:outline-none focus:border-primary ${
                      formErrors.name ? 'border-error' : 'border-outline-variant'
                    }`}
                  />
                  {formErrors.name && (
                    <span className="font-label text-[11px] text-error">{formErrors.name}</span>
                  )}
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium text-on-surface-variant">
                    Phone / WhatsApp
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (formErrors.phone) setFormErrors((er) => ({ ...er, phone: undefined }));
                    }}
                    placeholder={phonePreview.example}
                    aria-invalid={Boolean(formErrors.phone)}
                    className={`rounded-lg border bg-surface px-3 py-2.5 text-[16px] sm:text-[13px] text-on-surface focus:outline-none focus:border-primary ${
                      formErrors.phone ? 'border-error' : 'border-outline-variant'
                    }`}
                  />
                  {formErrors.phone ? (
                    <span className="font-label text-[11px] text-error">{formErrors.phone}</span>
                  ) : (
                    <span className="font-label text-[11px] text-on-surface-variant">
                      Format example: {phonePreview.example}
                    </span>
                  )}
                </label>

                {effectiveFulfillment === 'delivery' && (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium text-on-surface-variant">
                      Delivery address
                    </span>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (formErrors.address) {
                          setFormErrors((er) => ({ ...er, address: undefined }));
                        }
                      }}
                      placeholder="House, street, block, area"
                      aria-invalid={Boolean(formErrors.address)}
                      className={`rounded-lg border bg-surface px-3 py-2.5 text-[16px] sm:text-[13px] text-on-surface focus:outline-none focus:border-primary ${
                        formErrors.address ? 'border-error' : 'border-outline-variant'
                      }`}
                    />
                    {formErrors.address && (
                      <span className="font-label text-[11px] text-error">
                        {formErrors.address}
                      </span>
                    )}
                  </label>
                )}

                {enabledPaymentMethods.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-[12px] font-medium text-on-surface-variant">
                      Payment method
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {enabledPaymentMethods.map((pm) => {
                        const active = pm.id === selectedPayment?.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethodId(pm.id)}
                            aria-pressed={active}
                            className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-primary bg-primary-soft/50 text-on-primary-soft'
                                : 'border-outline-variant bg-surface text-on-surface hover:border-primary/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-[12px] font-semibold">
                                {pm.label}
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            {active && pm.instructions && (
                              <p className="font-body text-[11px] opacity-85 mt-0.5 leading-snug">
                                {pm.instructions}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium text-on-surface-variant">
                    Kitchen notes (optional)
                  </span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra napkins, sauce on side..."
                    className="rounded-lg border border-outline-variant bg-surface px-3 py-2.5 text-[16px] sm:text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              {/* Promo Code Input */}
              {config.pricing.promoCodes.some((p) => p.active) && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant/60">
                  <label
                    htmlFor="checkout-promo-input"
                    className="font-label text-[12px] font-medium text-on-surface-variant"
                  >
                    Promo code
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="checkout-promo-input"
                      type="text"
                      value={promoDraft}
                      onChange={(e) => setPromoDraft(e.target.value.toUpperCase())}
                      placeholder="Enter code"
                      className="flex-1 min-w-0 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] font-mono uppercase text-on-surface focus:outline-none focus:border-primary"
                    />
                    {appliedPromoInput ? (
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        className="px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-surface-container cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        Clear
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={!promoDraft.trim()}
                        className="px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[12px] font-semibold hover:border-primary hover:text-primary disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {calc.appliedPromo && (
                    <p className="font-label text-[11px] text-on-success-soft font-medium">
                      Applied {calc.appliedPromo.code}: saved {formatMoney(calc.discountAmount, currency)}
                    </p>
                  )}
                  {calc.promoError && (
                    <p className="font-label text-[11px] text-error">{calc.promoError}</p>
                  )}
                </div>
              )}

              {/* Totals Breakdown */}
              <div className="border-t border-outline-variant/60 pt-3 flex flex-col gap-2 text-[13px]">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatMoney(calc.subtotal, currency)}</span>
                </div>
                {calc.discountAmount > 0 && calc.appliedPromo && (
                  <div className="flex items-center justify-between text-on-success-soft font-medium">
                    <span>Promo ({calc.appliedPromo.code})</span>
                    <span className="tabular-nums">-{formatMoney(calc.discountAmount, currency)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>{effectiveFulfillment === 'pickup' ? 'Pickup fee' : 'Delivery fee'}</span>
                  <span className="tabular-nums">
                    {calc.freeDeliveryApplied ? (
                      <span className="text-on-success-soft font-medium">Free</span>
                    ) : (
                      formatMoney(calc.serviceFee, currency)
                    )}
                  </span>
                </div>
                {calc.packagingFee > 0 && (
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>Packaging fee</span>
                    <span className="tabular-nums">{formatMoney(calc.packagingFee, currency)}</span>
                  </div>
                )}
                {calc.taxAmount > 0 && (
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>
                      {config.pricing.taxLabel || 'Tax'} ({config.pricing.taxPercent}%)
                    </span>
                    <span className="tabular-nums">{formatMoney(calc.taxAmount, currency)}</span>
                  </div>
                )}
                {calc.taxIncludedAmount > 0 && (
                  <p className="font-label text-[11px] text-on-surface-variant text-right tabular-nums">
                    Includes {formatMoney(calc.taxIncludedAmount, currency)}{' '}
                    {config.pricing.taxLabel || 'tax'} ({config.pricing.taxPercent}%)
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/60">
                  <span className="type-title-md text-on-surface">
                    Total ({selectedPayment?.label || 'COD'})
                  </span>
                  <span className="type-headline-md text-primary tabular-nums">
                    {formatMoney(calc.total, currency)}
                  </span>
                </div>
              </div>

              {calc.belowMinOrder && (
                <p className="rounded-xl bg-error-soft text-on-error-soft px-3 py-2 font-label text-[12px] font-medium">
                  Minimum order is {formatMoney(config.pricing.minimumOrderAmount, currency)}. Add{' '}
                  {formatMoney(calc.minOrderShortfall, currency)} more to checkout.
                </p>
              )}

              {hasUnavailableItems && (
                <p className="rounded-xl bg-error-soft text-on-error-soft px-3 py-2 font-label text-[12px] font-medium">
                  Remove sold-out items before placing your order.
                </p>
              )}

              <button
                type="submit"
                disabled={checkoutBlocked}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3.5 font-label text-[14px] font-semibold shadow-md hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                {!availability.canOrder
                  ? availability.isPaused
                    ? 'Ordering Paused'
                    : 'Currently Closed'
                  : (
                    <>
                      Place Order via WhatsApp ·{' '}
                      <span className="tabular-nums">{formatMoney(calc.total, currency)}</span>
                    </>
                  )}
              </button>
            </form>
          </main>
        )}
      </div>
    </div>
  );
}
