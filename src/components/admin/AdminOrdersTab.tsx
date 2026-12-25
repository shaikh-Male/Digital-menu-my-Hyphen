import { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  ListOrdered,
  MessageCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { OrderRecord, OrderStatus } from '../../data/menu';
import {
  StoreConfig,
  buildOrdersCsv,
  buildWhatsappUrl,
  computeSalesReport,
  formatMoney,
} from '../../data/store';
import { AdminCreateOrderModal } from './AdminCreateOrderModal';

interface AdminOrdersTabProps {
  config: StoreConfig;
  orders: OrderRecord[];
  onCreateOrder: (order: OrderRecord) => void;
  onUpdateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  onDeleteOrder: (orderNumber: string) => void;
  onNotify: (message: string) => void;
}

const STATUS_OPTIONS: { value: OrderStatus; label: string; badgeClass: string }[] = [
  { value: 'new', label: 'New', badgeClass: 'bg-primary-soft text-on-primary-soft' },
  { value: 'preparing', label: 'Preparing', badgeClass: 'bg-warning-soft text-on-warning-soft' },
  { value: 'ready', label: 'Ready', badgeClass: 'bg-success-soft text-on-success-soft' },
  { value: 'completed', label: 'Completed', badgeClass: 'bg-surface-container text-on-surface-variant' },
  { value: 'cancelled', label: 'Cancelled', badgeClass: 'bg-error-soft text-on-error-soft' },
];

function getStatusBadgeClass(status: OrderStatus): string {
  return (
    STATUS_OPTIONS.find((s) => s.value === status)?.badgeClass ??
    'bg-surface-container text-on-surface-variant'
  );
}

export function AdminOrdersTab({
  config,
  orders,
  onCreateOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onNotify,
}: AdminOrdersTabProps) {
  const [viewMode, setViewMode] = useState<'list' | 'report'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [copiedOrder, setCopiedOrder] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const currency = config.pricing.currency;

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      new: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      const s = o.status ?? 'new';
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const status = order.status ?? 'new';
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const report = useMemo(
    () => computeSalesReport(orders, config.menuItems),
    [orders, config.menuItems]
  );

  const handleCopy = async (order: OrderRecord) => {
    try {
      await navigator.clipboard.writeText(order.whatsappMessage);
      setCopiedOrder(order.orderNumber);
      window.setTimeout(() => setCopiedOrder(null), 2000);
    } catch {
      onNotify('Copy blocked by browser — expand the order to select text.');
    }
  };

  const handleExportCsv = () => {
    if (orders.length === 0) {
      onNotify('No orders to export yet.');
      return;
    }
    const csv = buildOrdersCsv(orders, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.branding.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'restaurant'}-orders.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported orders CSV');
  };

  return (
    <div className="flex flex-col gap-5 animate-surface-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">Orders &amp; Sales Report</h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Track kitchen statuses, view top-selling dishes and revenue by category, or export CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-0.5 rounded-lg border border-outline-variant bg-surface-container-lowest">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`px-3 py-1.5 rounded-md font-label text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              Orders
            </button>
            <button
              type="button"
              onClick={() => setViewMode('report')}
              aria-pressed={viewMode === 'report'}
              className={`px-3 py-1.5 rounded-md font-label text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'report'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              Sales Report
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[38px] px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:border-primary cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-[38px] px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Create Order
          </button>
        </div>
      </div>

      {viewMode === 'report' ? (
        <div className="flex flex-col gap-5">
          {/* KPI Summary */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-outline-variant/60 border border-outline-variant/70 rounded-xl overflow-hidden">
            <div className="p-4 bg-surface-container-lowest">
              <span className="font-label text-[12px] text-on-surface-variant">Gross Revenue</span>
              <p className="font-headline text-[22px] font-bold text-primary tabular-nums mt-0.5">
                {formatMoney(report.grossRevenue, currency)}
              </p>
              <span className="font-label text-[11px] text-on-surface-variant">
                {report.totalOrders} active {report.totalOrders === 1 ? 'order' : 'orders'} ({report.cancelledOrders} cancelled)
              </span>
            </div>
            <div className="p-4 bg-surface-container-lowest">
              <span className="font-label text-[12px] text-on-surface-variant">Average Order</span>
              <p className="font-headline text-[22px] font-bold text-on-surface tabular-nums mt-0.5">
                {formatMoney(report.avgOrderValue, currency)}
              </p>
              <span className="font-label text-[11px] text-on-surface-variant">
                {report.pickupOrders} pickup · {report.deliveryOrders} delivery
              </span>
            </div>
            <div className="p-4 bg-surface-container-lowest">
              <span className="font-label text-[12px] text-on-surface-variant">Promo Discounts</span>
              <p className="font-headline text-[22px] font-bold text-on-surface tabular-nums mt-0.5">
                {formatMoney(report.totalDiscounts, currency)}
              </p>
              <span className="font-label text-[11px] text-on-surface-variant">
                Total saved via coupons
              </span>
            </div>
            <div className="p-4 bg-surface-container-lowest">
              <span className="font-label text-[12px] text-on-surface-variant">Tax Collected</span>
              <p className="font-headline text-[22px] font-bold text-on-surface tabular-nums mt-0.5">
                {formatMoney(report.totalTax, currency)}
              </p>
              <span className="font-label text-[11px] text-on-surface-variant">
                Across non-cancelled orders
              </span>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top Selling Dishes */}
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-outline-variant/70">
                <h2 className="type-title-md text-on-surface">Top-Selling Dishes</h2>
              </div>
              {report.topDishes.length === 0 ? (
                <p className="p-6 text-center font-label text-[13px] text-on-surface-variant">
                  {orders.length === 0
                    ? 'Create or receive orders to see top-selling items.'
                    : 'Older orders placed before item tracking do not have line breakdowns.'}
                </p>
              ) : (
                <div className="divide-y divide-outline-variant/50">
                  {report.topDishes.slice(0, 8).map((dish, idx) => (
                    <div key={dish.name} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                          {idx + 1}. {dish.name}
                        </p>
                        <p className="font-label text-[11px] text-on-surface-variant">
                          {dish.category} · {dish.quantity} sold
                        </p>
                      </div>
                      <span className="font-mono text-[13px] font-bold text-primary tabular-nums whitespace-nowrap">
                        {formatMoney(dish.revenue, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Sales by Category */}
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-outline-variant/70">
                <h2 className="type-title-md text-on-surface">Sales by Category</h2>
              </div>
              {report.byCategory.length === 0 ? (
                <p className="p-6 text-center font-label text-[13px] text-on-surface-variant">
                  No category sales data yet.
                </p>
              ) : (
                <div className="p-5 flex flex-col gap-3.5">
                  {report.byCategory.map((cat) => {
                    const maxRev = Math.max(1, report.byCategory[0]?.revenue ?? 1);
                    const pct = Math.max(4, Math.round((cat.revenue / maxRev) * 100));
                    return (
                      <div key={cat.category} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <span className="font-title font-semibold text-on-surface">
                            {cat.category}{' '}
                            <span className="font-label text-[11px] font-normal text-on-surface-variant">
                              ({cat.quantity} {cat.quantity === 1 ? 'item' : 'items'})
                            </span>
                          </span>
                          <span className="font-mono font-bold text-on-surface tabular-nums">
                            {formatMoney(cat.revenue, currency)}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Daily Revenue */}
          {report.byDay.length > 0 && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-outline-variant/70">
                <h2 className="type-title-md text-on-surface">Daily Revenue</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/60 bg-surface/50 font-label text-[12px] text-on-surface-variant">
                      <th className="py-2.5 px-5 font-medium">Date</th>
                      <th className="py-2.5 px-4 font-medium text-right">Orders</th>
                      <th className="py-2.5 px-5 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50 text-[13px]">
                    {report.byDay.map((d) => (
                      <tr key={d.dateKey}>
                        <td className="py-2.5 px-5 text-on-surface font-medium">{d.label}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-on-surface-variant">
                          {d.orders}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono font-bold tabular-nums text-primary">
                          {formatMoney(d.revenue, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      ) : (
        <>
          {/* Status Filter Tabs with Live Counts */}
          <div
            role="tablist"
            aria-label="Filter orders by status"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-label text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:border-primary/50'
              }`}
            >
              All ({statusCounts.all})
            </button>
            {STATUS_OPTIONS.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-lg font-label text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:border-primary/50'
                  }`}
                >
                  {opt.label} ({statusCounts[opt.value]})
                </button>
              );
            })}
          </div>

          {/* Search */}
          <label className="relative block">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order number, customer name, or phone..."
              aria-label="Search orders"
              className="w-full h-10 rounded-lg border border-outline-variant bg-surface-container-lowest pl-10 pr-3 text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          {filtered.length === 0 ? (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-10 text-center flex flex-col items-center gap-3">
              <div>
                <h2 className="type-title-md text-on-surface">
                  {orders.length === 0 ? 'No orders yet' : 'No matching orders'}
                </h2>
                <p className="type-body-md text-on-surface-variant mt-1 max-w-md mx-auto">
                  {orders.length === 0
                    ? 'Record a phone or walk-in order using Create Order to manage kitchen statuses and sales reports.'
                    : 'Try clearing your search query or selecting a different status filter.'}
                </p>
              </div>
              {orders.length === 0 && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="min-h-[38px] px-4 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-primary-container cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create First Order
                </button>
              )}
            </section>
          ) : (
            <section className="flex flex-col gap-3">
              {filtered.map((order) => {
                const status = order.status ?? 'new';
                const isOpen = expandedOrder === order.orderNumber;
                const isDeleting = confirmDelete === order.orderNumber;
                const waUrl = buildWhatsappUrl(
                  config.contact.whatsappNumber,
                  order.whatsappMessage
                );
                return (
                  <article
                    key={order.orderNumber}
                    className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden"
                  >
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[14px] font-semibold text-on-surface">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-label text-[11px] font-semibold capitalize ${getStatusBadgeClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                          <span className="text-on-surface-variant text-[12px]">
                            · {order.fulfillment === 'pickup' ? 'Pickup' : order.deliveryZone ? `Delivery (${order.deliveryZone})` : 'Delivery'} · {order.createdAt}
                          </span>
                          <span className="font-mono text-[14px] font-bold text-primary tabular-nums">
                            {formatMoney(order.total, currency)}
                          </span>
                        </div>
                        <p className="font-label text-[12px] text-on-surface-variant truncate">
                          {order.customerName} · {order.phone} · {order.itemCount}{' '}
                          {order.itemCount === 1 ? 'item' : 'items'}
                          {order.paymentMethod ? ` · ${order.paymentMethod}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={status}
                          onChange={(e) => {
                            const next = e.target.value as OrderStatus;
                            onUpdateOrderStatus(order.orderNumber, next);
                            onNotify(`Order ${order.orderNumber} marked ${next}`);
                          }}
                          aria-label={`Status for order ${order.orderNumber}`}
                          className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 font-label text-[12px] font-medium text-on-surface focus:outline-none focus:border-primary"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrder(isOpen ? null : order.orderNumber)
                          }
                          className="min-h-[36px] px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-label text-[12px] font-medium hover:bg-surface-container cursor-pointer"
                        >
                          {isOpen ? 'Hide Details' : 'Details'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(order)}
                          className="min-h-[36px] px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-label text-[12px] font-medium inline-flex items-center gap-1 hover:bg-surface-container cursor-pointer"
                        >
                          {copiedOrder === order.orderNumber ? (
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
                          className="min-h-[36px] px-3 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-primary-container"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          WhatsApp
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>

                        {isDeleting ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteOrder(order.orderNumber);
                                setConfirmDelete(null);
                                onNotify(`Removed order ${order.orderNumber}`);
                              }}
                              className="min-h-[36px] px-2.5 rounded-lg bg-error text-white font-label text-[12px] font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-outline-variant text-on-surface font-label text-[12px] font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(order.orderNumber)}
                            aria-label={`Delete order ${order.orderNumber}`}
                            className="w-9 h-9 rounded-lg border border-outline-variant/80 inline-flex items-center justify-center text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-3 border-t border-outline-variant/60 bg-surface/40 flex flex-col gap-2">
                        <div className="flex flex-wrap gap-x-6 gap-y-1 font-label text-[12px] text-on-surface tabular-nums">
                          <span>
                            Subtotal:{' '}
                            <strong className="font-mono">
                              {formatMoney(order.subtotal, currency)}
                            </strong>
                          </span>
                          {(order.discountAmount ?? 0) > 0 && (
                            <span>
                              Discount{order.promoCode ? ` (${order.promoCode})` : ''}:{' '}
                              <strong className="font-mono text-success">
                                -{formatMoney(order.discountAmount ?? 0, currency)}
                              </strong>
                            </span>
                          )}
                          <span>
                            {order.fulfillment === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}:{' '}
                            <strong className="font-mono">
                              {formatMoney(order.serviceFee, currency)}
                            </strong>
                          </span>
                          {(order.packagingFee ?? 0) > 0 && (
                            <span>
                              Packaging:{' '}
                              <strong className="font-mono">
                                {formatMoney(order.packagingFee ?? 0, currency)}
                              </strong>
                            </span>
                          )}
                          {(order.taxAmount ?? 0) > 0 && (
                            <span>
                              Tax:{' '}
                              <strong className="font-mono">
                                {formatMoney(order.taxAmount ?? 0, currency)}
                              </strong>
                            </span>
                          )}
                          <span>
                            Total:{' '}
                            <strong className="font-mono text-primary">
                              {formatMoney(order.total, currency)}
                            </strong>
                          </span>
                        </div>
                        {order.address && (
                          <p className="font-label text-[12px] text-on-surface">
                            Delivery Address:{' '}
                            <span className="text-on-surface-variant">{order.address}</span>
                          </p>
                        )}
                        {order.notes && (
                          <p className="font-label text-[12px] text-on-surface">
                            Notes:{' '}
                            <span className="text-on-surface-variant">{order.notes}</span>
                          </p>
                        )}
                        <pre className="rounded-lg bg-surface border border-outline-variant/70 p-3 font-mono text-[12px] leading-relaxed text-on-surface whitespace-pre-wrap overflow-x-auto">
                          {order.whatsappMessage}
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      {createOpen && (
        <AdminCreateOrderModal
          config={config}
          existingCount={orders.length}
          existingOrders={orders}
          onClose={() => setCreateOpen(false)}
          onCreate={(order) => {
            onCreateOrder(order);
            setCreateOpen(false);
            setStatusFilter('all');
            setViewMode('list');
            setExpandedOrder(order.orderNumber);
            onNotify(`Order ${order.orderNumber} created`);
          }}
        />
      )}
    </div>
  );
}
