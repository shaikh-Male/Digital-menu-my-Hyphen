import { ArrowRight, Eye, Plus } from 'lucide-react';
import { OrderRecord } from '../../data/menu';
import {
  HoursConfig,
  PricingConfig,
  StoreConfig,
  computeDashboardStats,
  formatMoney,
  getStoreAvailability,
} from '../../data/store';
import { AdminTab } from './AdminPanelView';

interface AdminOverviewTabProps {
  config: StoreConfig;
  orders: OrderRecord[];
  onChangeTab: (tab: AdminTab) => void;
  onUpdateHours: (next: HoursConfig) => void;
  onUpdatePricing: (next: PricingConfig) => void;
  onOpenPreview: () => void;
  onNotify: (message: string) => void;
}

export function AdminOverviewTab({
  config,
  orders,
  onChangeTab,
  onUpdateHours,
  onUpdatePricing,
  onOpenPreview,
  onNotify,
}: AdminOverviewTabProps) {
  const stats = computeDashboardStats(config, orders);
  const availability = getStoreAvailability(config.hours);
  const currency = config.pricing.currency;

  const statRows = [
    {
      label: 'Total Dishes',
      value: String(stats.totalDishes),
      note: `${stats.inStockDishes} in stock · ${stats.soldOutDishes} sold out`,
    },
    {
      label: 'Visible Categories',
      value: String(stats.activeCategories),
      note: `${config.categories.length} configured`,
    },
    {
      label: 'Active Orders',
      value: String(stats.openOrders),
      note: `${stats.totalOrders} saved on this device`,
    },
    {
      label: 'Recorded Order Value',
      value: formatMoney(stats.orderValueTotal, currency),
      note: 'Excludes cancelled orders',
    },
  ];

  const shortcuts: { tab: AdminTab; title: string; summary: string }[] = [
    {
      tab: 'dishes',
      title: 'Menu & Dishes',
      summary: `${stats.popularDishes} popular · ${stats.recommendedDishes} recommended`,
    },
    {
      tab: 'promos',
      title: 'Promos & Checkout',
      summary: `${config.pricing.promoCodes.filter((p) => p.active).length} active promos · ${config.pricing.deliveryZones.length} zones`,
    },
    {
      tab: 'branding',
      title: 'Logo & Branding',
      summary: `${config.branding.brand} · ${config.branding.primaryColor}`,
    },
    {
      tab: 'contact',
      title: 'WhatsApp, Hours & Fees',
      summary: `${config.contact.displayPhone} · ${config.contact.phoneValidationMode} phone`,
    },
  ];

  return (
    <div className="flex flex-col gap-6 animate-surface-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface text-balance">
            {config.branding.brand} Control Center
          </h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Every change saves automatically and updates the customer panel live.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTab('dishes')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Manage Dishes
          </button>
          <button
            type="button"
            onClick={onOpenPreview}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-low transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Preview Menu
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <section
        aria-label="Store metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-outline-variant/60 border border-outline-variant/70 rounded-xl overflow-hidden"
      >
        {statRows.map((row) => (
          <div
            key={row.label}
            className="p-4 sm:p-5 bg-surface-container-lowest flex flex-col gap-1"
          >
            <span className="font-label text-[12px] text-on-surface-variant">
              {row.label}
            </span>
            <span className="font-headline text-[22px] sm:text-[24px] font-bold text-on-surface tabular-nums leading-tight">
              {row.value}
            </span>
            <span className="font-label text-[12px] text-on-surface-variant tabular-nums">
              {row.note}
            </span>
          </div>
        ))}
      </section>

      {/* Quick Store Controls */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 divide-y divide-outline-variant/70">
        <div className="px-5 py-3.5 flex items-center justify-between gap-2">
          <h2 className="type-title-md text-on-surface">Quick Live Controls</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-semibold ${
              availability.isOpen
                ? 'bg-success-soft text-on-success-soft'
                : availability.isPaused
                  ? 'bg-warning-soft text-on-warning-soft'
                  : 'bg-error-soft text-on-error-soft'
            }`}
          >
            Live: {availability.statusLabel}
          </span>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-title text-[14px] font-semibold text-on-surface">
              Accepting Orders Status
            </p>
            <p className="font-label text-[12px] text-on-surface-variant">
              {config.hours.scheduleMode === 'weekly'
                ? 'Controlled automatically by your weekly schedule (use Pause for rush hours)'
                : config.hours.blockCheckoutWhenClosed
                  ? 'Blocks customer checkout when marked Closed'
                  : 'Shown in header badge and Kitchen Info page'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.hours.isOpen}
            onClick={() => {
              const next = !config.hours.isOpen;
              onUpdateHours({ ...config.hours, isOpen: next });
              onNotify(next ? 'Restaurant set to Open' : 'Restaurant set to Closed');
            }}
            className={`min-h-[36px] px-4 rounded-lg font-label text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              config.hours.isOpen
                ? 'bg-success-soft text-on-success-soft'
                : 'bg-error-soft text-on-error-soft'
            }`}
          >
            {config.hours.isOpen ? 'Open Now' : 'Closed'}
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-title text-[14px] font-semibold text-on-surface">
              Rush-Hour Pause Ordering
            </p>
            <p className="font-label text-[12px] text-on-surface-variant">
              Temporarily pause new orders without changing your regular hours
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.hours.paused}
            onClick={() => {
              const next = !config.hours.paused;
              onUpdateHours({ ...config.hours, paused: next });
              onNotify(next ? 'Ordering paused' : 'Ordering resumed');
            }}
            className={`min-h-[36px] px-4 rounded-lg font-label text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              config.hours.paused
                ? 'bg-warning-soft text-on-warning-soft'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            {config.hours.paused ? 'Paused' : 'Not Paused'}
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-title text-[14px] font-semibold text-on-surface">
              Counter Pickup
            </p>
            <p className="font-label text-[12px] text-on-surface-variant tabular-nums">
              Current fee: {formatMoney(config.pricing.pickupFee, currency)}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.pricing.pickupEnabled}
            onClick={() => {
              const next = !config.pricing.pickupEnabled;
              onUpdatePricing({ ...config.pricing, pickupEnabled: next });
              onNotify(next ? 'Pickup enabled' : 'Pickup disabled');
            }}
            className={`min-h-[36px] px-4 rounded-lg font-label text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              config.pricing.pickupEnabled
                ? 'bg-success-soft text-on-success-soft'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            {config.pricing.pickupEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-title text-[14px] font-semibold text-on-surface">
              Standard Delivery
            </p>
            <p className="font-label text-[12px] text-on-surface-variant tabular-nums">
              Current fee: {formatMoney(config.pricing.deliveryFee, currency)}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.pricing.deliveryEnabled}
            onClick={() => {
              const next = !config.pricing.deliveryEnabled;
              onUpdatePricing({ ...config.pricing, deliveryEnabled: next });
              onNotify(next ? 'Delivery enabled' : 'Delivery disabled');
            }}
            className={`min-h-[36px] px-4 rounded-lg font-label text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              config.pricing.deliveryEnabled
                ? 'bg-success-soft text-on-success-soft'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            {config.pricing.deliveryEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </section>

      {/* Configuration Shortcuts */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Admin sections">
        {shortcuts.map((item) => (
          <button
            key={item.tab}
            type="button"
            onClick={() => onChangeTab(item.tab)}
            className="text-left rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex items-center justify-between gap-4 hover:border-primary/60 transition-colors cursor-pointer group"
          >
            <div className="min-w-0">
              <h3 className="type-title-md text-on-surface group-hover:text-primary transition-colors">
                {item.title}
              </h3>
              <p className="font-label text-[12px] text-on-surface-variant mt-1 truncate">
                {item.summary}
              </p>
            </div>
            <ArrowRight
              className="w-4 h-4 text-on-surface-variant group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        ))}
      </section>

      {/* Recent Orders Preview */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/70 flex items-center justify-between gap-2">
          <h2 className="type-title-md text-on-surface">Recent Orders</h2>
          <button
            type="button"
            onClick={() => onChangeTab('orders')}
            className="font-label text-[12px] font-semibold text-primary hover:text-primary-container cursor-pointer whitespace-nowrap"
          >
            View All Orders
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center gap-2">
            <p className="type-body-md text-on-surface-variant max-w-md">
              No orders recorded yet. Orders prepared through the customer checkout will appear here automatically.
            </p>
            <button
              type="button"
              onClick={onOpenPreview}
              className="mt-1 font-label text-[12px] font-semibold text-primary hover:text-primary-container cursor-pointer"
            >
              Open menu preview
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/70 text-[12px] font-label text-on-surface-variant bg-surface/50">
                  <th className="py-2.5 px-5 font-medium">Order</th>
                  <th className="py-2.5 px-4 font-medium">Customer</th>
                  <th className="py-2.5 px-4 font-medium">Mode</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-5 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50 text-[13px]">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.orderNumber} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-5 font-mono text-[12px] font-medium text-on-surface whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-on-surface">{order.customerName}</td>
                    <td className="py-3 px-4 text-on-surface-variant capitalize">
                      {order.fulfillment}
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant capitalize">
                      {order.status ?? 'new'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono font-medium tabular-nums text-on-surface whitespace-nowrap">
                      {formatMoney(order.total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
