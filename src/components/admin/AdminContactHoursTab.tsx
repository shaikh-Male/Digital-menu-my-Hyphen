import { FormEvent, useEffect, useState } from 'react';
import { Check, ExternalLink, Globe, MapPin, MessageCircle, PauseCircle, Phone } from 'lucide-react';
import {
  ContactConfig,
  DaySchedule,
  HoursConfig,
  PHONE_VALIDATION_PRESETS,
  PhoneValidationMode,
  PricingConfig,
  StoreConfig,
  buildWhatsappUrl,
  formatMoney,
  getStoreAvailability,
  sanitizeWhatsappNumber,
  validateCustomerPhone,
} from '../../data/store';

interface AdminContactHoursTabProps {
  config: StoreConfig;
  onUpdateContact: (next: ContactConfig) => void;
  onUpdateHours: (next: HoursConfig) => void;
  onUpdatePricing: (next: PricingConfig) => void;
  onNotify: (message: string) => void;
}

export function AdminContactHoursTab({
  config,
  onUpdateContact,
  onUpdateHours,
  onUpdatePricing,
  onNotify,
}: AdminContactHoursTabProps) {
  const [contact, setContact] = useState<ContactConfig>(config.contact);
  const [hours, setHours] = useState<HoursConfig>(config.hours);
  const [pricing, setPricing] = useState<PricingConfig>(config.pricing);
  const [testPhone, setTestPhone] = useState('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setContact(config.contact);
  }, [config.contact]);

  useEffect(() => {
    setHours(config.hours);
  }, [config.hours]);

  useEffect(() => {
    setPricing(config.pricing);
  }, [config.pricing]);

  const cleanWa = sanitizeWhatsappNumber(contact.whatsappNumber);
  const testWaUrl = buildWhatsappUrl(
    cleanWa,
    contact.whatsappGreeting || `Hi ${config.branding.brand}! Testing WhatsApp ordering link.`
  );

  const liveAvailability = getStoreAvailability(hours);
  const phoneTestResult = testPhone.trim()
    ? validateCustomerPhone(testPhone, contact)
    : null;

  const updateDay = (dayNumber: number, patch: Partial<DaySchedule>) => {
    setHours((prev) => ({
      ...prev,
      weeklySchedule: prev.weeklySchedule.map((d) =>
        d.day === dayNumber ? { ...d, ...patch } : d
      ),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (cleanWa.length < 7 || cleanWa.length > 15) {
      setError('Enter a valid WhatsApp number with country code (7–15 digits).');
      return;
    }
    if (contact.phoneValidationMode === 'custom' && contact.phoneCustomPattern.trim()) {
      try {
        new RegExp(contact.phoneCustomPattern.trim());
      } catch {
        setError('Your custom phone regex pattern is invalid. Check brackets or escapes.');
        return;
      }
    }
    if (!pricing.currency.trim()) {
      setError('Currency label is required (e.g. PKR, USD, AED).');
      return;
    }
    if (pricing.pickupFee < 0 || pricing.deliveryFee < 0) {
      setError('Pickup and delivery fees cannot be negative.');
      return;
    }
    if (!pricing.pickupEnabled && !pricing.deliveryEnabled) {
      setError('Enable at least one fulfillment option (Pickup or Delivery).');
      return;
    }
    setError('');
    onUpdateContact({
      ...contact,
      whatsappNumber: cleanWa,
      displayPhone: contact.displayPhone.trim(),
      whatsappGreeting: contact.whatsappGreeting.trim(),
      area: contact.area.trim(),
      streetAddress: contact.streetAddress.trim(),
      cityLine: contact.cityLine.trim(),
      googleMapsUrl: contact.googleMapsUrl.trim(),
      instagramUrl: contact.instagramUrl.trim(),
      facebookUrl: contact.facebookUrl.trim(),
      tiktokUrl: contact.tiktokUrl.trim(),
      websiteUrl: contact.websiteUrl.trim(),
      phoneCustomPattern: contact.phoneCustomPattern.trim(),
      phoneExample: contact.phoneExample.trim(),
    });
    onUpdateHours({
      ...hours,
      hoursShort: hours.hoursShort.trim(),
      hoursFull: hours.hoursFull.trim(),
      prepRange: hours.prepRange.trim(),
      deliveryTimeRange: hours.deliveryTimeRange.trim(),
      fulfillmentNote: hours.fulfillmentNote.trim(),
      closedMessage: hours.closedMessage.trim(),
      holidayNote: hours.holidayNote.trim(),
    });
    onUpdatePricing({
      ...pricing,
      currency: pricing.currency.trim().toUpperCase(),
      orderPrefix: (pricing.orderPrefix.trim() || 'EB').toUpperCase(),
      pickupFee: Math.round(Number(pricing.pickupFee) || 0),
      deliveryFee: Math.round(Number(pricing.deliveryFee) || 0),
    });
    onNotify('WhatsApp, phone rules, hours & delivery settings saved');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-surface-in" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">
            WhatsApp, Hours &amp; Fees
          </h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Configure WhatsApp ordering, customer phone validation, weekly hours, pause/closed controls, and social links.
          </p>
        </div>

        <button
          type="submit"
          className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          Save Settings
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-error-soft text-on-error-soft px-4 py-3 font-label text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* WhatsApp Ordering */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="type-title-md text-on-surface">WhatsApp Ordering</h2>
          {cleanWa.length >= 7 && (
            <a
              href={testWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-[12px] font-semibold text-primary hover:text-primary-container whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Test WhatsApp Link
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              WhatsApp Number (digits with country code)
            </span>
            <input
              type="tel"
              value={contact.whatsappNumber}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, whatsappNumber: e.target.value }))
              }
              placeholder="923001234567"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
            <span className="font-label text-[11px] text-on-surface-variant">
              Will open: https://wa.me/{cleanWa || '923001234567'}
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Display Phone Number (shown to customers &amp; Call Now button)
            </span>
            <input
              type="text"
              value={contact.displayPhone}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, displayPhone: e.target.value }))
              }
              placeholder="+92 300 1234567"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[12px] font-medium text-on-surface">
            Default WhatsApp Chat Greeting (Kitchen Info button)
          </span>
          <input
            type="text"
            value={contact.whatsappGreeting}
            onChange={(e) =>
              setContact((prev) => ({ ...prev, whatsappGreeting: e.target.value }))
            }
            placeholder="Hi Ember & Bun! I have a question about the menu."
            className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </label>
      </section>

      {/* Flexible Phone Validation */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="type-title-md text-on-surface">Customer Checkout Phone Validation</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Accepted Phone Format
            </span>
            <select
              value={contact.phoneValidationMode}
              onChange={(e) => {
                const mode = e.target.value as PhoneValidationMode;
                const preset = PHONE_VALIDATION_PRESETS.find((p) => p.id === mode);
                setContact((prev) => ({
                  ...prev,
                  phoneValidationMode: mode,
                  phoneExample: preset && mode !== 'custom' ? preset.example : prev.phoneExample,
                }));
              }}
              aria-label="Customer phone validation format"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            >
              {PHONE_VALIDATION_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <span className="font-label text-[11px] text-on-surface-variant">
              {PHONE_VALIDATION_PRESETS.find((p) => p.id === contact.phoneValidationMode)?.description}
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Example Placeholder Shown at Checkout
            </span>
            <input
              type="text"
              value={contact.phoneExample}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, phoneExample: e.target.value }))
              }
              placeholder="+1 555 123 4567"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        {contact.phoneValidationMode === 'custom' && (
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Custom Regex Pattern
            </span>
            <input
              type="text"
              value={contact.phoneCustomPattern}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, phoneCustomPattern: e.target.value }))
              }
              placeholder="^(\+91|91|0)?[6-9]\d{9}$"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
            <span className="font-label text-[11px] text-on-surface-variant">
              Advanced: enter a JavaScript regex without surrounding slashes.
            </span>
          </label>
        )}

        <div className="rounded-lg bg-surface border border-outline-variant/60 p-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="tel"
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="Try a phone number here to test..."
            aria-label="Test customer phone number"
            className="flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-[13px] text-on-surface"
          />
          {phoneTestResult && (
            <span
              className={`font-label text-[12px] font-semibold px-2.5 py-1 rounded-md whitespace-nowrap ${
                phoneTestResult.valid
                  ? 'bg-success-soft text-on-success-soft'
                  : 'bg-error-soft text-on-error-soft'
              }`}
            >
              {phoneTestResult.valid ? 'Valid format' : 'Rejected at checkout'}
            </span>
          )}
        </div>
      </section>

      {/* Operating Hours, Pause & Weekly Schedule */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="type-title-md text-on-surface">Hours, Pause &amp; Closed Control</h2>
            <span
              className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-semibold ${
                liveAvailability.isOpen
                  ? 'bg-success-soft text-on-success-soft'
                  : liveAvailability.isPaused
                    ? 'bg-warning-soft text-on-warning-soft'
                    : 'bg-error-soft text-on-error-soft'
              }`}
            >
              Live: {liveAvailability.statusLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              role="switch"
              aria-checked={hours.paused}
              onClick={() => setHours((prev) => ({ ...prev, paused: !prev.paused }))}
              className={`min-h-[34px] px-3 rounded-lg font-label text-[12px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                hours.paused
                  ? 'bg-warning-soft text-on-warning-soft'
                  : 'bg-surface border border-outline-variant text-on-surface'
              }`}
            >
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {hours.paused ? 'Ordering Paused' : 'Pause Orders'}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={hours.isOpen}
              onClick={() => setHours((prev) => ({ ...prev, isOpen: !prev.isOpen }))}
              className={`min-h-[34px] px-3.5 rounded-lg font-label text-[12px] font-semibold cursor-pointer transition-colors ${
                hours.isOpen
                  ? 'bg-success-soft text-on-success-soft'
                  : 'bg-error-soft text-on-error-soft'
              }`}
            >
              {hours.isOpen ? 'Manual: Open' : 'Manual: Closed'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={hours.blockCheckoutWhenClosed}
              onChange={(e) =>
                setHours((prev) => ({ ...prev, blockCheckoutWhenClosed: e.target.checked }))
              }
              className="ember-checkbox"
            />
            Block customer checkout when Closed or Paused
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Closed / Paused Notice Message (shown to customers)
          </span>
          <input
            type="text"
            value={hours.closedMessage}
            onChange={(e) => setHours((prev) => ({ ...prev, closedMessage: e.target.value }))}
            placeholder="We are closed right now. Reopening at 12:30 PM!"
            className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </label>

        {/* Schedule Mode */}
        <div className="pt-3 border-t border-outline-variant/60 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-0.5 rounded-lg border border-outline-variant bg-surface">
              <button
                type="button"
                onClick={() => setHours((prev) => ({ ...prev, scheduleMode: 'manual' }))}
                className={`px-3 py-1.5 rounded-md font-label text-[12px] font-semibold cursor-pointer ${
                  hours.scheduleMode === 'manual'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Manual Open/Closed
              </button>
              <button
                type="button"
                onClick={() => setHours((prev) => ({ ...prev, scheduleMode: 'weekly' }))}
                className={`px-3 py-1.5 rounded-md font-label text-[12px] font-semibold cursor-pointer ${
                  hours.scheduleMode === 'weekly'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Auto Weekly Schedule
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-label text-[12px] text-on-surface-variant">
                Holiday override:
              </span>
              <select
                value={hours.holidayOverride}
                onChange={(e) =>
                  setHours((prev) => ({
                    ...prev,
                    holidayOverride: e.target.value as 'none' | 'closed' | 'open',
                  }))
                }
                aria-label="Holiday override"
                className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[12px] text-on-surface"
              >
                <option value="none">Normal Schedule</option>
                <option value="closed">Force Closed Today</option>
                <option value="open">Force Open Today</option>
              </select>
            </div>
          </div>

          {hours.holidayOverride !== 'none' && (
            <input
              type="text"
              value={hours.holidayNote}
              onChange={(e) => setHours((prev) => ({ ...prev, holidayNote: e.target.value }))}
              placeholder="Optional holiday note (e.g. Closed for Eid — back tomorrow!)"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          )}

          {hours.scheduleMode === 'weekly' && (
            <div className="rounded-lg border border-outline-variant/70 divide-y divide-outline-variant/50 overflow-hidden">
              {hours.weeklySchedule.map((day) => (
                <div
                  key={day.day}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 bg-surface/40"
                >
                  <label className="flex items-center gap-2.5 min-w-[130px] cursor-pointer font-label text-[13px] font-medium text-on-surface">
                    <input
                      type="checkbox"
                      checked={day.enabled}
                      onChange={(e) => updateDay(day.day, { enabled: e.target.checked })}
                      className="ember-checkbox"
                    />
                    {day.label}
                  </label>
                  {day.enabled ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={day.open}
                        onChange={(e) => updateDay(day.day, { open: e.target.value })}
                        aria-label={`${day.label} open time`}
                        className="rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[12px] font-mono text-on-surface"
                      />
                      <span className="font-label text-[12px] text-on-surface-variant">to</span>
                      <input
                        type="time"
                        value={day.close}
                        onChange={(e) => updateDay(day.day, { close: e.target.value })}
                        aria-label={`${day.label} close time`}
                        className="rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[12px] font-mono text-on-surface"
                      />
                    </div>
                  ) : (
                    <span className="font-label text-[12px] text-error">Closed all day</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/50">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Header Short Hours
            </span>
            <input
              type="text"
              value={hours.hoursShort}
              onChange={(e) => setHours((prev) => ({ ...prev, hoursShort: e.target.value }))}
              placeholder="Until 11:30 PM"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Full Opening Schedule Summary
            </span>
            <input
              type="text"
              value={hours.hoursFull}
              onChange={(e) => setHours((prev) => ({ ...prev, hoursFull: e.target.value }))}
              placeholder="Mon – Sun · 12:30 PM – 11:30 PM"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Estimated Pickup Prep Time
            </span>
            <input
              type="text"
              value={hours.prepRange}
              onChange={(e) => setHours((prev) => ({ ...prev, prepRange: e.target.value }))}
              placeholder="15–20 min prep"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Estimated Delivery Time
            </span>
            <input
              type="text"
              value={hours.deliveryTimeRange}
              onChange={(e) =>
                setHours((prev) => ({ ...prev, deliveryTimeRange: e.target.value }))
              }
              placeholder="30–45 min delivery"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Footer Fulfillment Summary
            </span>
            <input
              type="text"
              value={hours.fulfillmentNote}
              onChange={(e) =>
                setHours((prev) => ({ ...prev, fulfillmentNote: e.target.value }))
              }
              placeholder="Dine-in & WhatsApp Pickup · 15–20 min prep"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>
      </section>

      {/* Location & Direct Links */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="type-title-md text-on-surface">Location, Maps &amp; Social Links</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Neighborhood / Short Area
            </span>
            <input
              type="text"
              value={contact.area}
              onChange={(e) => setContact((prev) => ({ ...prev, area: e.target.value }))}
              placeholder="Gulberg III, Lahore"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Street Address
            </span>
            <input
              type="text"
              value={contact.streetAddress}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, streetAddress: e.target.value }))
              }
              placeholder="24-B MM Alam Road, Gulberg III"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              City &amp; Country
            </span>
            <input
              type="text"
              value={contact.cityLine}
              onChange={(e) => setContact((prev) => ({ ...prev, cityLine: e.target.value }))}
              placeholder="Lahore, Pakistan"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/50">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Google Maps / Directions URL
            </span>
            <input
              type="url"
              value={contact.googleMapsUrl}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, googleMapsUrl: e.target.value }))
              }
              placeholder="https://maps.google.com/?q=..."
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              Website URL
            </span>
            <input
              type="url"
              value={contact.websiteUrl}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, websiteUrl: e.target.value }))
              }
              placeholder="https://emberandbun.com"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Instagram URL
            </span>
            <input
              type="url"
              value={contact.instagramUrl}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, instagramUrl: e.target.value }))
              }
              placeholder="https://instagram.com/..."
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Facebook URL
            </span>
            <input
              type="url"
              value={contact.facebookUrl}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, facebookUrl: e.target.value }))
              }
              placeholder="https://facebook.com/..."
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              TikTok URL
            </span>
            <input
              type="url"
              value={contact.tiktokUrl}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, tiktokUrl: e.target.value }))
              }
              placeholder="https://tiktok.com/@..."
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface"
            />
          </label>
        </div>
      </section>

      {/* Currency, Order Prefix & Checkout Fees */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">Currency &amp; Base Checkout Fees</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Currency Code
            </span>
            <input
              type="text"
              value={pricing.currency}
              onChange={(e) => setPricing((prev) => ({ ...prev, currency: e.target.value }))}
              placeholder="PKR"
              maxLength={6}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] text-on-surface uppercase"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Order ID Prefix
            </span>
            <input
              type="text"
              value={pricing.orderPrefix}
              onChange={(e) => setPricing((prev) => ({ ...prev, orderPrefix: e.target.value }))}
              placeholder="EB"
              maxLength={6}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] text-on-surface uppercase"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Pickup Fee ({pricing.currency || 'PKR'})
            </span>
            <input
              type="number"
              min={0}
              value={pricing.pickupFee}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, pickupFee: Number(e.target.value) }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Default Delivery Fee ({pricing.currency || 'PKR'})
            </span>
            <input
              type="number"
              min={0}
              value={pricing.deliveryFee}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, deliveryFee: Number(e.target.value) }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-outline-variant/50">
          <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={pricing.pickupEnabled}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, pickupEnabled: e.target.checked }))
              }
              className="ember-checkbox"
            />
            Allow Counter Pickup ({formatMoney(pricing.pickupFee, pricing.currency)})
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={pricing.deliveryEnabled}
              onChange={(e) =>
                setPricing((prev) => ({ ...prev, deliveryEnabled: e.target.checked }))
              }
              className="ember-checkbox"
            />
            Allow Delivery ({formatMoney(pricing.deliveryFee, pricing.currency)})
          </label>
        </div>
      </section>
    </form>
  );
}
