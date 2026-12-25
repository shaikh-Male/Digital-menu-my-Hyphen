import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Moon,
  Phone,
  Sun,
  Truck,
} from 'lucide-react';
import { OrderRecord, OrderStatus } from '../data/menu';
import {
  StoreConfig,
  buildWhatsappUrl,
  formatMoney,
  formatScheduleTime,
  getStoreAvailability,
} from '../data/store';
import { BrandLogo } from './BrandLogo';
import { FloatingNav, NavTab } from './FloatingNav';

interface KitchenInfoViewProps {
  config: StoreConfig;
  savedCount: number;
  isDark: boolean;
  orderHistory: OrderRecord[];
  onToggleTheme: () => void;
  onBack: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

const ORDER_STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-primary-soft text-on-primary-soft' },
  preparing: { label: 'Preparing', cls: 'bg-warning-soft text-on-warning-soft' },
  ready: { label: 'Ready', cls: 'bg-success-soft text-on-success-soft' },
  completed: { label: 'Completed', cls: 'bg-surface-container text-on-surface-variant' },
  cancelled: { label: 'Cancelled', cls: 'bg-error-soft text-on-error-soft' },
};

export function KitchenInfoView({
  config,
  savedCount,
  isDark,
  orderHistory,
  onToggleTheme,
  onBack,
  onNavigateTab,
}: KitchenInfoViewProps) {
  const [copiedOrder, setCopiedOrder] = useState<string | null>(null);
  const currency = config.pricing.currency;
  const availability = getStoreAvailability(config.hours);
  const labels = config.sections.labels;

  const whatsappHref = buildWhatsappUrl(
    config.contact.whatsappNumber,
    config.contact.whatsappGreeting ||
      `Hi ${config.branding.brand}! I have a question about the menu.`
  );
  const telHref = `tel:${config.contact.displayPhone.replace(/[^\d+]/g, '')}`;
  const enabledPayments = config.pricing.paymentMethods.filter((p) => p.enabled);
  const socialLinks = [
    { label: 'Instagram', url: config.contact.instagramUrl },
    { label: 'Facebook', url: config.contact.facebookUrl },
    { label: 'TikTok', url: config.contact.tiktokUrl },
    { label: 'Website', url: config.contact.websiteUrl },
  ].filter((l) => l.url && l.url.trim().length > 0);

  const handleCopyOrder = async (order: OrderRecord) => {
    try {
      await navigator.clipboard.writeText(order.whatsappMessage);
      setCopiedOrder(order.orderNumber);
      window.setTimeout(() => setCopiedOrder(null), 2000);
    } catch {
      setCopiedOrder(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="w-full max-w-6xl mx-auto min-h-screen bg-surface flex flex-col animate-surface-in">
        {/* Centered sticky header */}
        <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/80 px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="justify-self-start min-h-[36px] inline-flex items-center gap-1 font-label text-[13px] font-medium text-on-surface hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Menu
          </button>

          <span className="font-display text-lg font-bold text-primary whitespace-nowrap text-center">
            {labels?.kitchenInfoLabel || 'Kitchen Info'}
          </span>

          <div className="justify-self-end" />
        </header>

        <main className="px-4 sm:px-8 pt-5 pb-[max(7rem,calc(env(safe-area-inset-bottom)+6rem))] flex-1 flex flex-col gap-5">
          {/* Hero identity card */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <BrandLogo
                logoStyle={config.branding.logoStyle}
                logoUrl={config.branding.logoUrl}
                brandName={config.branding.brand}
                className="w-12 h-12"
                iconClassName="w-6 h-6"
              />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="type-headline-lg text-on-surface">
                    {config.branding.brand}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-label text-[12px] font-medium ${
                      availability.isOpen
                        ? 'bg-success-soft text-on-success-soft'
                        : availability.isPaused
                          ? 'bg-warning-soft text-on-warning-soft'
                          : 'bg-error-soft text-on-error-soft'
                    }`}
                  >
                    {availability.isOpen ? 'Open Now' : availability.statusLabel}
                  </span>
                </div>
                <p className="type-body-md text-on-surface-variant mt-1">
                  {config.branding.halalNote}
                </p>
                {!availability.isOpen && availability.bannerMessage && (
                  <p className="font-label text-[12px] font-medium text-error mt-1.5">
                    {availability.bannerMessage}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {config.contact.displayPhone && (
                <a
                  href={telHref}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 py-2.5 font-label text-[13px] font-semibold text-on-surface hover:border-primary transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-primary" aria-hidden="true" />
                  Call Now
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-[13px] font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
          </section>

          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="type-title-md text-on-surface">Location</h2>
                <p className="type-body-md text-on-surface mt-0.5">
                  {config.contact.streetAddress}
                </p>
                <p className="font-label text-[12px] text-on-surface-variant">
                  {config.contact.cityLine}
                </p>
                {config.contact.googleMapsUrl && (
                  <a
                    href={config.contact.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-label text-[12px] font-semibold text-primary hover:underline"
                  >
                    Get Directions
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </section>

            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="type-title-md text-on-surface">Opening Hours</h2>
                <p className="type-body-md text-on-surface mt-0.5">
                  {config.hours.hoursFull}
                </p>
                <p className="font-label text-[12px] text-on-surface-variant">
                  Pickup: {config.hours.prepRange}
                  {config.hours.deliveryTimeRange ? ` · Delivery: ${config.hours.deliveryTimeRange}` : ''}
                </p>
                {config.hours.holidayOverride !== 'none' && config.hours.holidayNote && (
                  <p className="font-label text-[12px] text-primary mt-1 font-medium">
                    {config.hours.holidayNote}
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="type-title-md text-on-surface">Pickup &amp; Delivery</h2>
                <p className="type-body-md text-on-surface mt-0.5 tabular-nums">
                  {config.pricing.pickupEnabled &&
                    `Pickup ${formatMoney(config.pricing.pickupFee, currency)}`}
                  {config.pricing.pickupEnabled && config.pricing.deliveryEnabled && ' · '}
                  {config.pricing.deliveryEnabled &&
                    `Delivery ${formatMoney(config.pricing.deliveryFee, currency)}`}
                </p>
                {config.pricing.freeDeliveryThreshold > 0 && config.pricing.deliveryEnabled && (
                  <p className="font-label text-[12px] text-success font-medium mt-0.5 tabular-nums">
                    Free delivery over {formatMoney(config.pricing.freeDeliveryThreshold, currency)}
                  </p>
                )}
                {config.pricing.minimumOrderAmount > 0 && (
                  <p className="font-label text-[12px] text-on-surface-variant tabular-nums">
                    Minimum order: {formatMoney(config.pricing.minimumOrderAmount, currency)}
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="type-title-md text-on-surface">Accepted Payments</h2>
                <p className="type-body-md text-on-surface mt-0.5">
                  {enabledPayments.length > 0
                    ? enabledPayments.map((p) => p.label).join(' · ')
                    : 'Cash on Delivery / Pickup'}
                </p>
                <p className="font-label text-[12px] text-on-surface-variant tabular-nums mt-0.5">
                  {config.contact.displayPhone}
                </p>
              </div>
            </section>
          </div>

          {/* Social Links */}
          {socialLinks.length > 0 && (
            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" aria-hidden="true" />
                <h2 className="type-title-md text-on-surface">Follow &amp; Connect</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-surface border border-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary transition-colors"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Weekly Schedule Table */}
          {config.hours.scheduleMode === 'weekly' && config.hours.weeklySchedule?.length > 0 && (
            <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-outline-variant/60">
                <h2 className="type-title-md text-on-surface">Weekly Schedule</h2>
              </div>
              <div className="divide-y divide-outline-variant/45">
                {config.hours.weeklySchedule.map((day) => {
                  const isToday = new Date().getDay() === day.day;
                  return (
                    <div
                      key={day.day}
                      className={`px-5 py-2.5 flex items-center justify-between text-[13px] ${
                        isToday ? 'bg-primary-soft/45 font-semibold' : ''
                      }`}
                    >
                      <span className="text-on-surface">
                        {day.label} {isToday && <span className="text-primary text-[11px]">(Today)</span>}
                      </span>
                      <span
                        className={`tabular-nums ${
                          day.enabled ? 'text-on-surface-variant' : 'text-error'
                        }`}
                      >
                        {day.enabled
                          ? `${formatScheduleTime(day.open)} – ${formatScheduleTime(day.close)}`
                          : 'Closed'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Appearance Toggle */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                {isDark ? (
                  <Moon className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Sun className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <h2 className="type-title-md text-on-surface">Appearance</h2>
                <p className="font-label text-[12px] text-on-surface-variant">
                  Currently using {isDark ? 'Dark' : 'Light'} theme
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              className="rounded-full bg-primary-soft text-on-primary-soft px-4 py-2 font-label text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Switch to {isDark ? 'Light' : 'Dark'}
            </button>
          </section>

          {/* Saved Recent Orders with Live Status Badges */}
          <section className="flex flex-col gap-3">
            <h2 className="type-title-lg text-on-surface">Recent Orders</h2>
            {orderHistory.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-6 text-center">
                <p className="type-body-md text-on-surface-variant">
                  Orders you prepare on this device will appear here with live kitchen status updates.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {orderHistory.slice(0, 5).map((order) => {
                  const status = order.status ?? 'new';
                  const statusMeta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.new;
                  const waUrl = buildWhatsappUrl(
                    config.contact.whatsappNumber,
                    order.whatsappMessage
                  );
                  const isCopied = copiedOrder === order.orderNumber;
                  return (
                    <article
                      key={order.orderNumber}
                      className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="type-title-md text-on-surface">
                            {order.orderNumber} ·{' '}
                            {order.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-label text-[11px] font-semibold ${statusMeta.cls}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="font-headline text-[15px] font-bold text-primary tabular-nums">
                            {formatMoney(order.total, currency)}
                          </span>
                        </div>
                        <p className="font-label text-[12px] text-on-surface-variant">
                          {order.customerName} · {order.itemCount}{' '}
                          {order.itemCount === 1 ? 'item' : 'items'} · {order.createdAt}
                          {order.paymentMethod ? ` · ${order.paymentMethod}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-outline-variant px-3.5 py-1.5 font-label text-[12px] font-medium text-on-surface hover:bg-primary-soft transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy
                            </>
                          )}
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-3.5 py-1.5 font-label text-[12px] font-semibold hover:bg-primary-container transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          WhatsApp
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      <FloatingNav
        active="kitchen"
        savedCount={savedCount}
        labels={{
          home: labels?.navHomeLabel,
          menu: labels?.navMenuLabel,
          saved: labels?.navSavedLabel,
          kitchen: labels?.navKitchenLabel,
        }}
        onSelect={onNavigateTab}
      />
    </div>
  );
}
