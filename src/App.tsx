import { useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  ExtraOption,
  FlavorOption,
  MenuItem,
  OrderRecord,
  OrderStatus,
} from './data/menu';
import {
  BrandingConfig,
  CategoryConfig,
  ContactConfig,
  HoursConfig,
  PricingConfig,
  SectionsConfig,
  StoreConfig,
  applyBulkPricePercent,
  createDefaultStoreConfig,
  deriveThemePalette,
  generateFaviconDataUrl,
  reorderArray,
  slugifyId,
  validateStoreConfig,
} from './data/store';
import { MainMenuView } from './components/MainMenuView';
import { ProductDetailsView } from './components/ProductDetailsView';
import { SelectedItemsView } from './components/SelectedItemsView';
import { KitchenInfoView } from './components/KitchenInfoView';
import { NavTab } from './components/FloatingNav';
import { FloatingCartButton } from './components/FloatingCartButton';
import { QuickVariantModal } from './components/QuickVariantModal';
import { AdminPanelView, AdminTab } from './components/admin/AdminPanelView';

type RouteState =
  | { page: 'home' }
  | { page: 'browse' }
  | { page: 'saved' }
  | { page: 'kitchen' }
  | { page: 'cart' }
  | { page: 'details'; itemId: string; editLineId?: string }
  | { page: 'admin'; adminTab: AdminTab };

interface ToastState {
  message: string;
  undo?: () => void;
}

const STORAGE_STORE = 'ember-bun-store-v1';
const STORAGE_CART = 'ember-bun-cart-v1';
const STORAGE_FAVS = 'ember-bun-favs-v1';
const STORAGE_ORDERS = 'ember-bun-orders-v1';
const STORAGE_THEME = 'ember-bun-theme-v1';

const ADMIN_TABS: AdminTab[] = [
  'overview',
  'dishes',
  'categories',
  'promos',
  'branding',
  'contact',
  'orders',
  'backup',
];

function readStoredJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readInitialStoreConfig(): StoreConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_STORE);
    if (!raw) return createDefaultStoreConfig();
    const parsed = JSON.parse(raw);
    const result = validateStoreConfig(parsed);
    if (result.valid && result.config) return result.config;
  } catch {
    // fallback to default store
  }
  return createDefaultStoreConfig();
}

function parseHash(hash: string, menuItems: MenuItem[]): RouteState {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean || clean === 'admin') return { page: 'admin', adminTab: 'overview' };
  if (clean === 'home' || clean === 'menu') return { page: 'home' };
  if (clean === 'browse') return { page: 'browse' };
  if (clean === 'saved') return { page: 'saved' };
  if (clean === 'kitchen') return { page: 'kitchen' };
  if (clean === 'cart') return { page: 'cart' };
  if (clean.startsWith('admin/')) {
    const rawTab = clean.slice(6) as AdminTab;
    const adminTab = ADMIN_TABS.includes(rawTab) ? rawTab : 'overview';
    return { page: 'admin', adminTab };
  }
  if (clean.startsWith('item/')) {
    const itemId = decodeURIComponent(clean.slice(5));
    if (menuItems.some((i) => i.id === itemId)) {
      return { page: 'details', itemId };
    }
  }
  if (clean.startsWith('edit/')) {
    const encoded = clean.slice(5);
    const editLineId = decodeURIComponent(encoded);
    const itemId = editLineId.split('::')[0];
    if (menuItems.some((i) => i.id === itemId)) {
      return { page: 'details', itemId, editLineId };
    }
  }
  return { page: 'admin', adminTab: 'overview' };
}

function routeToHash(route: RouteState): string {
  switch (route.page) {
    case 'home':
      return '#home';
    case 'browse':
      return '#browse';
    case 'saved':
      return '#saved';
    case 'kitchen':
      return '#kitchen';
    case 'cart':
      return '#cart';
    case 'admin':
      return route.adminTab === 'overview'
        ? '#admin'
        : `#admin/${route.adminTab}`;
    case 'details':
      return route.editLineId
        ? `#edit/${encodeURIComponent(route.editLineId)}`
        : `#item/${encodeURIComponent(route.itemId)}`;
  }
}

export default function App() {
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(() =>
    readInitialStoreConfig()
  );
  const [route, setRoute] = useState<RouteState>(() =>
    parseHash(window.location.hash, readInitialStoreConfig().menuItems)
  );
  const [cart, setCart] = useState<CartItem[]>(() => readStoredJSON(STORAGE_CART, []));
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStoredJSON(STORAGE_FAVS, ['double-smash-burger'])
  );
  const [orderHistory, setOrderHistory] = useState<OrderRecord[]>(() =>
    readStoredJSON(STORAGE_ORDERS, [])
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return readInitialStoreConfig().branding.defaultTheme === 'dark';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pickerItem, setPickerItem] = useState<MenuItem | null>(null);

  // Sync light/dark class and dynamic brand palette CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    const palette = deriveThemePalette(storeConfig.branding.primaryColor);
    if (isDark) {
      root.style.setProperty('--eb-primary', palette.darkPrimary);
      root.style.setProperty('--eb-primary-container', palette.darkContainer);
      root.style.setProperty('--eb-primary-soft', palette.darkSoft);
      root.style.setProperty('--eb-on-primary-soft', palette.darkOnSoft);
    } else {
      root.style.setProperty('--eb-primary', palette.lightPrimary);
      root.style.setProperty('--eb-primary-container', palette.lightContainer);
      root.style.setProperty('--eb-primary-soft', palette.lightSoft);
      root.style.setProperty('--eb-on-primary-soft', palette.lightOnSoft);
    }
    try {
      window.localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark, storeConfig.branding.primaryColor]);

  // Keep page title, dynamic SVG favicon, and share metadata aligned with live restaurant brand
  useEffect(() => {
    const brand = storeConfig.branding.brand.trim() || 'Restaurant';
    const nextTitle =
      route.page === 'admin'
        ? `${brand} — Admin Panel`
        : `${brand} — Order Menu`;
    document.title = nextTitle;

    const description =
      storeConfig.branding.shareDescription?.trim() ||
      `Browse the ${brand} menu and order directly via WhatsApp.`;

    const upsertMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };
    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', nextTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);

    const faviconUrl = generateFaviconDataUrl(brand, storeConfig.branding.primaryColor);
    let iconLink = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.setAttribute('rel', 'icon');
      document.head.appendChild(iconLink);
    }
    iconLink.setAttribute('type', 'image/svg+xml');
    iconLink.setAttribute('href', faviconUrl);
  }, [
    storeConfig.branding.brand,
    storeConfig.branding.primaryColor,
    storeConfig.branding.shareDescription,
    route.page,
  ]);

  const navigate = (next: RouteState) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash, storeConfig.menuItems));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [storeConfig.menuItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STORE, JSON.stringify(storeConfig));
    } catch {
      // ignore storage quota errors
    }
  }, [storeConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FAVS, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orderHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [orderHistory]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 3600 : 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleToggleFavorite = (itemId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const buildLineId = (
    itemId: string,
    sizeId: string,
    flavorId: string | undefined,
    extras: ExtraOption[]
  ) => {
    const extraSignature = extras
      .map((e) => e.id)
      .sort()
      .join('|');
    return `${itemId}::${sizeId}::${flavorId ?? ''}::${extraSignature}`;
  };

  const handleSubmitOrder = (payload: {
    item: MenuItem;
    sizeId: string;
    sizeLabel: string;
    basePrice: number;
    flavor?: FlavorOption;
    selectedExtras: ExtraOption[];
    quantity: number;
    editingLineId?: string;
  }) => {
    const nextLineId = buildLineId(
      payload.item.id,
      payload.sizeId,
      payload.flavor?.id,
      payload.selectedExtras
    );

    const newLine: CartItem = {
      lineId: nextLineId,
      itemId: payload.item.id,
      name: payload.item.name,
      image: payload.item.image,
      category: payload.item.category,
      sizeId: payload.sizeId,
      sizeLabel: payload.sizeLabel,
      basePrice: payload.basePrice,
      flavorId: payload.flavor?.id,
      flavorLabel: payload.flavor?.label,
      flavorPrice: payload.flavor?.priceDelta ?? 0,
      selectedExtras: payload.selectedExtras,
      quantity: payload.quantity,
    };

    setCart((prev) => {
      if (payload.editingLineId) {
        const withoutOld = prev.filter((l) => l.lineId !== payload.editingLineId);
        const existingTarget = withoutOld.find((l) => l.lineId === nextLineId);
        if (existingTarget) {
          return withoutOld.map((l) =>
            l.lineId === nextLineId
              ? { ...l, quantity: l.quantity + payload.quantity }
              : l
          );
        }
        return [...withoutOld, newLine];
      }

      const existing = prev.find((l) => l.lineId === nextLineId);
      if (existing) {
        return prev.map((l) =>
          l.lineId === nextLineId
            ? { ...l, quantity: l.quantity + payload.quantity }
            : l
        );
      }
      return [...prev, newLine];
    });

    setToast({
      message: payload.editingLineId
        ? `Updated ${payload.item.shortName}`
        : `Added ${payload.item.shortName} to order`,
    });
    navigate({ page: 'cart' });
  };

  const handleOpenVariantPicker = (item: MenuItem) => {
    if (!item.available) return;
    setPickerItem(item);
  };

  const handleQuickVariantAdd = (payload: {
    item: MenuItem;
    sizeId: string;
    sizeLabel: string;
    basePrice: number;
    flavor?: FlavorOption;
    quantity: number;
  }) => {
    const lineId = buildLineId(
      payload.item.id,
      payload.sizeId,
      payload.flavor?.id,
      []
    );

    setCart((prev) => {
      const existing = prev.find((line) => line.lineId === lineId);
      if (existing) {
        return prev.map((line) =>
          line.lineId === lineId
            ? { ...line, quantity: line.quantity + payload.quantity }
            : line
        );
      }
      return [
        ...prev,
        {
          lineId,
          itemId: payload.item.id,
          name: payload.item.name,
          image: payload.item.image,
          category: payload.item.category,
          sizeId: payload.sizeId,
          sizeLabel: payload.sizeLabel,
          basePrice: payload.basePrice,
          flavorId: payload.flavor?.id,
          flavorLabel: payload.flavor?.label,
          flavorPrice: payload.flavor?.priceDelta ?? 0,
          selectedExtras: [],
          quantity: payload.quantity,
        },
      ];
    });

    const variantLabel = payload.flavor
      ? `${payload.sizeLabel}, ${payload.flavor.label}`
      : payload.sizeLabel;

    setPickerItem(null);
    setToast({
      message: `Added ${payload.quantity}× ${payload.item.shortName} (${variantLabel})`,
      undo: () => {
        setCart((prev) =>
          prev
            .map((line) =>
              line.lineId === lineId
                ? { ...line, quantity: line.quantity - payload.quantity }
                : line
            )
            .filter((line) => line.quantity > 0)
        );
        setToast(null);
      },
    });
  };

  const handleUpdateQuantity = (lineId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.lineId === lineId ? { ...line, quantity: line.quantity + delta } : line
        )
        .filter((line) => line.quantity > 0)
    );
  };

  const handleRemoveLine = (lineId: string) => {
    setCart((prev) => prev.filter((line) => line.lineId !== lineId));
  };

  const handleOrderConfirmed = (record: OrderRecord) => {
    setOrderHistory((prev) => [{ ...record, status: record.status ?? 'new' }, ...prev].slice(0, 50));
  };

  // ——— Admin CRUD Handlers ———
  const handleUpdateBranding = (branding: BrandingConfig) => {
    setStoreConfig((prev) => ({ ...prev, branding }));
  };

  const handleUpdateContact = (contact: ContactConfig) => {
    setStoreConfig((prev) => ({ ...prev, contact }));
  };

  const handleUpdateHours = (hours: HoursConfig) => {
    setStoreConfig((prev) => ({ ...prev, hours }));
  };

  const handleUpdatePricing = (pricing: PricingConfig) => {
    setStoreConfig((prev) => ({ ...prev, pricing }));
  };

  const handleUpdateSections = (sections: SectionsConfig) => {
    setStoreConfig((prev) => ({ ...prev, sections }));
  };

  const handleUpdateCategories = (categories: CategoryConfig[]) => {
    setStoreConfig((prev) => ({ ...prev, categories }));
  };

  const handleSaveDish = (dish: MenuItem, isNew: boolean) => {
    setStoreConfig((prev) => {
      if (isNew) {
        let uniqueId = dish.id;
        let counter = 2;
        while (prev.menuItems.some((m) => m.id === uniqueId)) {
          uniqueId = `${dish.id}-${counter++}`;
        }
        return {
          ...prev,
          menuItems: [{ ...dish, id: uniqueId }, ...prev.menuItems],
        };
      }
      return {
        ...prev,
        menuItems: prev.menuItems.map((item) => (item.id === dish.id ? dish : item)),
      };
    });
  };

  const handleImportScannedDishes = (dishes: MenuItem[], newCategoryNames: string[]) => {
    setStoreConfig((prev) => {
      const existingCatLower = new Set(prev.categories.map((c) => c.name.toLowerCase()));
      const existingCatIds = new Set(prev.categories.map((c) => c.id));
      const addedCategories: CategoryConfig[] = [];
      for (const rawName of newCategoryNames) {
        const clean = rawName.trim();
        if (!clean || existingCatLower.has(clean.toLowerCase())) continue;
        existingCatLower.add(clean.toLowerCase());
        let catId = slugifyId(clean);
        let counter = 2;
        while (existingCatIds.has(catId)) {
          catId = `${slugifyId(clean)}-${counter++}`;
        }
        existingCatIds.add(catId);
        addedCategories.push({ id: catId, name: clean, visible: true });
      }

      const existingIds = new Set(prev.menuItems.map((m) => m.id));
      const uniqueDishes = dishes.map((dish) => {
        let uniqueId = dish.id || slugifyId(dish.name);
        let counter = 2;
        while (existingIds.has(uniqueId)) {
          uniqueId = `${dish.id || slugifyId(dish.name)}-${counter++}`;
        }
        existingIds.add(uniqueId);
        return { ...dish, id: uniqueId };
      });

      return {
        ...prev,
        categories: [...prev.categories, ...addedCategories],
        menuItems: [...uniqueDishes, ...prev.menuItems],
      };
    });
  };

  const handleDeleteDish = (dishId: string) => {
    setStoreConfig((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((item) => item.id !== dishId),
    }));
    setFavoriteIds((prev) => prev.filter((id) => id !== dishId));
  };

  const handleDuplicateDish = (dish: MenuItem) => {
    const baseId = slugifyId(`${dish.name}-copy`);
    setStoreConfig((prev) => {
      let uniqueId = baseId;
      let counter = 2;
      while (prev.menuItems.some((m) => m.id === uniqueId)) {
        uniqueId = `${baseId}-${counter++}`;
      }
      const clone: MenuItem = {
        ...dish,
        id: uniqueId,
        name: `${dish.name} (Copy)`,
        shortName: `${dish.shortName} Copy`,
        ingredients: [...dish.ingredients],
        dietaryTags: [...dish.dietaryTags],
        sizes: dish.sizes.map((s) => ({ ...s })),
        flavors: dish.flavors ? dish.flavors.map((f) => ({ ...f })) : undefined,
        extras: dish.extras.map((e) => ({ ...e })),
      };
      return { ...prev, menuItems: [clone, ...prev.menuItems] };
    });
  };

  const handleToggleDishAvailability = (dishId: string) => {
    setStoreConfig((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) =>
        item.id === dishId ? { ...item, available: !item.available } : item
      ),
    }));
  };

  const handleToggleDishFlag = (dishId: string, flag: 'popular' | 'recommended') => {
    setStoreConfig((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) =>
        item.id === dishId ? { ...item, [flag]: !item[flag] } : item
      ),
    }));
  };

  const handleMoveDish = (dishId: string, direction: -1 | 1) => {
    setStoreConfig((prev) => {
      const idx = prev.menuItems.findIndex((item) => item.id === dishId);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.menuItems.length) return prev;
      return {
        ...prev,
        menuItems: reorderArray(prev.menuItems, idx, targetIdx),
      };
    });
  };

  const handleBulkUpdateDishes = (
    ids: string[],
    action:
      | { type: 'availability'; available: boolean }
      | { type: 'category'; category: string }
      | { type: 'price-percent'; percent: number }
      | { type: 'delete' }
  ) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setStoreConfig((prev) => {
      switch (action.type) {
        case 'availability':
          return {
            ...prev,
            menuItems: prev.menuItems.map((item) =>
              idSet.has(item.id) ? { ...item, available: action.available } : item
            ),
          };
        case 'category':
          return {
            ...prev,
            menuItems: prev.menuItems.map((item) =>
              idSet.has(item.id) ? { ...item, category: action.category } : item
            ),
          };
        case 'price-percent':
          return {
            ...prev,
            menuItems: applyBulkPricePercent(prev.menuItems, idSet, action.percent),
          };
        case 'delete':
          return {
            ...prev,
            menuItems: prev.menuItems.filter((item) => !idSet.has(item.id)),
          };
      }
    });
    if (action.type === 'delete') {
      setFavoriteIds((prev) => prev.filter((id) => !idSet.has(id)));
    }
  };

  const handleUpdateOrderStatus = (orderNumber: string, status: OrderStatus) => {
    setOrderHistory((prev) =>
      prev.map((order) =>
        order.orderNumber === orderNumber ? { ...order, status } : order
      )
    );
  };

  const handleDeleteOrder = (orderNumber: string) => {
    setOrderHistory((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
  };

  const handleResetDefaults = () => {
    setStoreConfig(createDefaultStoreConfig());
  };

  const handleNavigateTab = (tab: NavTab) => {
    navigate({ page: tab });
  };

  const activeItem =
    route.page === 'details'
      ? storeConfig.menuItems.find((i) => i.id === route.itemId) ??
        storeConfig.menuItems[0]
      : storeConfig.menuItems[0];

  const editingLine =
    route.page === 'details' && route.editLineId
      ? cart.find((l) => l.lineId === route.editLineId)
      : undefined;

  return (
    <>
      {route.page === 'admin' && (
        <AdminPanelView
          config={storeConfig}
          orders={orderHistory}
          isDark={isDark}
          activeTab={route.adminTab}
          onChangeTab={(adminTab) => navigate({ page: 'admin', adminTab })}
          onToggleTheme={() => setIsDark((d) => !d)}
          onUpdateBranding={handleUpdateBranding}
          onUpdateContact={handleUpdateContact}
          onUpdateHours={handleUpdateHours}
          onUpdatePricing={handleUpdatePricing}
          onUpdateSections={handleUpdateSections}
          onUpdateCategories={handleUpdateCategories}
          onSaveDish={handleSaveDish}
          onImportScannedDishes={handleImportScannedDishes}
          onDeleteDish={handleDeleteDish}
          onDuplicateDish={handleDuplicateDish}
          onToggleDishAvailability={handleToggleDishAvailability}
          onToggleDishFlag={handleToggleDishFlag}
          onMoveDish={handleMoveDish}
          onBulkUpdateDishes={handleBulkUpdateDishes}
          onCreateOrder={handleOrderConfirmed}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onImportConfig={(next) => setStoreConfig(next)}
          onResetDefaults={handleResetDefaults}
          onNotify={(message) => setToast({ message })}
        />
      )}

      {(route.page === 'home' || route.page === 'browse' || route.page === 'saved') && (
        <MainMenuView
          mode={route.page}
          config={storeConfig}
          items={storeConfig.menuItems}
          cart={cart}
          favoriteIds={favoriteIds}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onToggleFavorite={handleToggleFavorite}
          onSelectItem={(itemId) => navigate({ page: 'details', itemId })}
          onQuickAdd={handleOpenVariantPicker}
          onNavigateTab={handleNavigateTab}
        />
      )}

      {route.page === 'kitchen' && (
        <KitchenInfoView
          config={storeConfig}
          savedCount={favoriteIds.length}
          isDark={isDark}
          orderHistory={orderHistory}
          onToggleTheme={() => setIsDark((d) => !d)}
          onBack={() => navigate({ page: 'home' })}
          onNavigateTab={handleNavigateTab}
        />
      )}

      {route.page === 'details' && activeItem && (
        <ProductDetailsView
          config={storeConfig}
          item={activeItem}
          isFavorite={favoriteIds.includes(activeItem.id)}
          editingLine={editingLine}
          onToggleFavorite={handleToggleFavorite}
          onBackToMenu={() =>
            navigate(editingLine ? { page: 'cart' } : { page: 'home' })
          }
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      {route.page === 'cart' && (
        <SelectedItemsView
          config={storeConfig}
          items={cart}
          existingOrders={orderHistory}
          onBackToMenu={() => navigate({ page: 'home' })}
          onEditLine={(line) =>
            navigate({ page: 'details', itemId: line.itemId, editLineId: line.lineId })
          }
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveLine={handleRemoveLine}
          onClearCart={() => setCart([])}
          onOrderConfirmed={handleOrderConfirmed}
        />
      )}

      {route.page !== 'cart' && route.page !== 'admin' && (
        <FloatingCartButton
          count={cartCount}
          onClick={() => navigate({ page: 'cart' })}
        />
      )}

      {pickerItem && (
        <QuickVariantModal
          item={pickerItem}
          currency={storeConfig.pricing.currency}
          onClose={() => setPickerItem(null)}
          onAddToOrder={handleQuickVariantAdd}
          onOpenFullDetails={(itemId) => {
            setPickerItem(null);
            navigate({ page: 'details', itemId });
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] rounded-2xl sm:rounded-full bg-on-surface text-surface px-4 py-2.5 font-label text-[13px] font-medium shadow-lg animate-surface-in flex items-center gap-3 text-center"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={toast.undo}
              className="font-semibold underline underline-offset-2 text-primary-soft hover:opacity-80 cursor-pointer shrink-0"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );
}
