import { useState } from 'react';
import {
  Database,
  Eye,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  PhoneCall,
  ShoppingBag,
  Sun,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MenuItem, OrderRecord, OrderStatus } from '../../data/menu';
import {
  BrandingConfig,
  CategoryConfig,
  ContactConfig,
  HoursConfig,
  PricingConfig,
  SectionsConfig,
  StoreConfig,
  getStoreAvailability,
} from '../../data/store';
import { BrandLogo } from '../BrandLogo';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminBrandingTab } from './AdminBrandingTab';
import { AdminContactHoursTab } from './AdminContactHoursTab';
import { AdminDishesTab } from './AdminDishesTab';
import { AdminCategoriesTab } from './AdminCategoriesTab';
import { AdminPromosCheckoutTab } from './AdminPromosCheckoutTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminBackupTab } from './AdminBackupTab';
import { AdminMenuPreviewModal } from './AdminMenuPreviewModal';

export type AdminTab =
  | 'overview'
  | 'dishes'
  | 'categories'
  | 'promos'
  | 'branding'
  | 'contact'
  | 'orders'
  | 'backup';

interface AdminPanelViewProps {
  config: StoreConfig;
  orders: OrderRecord[];
  isDark: boolean;
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  onToggleTheme: () => void;
  onUpdateBranding: (next: BrandingConfig) => void;
  onUpdateContact: (next: ContactConfig) => void;
  onUpdateHours: (next: HoursConfig) => void;
  onUpdatePricing: (next: PricingConfig) => void;
  onUpdateSections: (next: SectionsConfig) => void;
  onUpdateCategories: (next: CategoryConfig[]) => void;
  onSaveDish: (dish: MenuItem, isNew: boolean) => void;
  onImportScannedDishes: (dishes: MenuItem[], newCategoryNames: string[]) => void;
  onDeleteDish: (dishId: string) => void;
  onDuplicateDish: (dish: MenuItem) => void;
  onToggleDishAvailability: (dishId: string) => void;
  onToggleDishFlag: (dishId: string, flag: 'popular' | 'recommended') => void;
  onMoveDish: (dishId: string, direction: -1 | 1) => void;
  onBulkUpdateDishes: (
    ids: string[],
    action:
      | { type: 'availability'; available: boolean }
      | { type: 'category'; category: string }
      | { type: 'price-percent'; percent: number }
      | { type: 'delete' }
  ) => void;
  onCreateOrder: (order: OrderRecord) => void;
  onUpdateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  onDeleteOrder: (orderNumber: string) => void;
  onImportConfig: (next: StoreConfig) => void;
  onResetDefaults: () => void;
  onNotify: (message: string) => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'dishes', label: 'Menu & Dishes', Icon: UtensilsCrossed },
  { id: 'categories', label: 'Categories & Layout', Icon: FolderKanban },
  { id: 'promos', label: 'Promos & Checkout', Icon: Tag },
  { id: 'branding', label: 'Logo & Branding', Icon: Palette },
  { id: 'contact', label: 'WhatsApp, Hours & Fees', Icon: PhoneCall },
  { id: 'orders', label: 'Orders & Reports', Icon: ShoppingBag },
  { id: 'backup', label: 'Backup & Reset', Icon: Database },
];

export function AdminPanelView({
  config,
  orders,
  isDark,
  activeTab,
  onChangeTab,
  onToggleTheme,
  onUpdateBranding,
  onUpdateContact,
  onUpdateHours,
  onUpdatePricing,
  onUpdateSections,
  onUpdateCategories,
  onSaveDish,
  onImportScannedDishes,
  onDeleteDish,
  onDuplicateDish,
  onToggleDishAvailability,
  onToggleDishFlag,
  onMoveDish,
  onBulkUpdateDishes,
  onCreateOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onImportConfig,
  onResetDefaults,
  onNotify,
}: AdminPanelViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const openOrdersCount = orders.filter(
    (o) => !o.status || o.status === 'new' || o.status === 'preparing' || o.status === 'ready'
  ).length;
  const availability = getStoreAvailability(config.hours);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleSelectTab = (tab: AdminTab) => {
    onChangeTab(tab);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-surface-container-lowest">
      <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-outline-variant/70 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo
            logoStyle={config.branding.logoStyle}
            logoUrl={config.branding.logoUrl}
            brandName={config.branding.brand}
            className="w-8 h-8"
            iconClassName="w-4 h-4"
          />
          <span className="font-display text-[15px] font-bold text-on-surface truncate">
            {config.branding.brand}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[42px] px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-left font-label text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-primary-soft text-on-primary-soft font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
              {id === 'orders' && openOrdersCount > 0 && (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-primary">
                  {openOrdersCount}
                </span>
              )}
              {id === 'dishes' && (
                <span className="font-mono text-[11px] tabular-nums opacity-75">
                  {config.menuItems.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-outline-variant/70 flex flex-col gap-2 shrink-0">
        <div className="px-3 py-2 flex items-center justify-between gap-2 rounded-lg bg-surface">
          <span className="font-label text-[12px] font-medium text-on-surface">
            Store Status
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={availability.isOpen}
            aria-label={availability.isOpen ? 'Close restaurant' : 'Open restaurant'}
            onClick={() => {
              if (config.hours.paused) {
                onUpdateHours({ ...config.hours, paused: false, isOpen: true });
                onNotify('Ordering resumed — store is Open');
              } else {
                const nextOpen = !config.hours.isOpen;
                onUpdateHours({ ...config.hours, isOpen: nextOpen });
                onNotify(nextOpen ? 'Store marked Open' : 'Store marked Closed');
              }
            }}
            className={`px-2.5 py-1 rounded-md font-label text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              availability.isOpen
                ? 'bg-success-soft text-on-success-soft'
                : availability.isPaused
                  ? 'bg-warning-soft text-on-warning-soft'
                  : 'bg-error-soft text-on-error-soft'
            }`}
          >
            {availability.statusLabel}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setPreviewOpen(true);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
        >
          <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Preview Menu</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-outline-variant/70 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            className="absolute inset-0 bg-black/45 animate-modal-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-outline-variant/70 shadow-xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-10 h-10 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container-low cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-[13px] font-label">
              <span className="hidden sm:inline text-on-surface-variant whitespace-nowrap">
                Admin Panel
              </span>
              <span className="hidden sm:inline text-outline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-on-surface truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg border border-outline-variant/80 bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-outline-variant/80 bg-surface-container-lowest text-on-surface font-label text-[12px] font-semibold hover:bg-primary-soft hover:text-on-primary-soft hover:border-primary/40 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Preview Menu</span>
              <span className="sm:hidden">Preview</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-12">
          {activeTab === 'overview' && (
            <AdminOverviewTab
              config={config}
              orders={orders}
              onChangeTab={onChangeTab}
              onUpdateHours={onUpdateHours}
              onUpdatePricing={onUpdatePricing}
              onOpenPreview={() => setPreviewOpen(true)}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'dishes' && (
            <AdminDishesTab
              config={config}
              onSaveDish={onSaveDish}
              onImportScannedDishes={onImportScannedDishes}
              onDeleteDish={onDeleteDish}
              onDuplicateDish={onDuplicateDish}
              onToggleDishAvailability={onToggleDishAvailability}
              onToggleDishFlag={onToggleDishFlag}
              onMoveDish={onMoveDish}
              onBulkUpdateDishes={onBulkUpdateDishes}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab
              config={config}
              onUpdateCategories={onUpdateCategories}
              onUpdateSections={onUpdateSections}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'promos' && (
            <AdminPromosCheckoutTab
              config={config}
              onUpdatePricing={onUpdatePricing}
              onUpdateSections={onUpdateSections}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'branding' && (
            <AdminBrandingTab
              config={config}
              onUpdateBranding={onUpdateBranding}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'contact' && (
            <AdminContactHoursTab
              config={config}
              onUpdateContact={onUpdateContact}
              onUpdateHours={onUpdateHours}
              onUpdatePricing={onUpdatePricing}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              config={config}
              orders={orders}
              onCreateOrder={onCreateOrder}
              onUpdateOrderStatus={onUpdateOrderStatus}
              onDeleteOrder={onDeleteOrder}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'backup' && (
            <AdminBackupTab
              config={config}
              onImportConfig={onImportConfig}
              onResetDefaults={onResetDefaults}
              onNotify={onNotify}
            />
          )}
        </main>
      </div>

      {previewOpen && (
        <AdminMenuPreviewModal
          config={config}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
