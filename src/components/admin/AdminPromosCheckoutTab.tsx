import { FormEvent, useEffect, useState } from 'react';
import { Check, Megaphone, Plus, Tag, Trash2 } from 'lucide-react';
import {
  DeliveryZone,
  PaymentMethodOption,
  PricingConfig,
  PromoCode,
  SectionsConfig,
  StoreConfig,
  formatMoney,
  slugifyId,
} from '../../data/store';

interface AdminPromosCheckoutTabProps {
  config: StoreConfig;
  onUpdatePricing: (next: PricingConfig) => void;
  onUpdateSections: (next: SectionsConfig) => void;
  onNotify: (message: string) => void;
}

export function AdminPromosCheckoutTab({
  config,
  onUpdatePricing,
  onUpdateSections,
  onNotify,
}: AdminPromosCheckoutTabProps) {
  const [pricing, setPricing] = useState<PricingConfig>(config.pricing);
  const [sections, setSections] = useState<SectionsConfig>(config.sections);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('150');
  const [newZoneEta, setNewZoneEta] = useState('');

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percent' | 'fixed'>('percent');
  const [newPromoValue, setNewPromoValue] = useState('10');
  const [newPromoMin, setNewPromoMin] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    setPricing(config.pricing);
  }, [config.pricing]);

  useEffect(() => {
    setSections(config.sections);
  }, [config.sections]);

  const currency = pricing.currency || 'PKR';

  const handleAddZone = () => {
    const name = newZoneName.trim();
    if (!name) {
      setError('Enter a delivery zone name (e.g. DHA Phase 5).');
      return;
    }
    const fee = Math.max(0, Math.round(Number(newZoneFee) || 0));
    const zone: DeliveryZone = {
      id: `${slugifyId(name)}-${Date.now().toString(36).slice(-3)}`,
      name,
      fee,
      eta: newZoneEta.trim() || undefined,
    };
    setError('');
    setPricing((prev) => ({
      ...prev,
      deliveryZones: [...prev.deliveryZones, zone],
    }));
    setNewZoneName('');
    setNewZoneEta('');
  };

  const handleAddPromo = () => {
    const code = newPromoCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      setError('Enter a promo code (e.g. SAVE10).');
      return;
    }
    if (pricing.promoCodes.some((p) => p.code.toUpperCase() === code)) {
      setError(`Promo code "${code}" already exists.`);
      return;
    }
    const value = Math.max(1, Number(newPromoValue) || 0);
    if (newPromoType === 'percent' && value > 100) {
      setError('Percentage discount cannot exceed 100%.');
      return;
    }
    const promo: PromoCode = {
      id: `${slugifyId(code)}-${Date.now().toString(36).slice(-3)}`,
      code,
      type: newPromoType,
      value: Math.round(value),
      minOrder: Math.max(0, Math.round(Number(newPromoMin) || 0)),
      active: true,
    };
    setError('');
    setPricing((prev) => ({
      ...prev,
      promoCodes: [...prev.promoCodes, promo],
    }));
    setNewPromoCode('');
    setNewPromoValue('10');
    setNewPromoMin('0');
  };

  const updatePaymentMethod = (id: string, patch: Partial<PaymentMethodOption>) => {
    setPricing((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    }));
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (pricing.paymentMethods.every((p) => !p.enabled)) {
      setError('Enable at least one payment method for checkout.');
      return;
    }
    if (pricing.taxPercent < 0 || pricing.taxPercent > 100) {
      setError('Tax percentage must be between 0 and 100.');
      return;
    }
    setError('');
    onUpdatePricing({
      ...pricing,
      minimumOrderAmount: Math.max(0, Math.round(Number(pricing.minimumOrderAmount) || 0)),
      freeDeliveryThreshold: Math.max(0, Math.round(Number(pricing.freeDeliveryThreshold) || 0)),
      packagingFee: Math.max(0, Math.round(Number(pricing.packagingFee) || 0)),
      taxPercent: Math.max(0, Math.min(100, Number(pricing.taxPercent) || 0)),
      taxLabel: pricing.taxLabel.trim() || 'GST / Tax',
    });
    onUpdateSections({
      ...sections,
      announcementBadge: sections.announcementBadge.trim() || 'Special',
      announcementText: sections.announcementText.trim(),
    });
    onNotify('Promotions, delivery zones & checkout rules saved');
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6 animate-surface-in" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">Promos &amp; Checkout</h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Manage announcement banners, coupon codes, delivery zones, free-delivery thresholds, tax, and payment options.
          </p>
        </div>

        <button
          type="submit"
          className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          Save Changes
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-error-soft text-on-error-soft px-4 py-3 font-label text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* Announcement Banner */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="type-title-md text-on-surface">Homepage Announcement Banner</h2>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={sections.announcementEnabled}
            onClick={() =>
              setSections((prev) => ({
                ...prev,
                announcementEnabled: !prev.announcementEnabled,
              }))
            }
            className={`min-h-[34px] px-3.5 rounded-lg font-label text-[12px] font-semibold cursor-pointer ${
              sections.announcementEnabled
                ? 'bg-success-soft text-on-success-soft'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            {sections.announcementEnabled ? 'Shown' : 'Hidden'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Badge Label
            </span>
            <input
              type="text"
              value={sections.announcementBadge}
              onChange={(e) =>
                setSections((prev) => ({ ...prev, announcementBadge: e.target.value }))
              }
              placeholder="Weekend Deal"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Banner Message
            </span>
            <input
              type="text"
              value={sections.announcementText}
              onChange={(e) =>
                setSections((prev) => ({ ...prev, announcementText: e.target.value }))
              }
              placeholder="Use code SAVE10 for 10% off orders over PKR 1,500!"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>
      </section>

      {/* Promo Codes */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="type-title-md text-on-surface">Promo &amp; Coupon Codes</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Code
            </span>
            <input
              type="text"
              value={newPromoCode}
              onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
              placeholder="SAVE10"
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 font-mono text-[13px] uppercase text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Type
            </span>
            <select
              value={newPromoType}
              onChange={(e) => setNewPromoType(e.target.value === 'fixed' ? 'fixed' : 'percent')}
              className="h-10 rounded-lg border border-outline-variant bg-surface px-2.5 text-[13px] text-on-surface"
            >
              <option value="percent">% Off</option>
              <option value="fixed">Fixed ({currency})</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Value
            </span>
            <input
              type="number"
              min={1}
              value={newPromoValue}
              onChange={(e) => setNewPromoValue(e.target.value)}
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 font-mono text-[13px] tabular-nums text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Min Order ({currency})
            </span>
            <input
              type="number"
              min={0}
              value={newPromoMin}
              onChange={(e) => setNewPromoMin(e.target.value)}
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 font-mono text-[13px] tabular-nums text-on-surface"
            />
          </label>
        </div>

        <div>
          <button
            type="button"
            onClick={handleAddPromo}
            className="min-h-[38px] px-4 rounded-lg bg-primary-soft text-on-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Promo Code
          </button>
        </div>

        {pricing.promoCodes.length === 0 ? (
          <p className="font-label text-[12px] text-on-surface-variant">
            No promo codes configured yet. Customers can enter active codes at checkout.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant/60 rounded-lg border border-outline-variant/70">
            {pricing.promoCodes.map((promo) => (
              <div
                key={promo.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-[13px] font-bold text-on-surface">
                    {promo.code}
                  </span>
                  <span className="rounded-md bg-primary-soft text-on-primary-soft px-2 py-0.5 font-label text-[11px] font-semibold tabular-nums">
                    {promo.type === 'percent'
                      ? `${promo.value}% off`
                      : `${formatMoney(promo.value, currency)} off`}
                  </span>
                  <span className="font-label text-[12px] text-on-surface-variant tabular-nums">
                    {promo.minOrder > 0
                      ? `Min order ${formatMoney(promo.minOrder, currency)}`
                      : 'No minimum'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={promo.active}
                    onClick={() =>
                      setPricing((prev) => ({
                        ...prev,
                        promoCodes: prev.promoCodes.map((p) =>
                          p.id === promo.id ? { ...p, active: !p.active } : p
                        ),
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md font-label text-[11px] font-semibold cursor-pointer ${
                      promo.active
                        ? 'bg-success-soft text-on-success-soft'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {promo.active ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete promo code ${promo.code}`}
                    onClick={() =>
                      setPricing((prev) => ({
                        ...prev,
                        promoCodes: prev.promoCodes.filter((p) => p.id !== promo.id),
                      }))
                    }
                    className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Order Thresholds, Tax & Packaging */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">
          Minimum Order, Free Delivery, Tax &amp; Packaging
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Minimum Order ({currency})
            </span>
            <input
              type="number"
              min={0}
              value={pricing.minimumOrderAmount}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, minimumOrderAmount: Number(e.target.value) }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
            <span className="font-label text-[11px] text-on-surface-variant">
              Set 0 for no minimum
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Free Delivery Over ({currency})
            </span>
            <input
              type="number"
              min={0}
              value={pricing.freeDeliveryThreshold}
              onChange={(e) =>
                setPricing((prev) => ({
                  ...prev,
                  freeDeliveryThreshold: Number(e.target.value),
                }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
            <span className="font-label text-[11px] text-on-surface-variant">
              Set 0 to disable free delivery
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Packaging / Service Fee ({currency})
            </span>
            <input
              type="number"
              min={0}
              value={pricing.packagingFee}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, packagingFee: Number(e.target.value) }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Tax / GST Rate (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={pricing.taxPercent}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, taxPercent: Number(e.target.value) }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Tax Label (shown on checkout)
            </span>
            <input
              type="text"
              value={pricing.taxLabel}
              onChange={(e) => setPricing((prev) => ({ ...prev, taxLabel: e.target.value }))}
              placeholder="GST / Sales Tax"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] text-on-surface sm:mt-5">
            <input
              type="checkbox"
              checked={pricing.taxInclusive}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, taxInclusive: e.target.checked }))
              }
              className="ember-checkbox"
            />
            Menu prices already include tax
          </label>
        </div>
      </section>

      {/* Delivery Zones */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div>
          <h2 className="type-title-md text-on-surface">Delivery Zones (Optional)</h2>
          <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
            Add area-specific delivery fees and ETAs. If none are added, the flat delivery fee applies.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Zone / Area Name
            </span>
            <input
              type="text"
              value={newZoneName}
              onChange={(e) => setNewZoneName(e.target.value)}
              placeholder="e.g. DHA Phase 5"
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 text-[13px] text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              Fee ({currency})
            </span>
            <input
              type="number"
              min={0}
              value={newZoneFee}
              onChange={(e) => setNewZoneFee(e.target.value)}
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 font-mono text-[13px] tabular-nums text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-medium text-on-surface-variant">
              ETA (optional)
            </span>
            <input
              type="text"
              value={newZoneEta}
              onChange={(e) => setNewZoneEta(e.target.value)}
              placeholder="35–45 min"
              className="h-10 rounded-lg border border-outline-variant bg-surface px-3 text-[13px] text-on-surface"
            />
          </label>
        </div>

        <div>
          <button
            type="button"
            onClick={handleAddZone}
            className="min-h-[38px] px-4 rounded-lg bg-primary-soft text-on-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Delivery Zone
          </button>
        </div>

        {pricing.deliveryZones.length > 0 && (
          <div className="divide-y divide-outline-variant/60 rounded-lg border border-outline-variant/70">
            {pricing.deliveryZones.map((zone) => (
              <div
                key={zone.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-title text-[13px] font-semibold text-on-surface">
                    {zone.name}
                  </span>
                  <span className="font-mono text-[12px] text-primary tabular-nums">
                    {formatMoney(zone.fee, currency)}
                  </span>
                  {zone.eta && (
                    <span className="font-label text-[11px] text-on-surface-variant">
                      · {zone.eta}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Remove zone ${zone.name}`}
                  onClick={() =>
                    setPricing((prev) => ({
                      ...prev,
                      deliveryZones: prev.deliveryZones.filter((z) => z.id !== zone.id),
                    }))
                  }
                  className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Payment Methods */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div>
          <h2 className="type-title-md text-on-surface">Payment Methods</h2>
          <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
            Choose which payment options appear at checkout and add bank/wallet instructions.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {pricing.paymentMethods.map((method) => (
            <div
              key={method.id}
              className="rounded-lg border border-outline-variant/70 bg-surface p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={method.label}
                  onChange={(e) =>
                    updatePaymentMethod(method.id, { label: e.target.value })
                  }
                  aria-label={`Payment method label for ${method.id}`}
                  className="flex-1 rounded-lg border border-outline-variant/70 bg-surface-container-lowest px-3 py-1.5 text-[13px] font-semibold text-on-surface"
                />
                <button
                  type="button"
                  role="switch"
                  aria-checked={method.enabled}
                  onClick={() =>
                    updatePaymentMethod(method.id, { enabled: !method.enabled })
                  }
                  className={`min-h-[32px] px-3 rounded-lg font-label text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    method.enabled
                      ? 'bg-success-soft text-on-success-soft'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {method.enabled ? 'Enabled' : 'Hidden'}
                </button>
              </div>
              <input
                type="text"
                value={method.instructions}
                onChange={(e) =>
                  updatePaymentMethod(method.id, { instructions: e.target.value })
                }
                placeholder="Instructions or account details shown to customers..."
                aria-label={`Instructions for ${method.label}`}
                className="w-full rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-3 py-1.5 text-[12px] text-on-surface-variant focus:text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
