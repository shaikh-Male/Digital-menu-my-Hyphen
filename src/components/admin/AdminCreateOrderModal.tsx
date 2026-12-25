import { FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { OrderRecord } from '../../data/menu';
import {
  ManualOrderLine,
  StoreConfig,
  buildManualOrderRecord,
  formatMoney,
} from '../../data/store';
import { useModalLock } from './useModalLock';

interface AdminCreateOrderModalProps {
  config: StoreConfig;
  existingCount: number;
  existingOrders?: OrderRecord[];
  onClose: () => void;
  onCreate: (order: OrderRecord) => void;
}

export function AdminCreateOrderModal({
  config,
  existingCount,
  existingOrders,
  onClose,
  onCreate,
}: AdminCreateOrderModalProps) {
  useModalLock(true);

  const availableDishes = config.menuItems.filter((m) => m.available);
  const firstDish = availableDishes[0] ?? config.menuItems[0];

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>(
    config.pricing.pickupEnabled ? 'pickup' : 'delivery'
  );
  const [address, setAddress] = useState('');
  const [deliveryZoneId, setDeliveryZoneId] = useState(
    config.pricing.deliveryZones[0]?.id ?? ''
  );
  const [paymentMethodLabel, setPaymentMethodLabel] = useState(
    config.pricing.paymentMethods.find((p) => p.enabled)?.label ?? 'Cash on Delivery'
  );
  const [notes, setNotes] = useState('');
  const [selectedDishId, setSelectedDishId] = useState(firstDish?.id ?? '');
  const [selectedSizeId, setSelectedSizeId] = useState(
    firstDish?.defaultSizeId || firstDish?.sizes[0]?.id || ''
  );
  const [lines, setLines] = useState<ManualOrderLine[]>(() => {
    if (!firstDish) return [];
    const size =
      firstDish.sizes.find((s) => s.id === firstDish.defaultSizeId) ??
      firstDish.sizes[0];
    if (!size) return [];
    return [
      {
        itemId: firstDish.id,
        category: firstDish.category,
        name: firstDish.name,
        sizeLabel: size.label,
        unitPrice: size.price,
        quantity: 1,
      },
    ];
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeDish = config.menuItems.find((m) => m.id === selectedDishId);
  const currency = config.pricing.currency;

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const activeZoneFee =
    fulfillment === 'delivery' && deliveryZoneId
      ? config.pricing.deliveryZones.find((z) => z.id === deliveryZoneId)?.fee ??
        config.pricing.deliveryFee
      : config.pricing.deliveryFee;
  const fee = fulfillment === 'pickup' ? config.pricing.pickupFee : activeZoneFee;
  const total = subtotal + fee;

  const handleDishChange = (nextId: string) => {
    setSelectedDishId(nextId);
    const dish = config.menuItems.find((m) => m.id === nextId);
    if (dish) {
      setSelectedSizeId(dish.defaultSizeId || dish.sizes[0]?.id || '');
    }
  };

  const handleAddLine = () => {
    if (!activeDish) return;
    const size =
      activeDish.sizes.find((s) => s.id === selectedSizeId) ?? activeDish.sizes[0];
    if (!size) return;
    setLines((prev) => {
      const idx = prev.findIndex(
        (l) => l.name === activeDish.name && l.sizeLabel === size.label
      );
      if (idx >= 0) {
        return prev.map((l, i) =>
          i === idx ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          itemId: activeDish.id,
          category: activeDish.category,
          name: activeDish.name,
          sizeLabel: size.label,
          unitPrice: size.price,
          quantity: 1,
        },
      ];
    });
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      setError('Delivery address is required for delivery orders.');
      return;
    }
    if (lines.length === 0) {
      setError('Add at least one dish to create an order.');
      return;
    }

    const order = buildManualOrderRecord({
      config,
      customerName,
      phone,
      fulfillment,
      address,
      deliveryZoneId: fulfillment === 'delivery' ? deliveryZoneId : undefined,
      paymentMethodLabel,
      notes,
      lines,
      existingCount,
      existingOrders,
    });
    onCreate(order);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label="Create new order"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full max-w-2xl max-h-[90vh] rounded-2xl bg-surface-container-lowest border border-outline-variant/80 shadow-2xl flex flex-col overflow-hidden animate-surface-in"
      >
        <div className="h-14 px-5 border-b border-outline-variant/70 flex items-center justify-between gap-3 shrink-0">
          <h2 className="font-display text-[16px] font-bold text-on-surface">
            Create Order
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create order modal"
            className="w-9 h-9 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 flex flex-col gap-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-error-soft text-on-error-soft px-3.5 py-2.5 font-label text-[13px] font-medium"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                Customer Name
              </span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Usman Tariq"
                className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                Phone Number
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0300 1234567"
                className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFulfillment('pickup')}
              className={`min-h-[40px] rounded-lg border font-label text-[13px] font-semibold cursor-pointer ${
                fulfillment === 'pickup'
                  ? 'border-primary bg-primary-soft text-on-primary-soft'
                  : 'border-outline-variant bg-surface text-on-surface'
              }`}
            >
              Pickup ({formatMoney(config.pricing.pickupFee, currency)})
            </button>
            <button
              type="button"
              onClick={() => setFulfillment('delivery')}
              className={`min-h-[40px] rounded-lg border font-label text-[13px] font-semibold cursor-pointer ${
                fulfillment === 'delivery'
                  ? 'border-primary bg-primary-soft text-on-primary-soft'
                  : 'border-outline-variant bg-surface text-on-surface'
              }`}
            >
              Delivery ({formatMoney(config.pricing.deliveryFee, currency)})
            </button>
          </div>

          {fulfillment === 'delivery' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {config.pricing.deliveryZones.length > 0 && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium text-on-surface">
                    Delivery Zone
                  </span>
                  <select
                    value={deliveryZoneId}
                    onChange={(e) => setDeliveryZoneId(e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                  >
                    {config.pricing.deliveryZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({formatMoney(z.fee, currency)})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label
                className={`flex flex-col gap-1 ${
                  config.pricing.deliveryZones.length === 0 ? 'sm:col-span-2' : ''
                }`}
              >
                <span className="font-label text-[12px] font-medium text-on-surface">
                  Delivery Address
                </span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, block, area"
                  className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                />
              </label>
            </div>
          )}

          {config.pricing.paymentMethods.some((p) => p.enabled) && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                Payment Method
              </span>
              <select
                value={paymentMethodLabel}
                onChange={(e) => setPaymentMethodLabel(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
              >
                {config.pricing.paymentMethods
                  .filter((p) => p.enabled)
                  .map((p) => (
                    <option key={p.id} value={p.label}>
                      {p.label}
                    </option>
                  ))}
              </select>
            </label>
          )}

          {/* Add Dish Row */}
          <div className="rounded-xl border border-outline-variant/70 bg-surface p-3.5 flex flex-col gap-2.5">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              Order Items
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedDishId}
                onChange={(e) => handleDishChange(e.target.value)}
                aria-label="Select dish"
                className="flex-1 h-9 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              >
                {config.menuItems.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.available ? '' : ' (Sold Out)'}
                  </option>
                ))}
              </select>

              <select
                value={selectedSizeId}
                onChange={(e) => setSelectedSizeId(e.target.value)}
                aria-label="Select size"
                className="sm:w-44 h-9 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              >
                {activeDish?.sizes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — {formatMoney(s.price, currency)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddLine}
                className="h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-primary-container cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add
              </button>
            </div>

            {lines.length > 0 && (
              <div className="flex flex-col divide-y divide-outline-variant/60 pt-1">
                {lines.map((line, index) => (
                  <div
                    key={`${line.name}-${line.sizeLabel}`}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-[13px] font-medium text-on-surface truncate">
                        {line.name}
                      </p>
                      <p className="font-label text-[11px] text-on-surface-variant tabular-nums">
                        {line.sizeLabel} · {formatMoney(line.unitPrice, currency)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) =>
                            prev
                              .map((l, i) =>
                                i === index ? { ...l, quantity: l.quantity - 1 } : l
                              )
                              .filter((l) => l.quantity > 0)
                          )
                        }
                        aria-label={`Decrease quantity for ${line.name}`}
                        className="w-7 h-7 rounded-md border border-outline-variant flex items-center justify-center hover:bg-surface-container cursor-pointer"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="w-5 text-center font-mono text-[12px] font-semibold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === index ? { ...l, quantity: l.quantity + 1 } : l
                            )
                          )
                        }
                        aria-label={`Increase quantity for ${line.name}`}
                        className="w-7 h-7 rounded-md border border-outline-variant flex items-center justify-center hover:bg-surface-container cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== index))
                        }
                        aria-label={`Remove ${line.name}`}
                        className="w-7 h-7 rounded-md border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Kitchen Notes (Optional)
            </span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. No onions, ring bell twice"
              className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="px-5 py-3.5 border-t border-outline-variant/70 bg-surface-container-lowest flex items-center justify-between gap-3 shrink-0">
          <div className="flex flex-col">
            <span className="font-label text-[11px] text-on-surface-variant">
              Total (incl. {formatMoney(fee, currency)} fee)
            </span>
            <span className="font-mono text-[16px] font-bold text-primary tabular-nums">
              {formatMoney(total, currency)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 rounded-lg border border-outline-variant text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container cursor-pointer"
            >
              Save Order
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
}
