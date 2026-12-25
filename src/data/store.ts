import {
  KITCHEN_INFO,
  MENU_ITEMS,
  MenuItem,
  OrderLineSummary,
  OrderRecord,
  PICKUP_FEE,
  STANDARD_DELIVERY_FEE,
  SizeOption,
} from './menu';

export type LogoStyle = 'flame' | 'utensils' | 'crown' | 'image';

export type PhoneValidationMode =
  | 'international'
  | 'pk'
  | 'us'
  | 'uk'
  | 'ae'
  | 'custom';

export interface BrandingConfig {
  brand: string;
  logoStyle: LogoStyle;
  logoUrl: string;
  halalNote: string;
  heroLine1: string;
  heroLine2Prefix: string;
  heroLine2Highlight: string;
  primaryColor: string;
  defaultTheme: 'light' | 'dark';
  shareDescription: string;
}

export interface ContactConfig {
  whatsappNumber: string;
  displayPhone: string;
  whatsappGreeting: string;
  area: string;
  streetAddress: string;
  cityLine: string;
  googleMapsUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  websiteUrl: string;
  phoneValidationMode: PhoneValidationMode;
  phoneCustomPattern: string;
  phoneExample: string;
}

export interface DaySchedule {
  day: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  label: string;
  enabled: boolean;
  open: string; // HH:MM (24h)
  close: string; // HH:MM (24h)
}

export interface HoursConfig {
  isOpen: boolean;
  scheduleMode: 'manual' | 'weekly';
  weeklySchedule: DaySchedule[];
  holidayOverride: 'none' | 'closed' | 'open';
  holidayNote: string;
  paused: boolean;
  blockCheckoutWhenClosed: boolean;
  closedMessage: string;
  hoursShort: string;
  hoursFull: string;
  prepRange: string;
  deliveryTimeRange: string;
  fulfillmentNote: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  eta?: string;
}

export interface PaymentMethodOption {
  id: string;
  label: string;
  enabled: boolean;
  instructions: string;
}

export interface PromoCode {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  label?: string;
}

export interface PricingConfig {
  currency: string;
  pickupFee: number;
  deliveryFee: number;
  orderPrefix: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  minimumOrderAmount: number;
  freeDeliveryThreshold: number;
  taxPercent: number;
  taxLabel: string;
  taxInclusive: boolean;
  packagingFee: number;
  deliveryZones: DeliveryZone[];
  paymentMethods: PaymentMethodOption[];
  promoCodes: PromoCode[];
}

export interface CustomerUiLabels {
  dealsTitle: string;
  menuItemsTitle: string;
  seeAllLabel: string;
  kitchenInfoLabel: string;
  chooseSizeLabel: string;
  chooseFlavorLabel: string;
  addExtrasLabel: string;
  preferencesLabel: string;
  navHomeLabel: string;
  navMenuLabel: string;
  navSavedLabel: string;
  navKitchenLabel: string;
}

export interface SectionsConfig {
  searchPlaceholder: string;
  showPopularSection: boolean;
  popularTitle: string;
  showRecommendedSection: boolean;
  recommendedTitle: string;
  dealsCategoryName: string;
  dealsPreviewCount: number;
  showBrowseDealsFirst: boolean;
  announcementEnabled: boolean;
  announcementBadge: string;
  announcementText: string;
  labels: CustomerUiLabels;
}

export interface CategoryConfig {
  id: string;
  name: string;
  visible: boolean;
}

export interface StoreConfig {
  version: number;
  branding: BrandingConfig;
  contact: ContactConfig;
  hours: HoursConfig;
  pricing: PricingConfig;
  sections: SectionsConfig;
  categories: CategoryConfig[];
  menuItems: MenuItem[];
}

export interface DishValidationErrors {
  name?: string;
  shortName?: string;
  category?: string;
  prepMinutes?: string;
  description?: string;
  sizes?: string;
  general?: string;
}

export interface BuiltInImageAsset {
  label: string;
  url: string;
  category: string;
}

export const BUILT_IN_IMAGES: BuiltInImageAsset[] = [
  {
    label: 'Double Smash Burger',
    url: '/src/assets/images/burger_double_smash_1798025980698.jpg',
    category: 'Burgers',
  },
  {
    label: 'Nashville Hot Chicken',
    url: '/src/assets/images/burger_nashville_chicken_1798025981114.jpg',
    category: 'Burgers',
  },
  {
    label: 'Truffle Mushroom Melt',
    url: '/src/assets/images/burger_truffle_mushroom_1798025983227.jpg',
    category: 'Burgers',
  },
  {
    label: 'Pepperoni Artisan Pizza',
    url: '/src/assets/images/pizza_pepperoni_preview_1798029545074.jpg',
    category: 'Pizza',
  },
  {
    label: 'Glazed Fiery Wings',
    url: '/src/assets/images/sides_spicy_wings_1798025983754.jpg',
    category: 'Sides',
  },
  {
    label: 'Ember Loaded Fries',
    url: '/src/assets/images/sides_loaded_fries_1798025982094.jpg',
    category: 'Sides',
  },
  {
    label: 'Salted Caramel Shake',
    url: '/src/assets/images/drinks_salted_shake_1798025982503.jpg',
    category: 'Drinks',
  },
  {
    label: 'Solo Smash Deal',
    url: '/src/assets/images/deal_solo_combo_1798029543156.jpg',
    category: 'Deals',
  },
  {
    label: 'Pizza Party Deal',
    url: '/src/assets/images/deal_pizza_party_1798029545795.jpg',
    category: 'Deals',
  },
  {
    label: 'Duo Burger Feast',
    url: '/src/assets/images/deal_duo_burgers_1798029544477.jpg',
    category: 'Deals',
  },
  {
    label: 'Family Sharing Box',
    url: '/src/assets/images/deal_family_box_1798029545073.jpg',
    category: 'Deals',
  },
  {
    label: 'Late Night Snack Deal',
    url: '/src/assets/images/deal_snack_bundle_1798029544324.jpg',
    category: 'Deals',
  },
];

export const BRAND_COLOR_PRESETS = [
  { name: 'Ember Crimson', hex: '#980B0B' },
  { name: 'Charcoal Slate', hex: '#26292E' },
  { name: 'Herb Forest', hex: '#14532D' },
  { name: 'Roasted Espresso', hex: '#5C3A21' },
  { name: 'Saffron Spice', hex: '#B45309' },
  { name: 'Deep Navy', hex: '#1E3A5F' },
];

export const PHONE_VALIDATION_PRESETS: {
  id: PhoneValidationMode;
  label: string;
  example: string;
  description: string;
}[] = [
  {
    id: 'international',
    label: 'International (Flexible)',
    example: '+1 555 123 4567',
    description: 'Accepts any valid phone number with 7–15 digits worldwide.',
  },
  {
    id: 'pk',
    label: 'Pakistan',
    example: '0300 1234567',
    description: 'Accepts +92, 92, or 03xx mobile numbers.',
  },
  {
    id: 'us',
    label: 'US / Canada (+1)',
    example: '+1 (555) 234-5678',
    description: 'Accepts 10-digit North American numbers (optional +1).',
  },
  {
    id: 'uk',
    label: 'United Kingdom (+44)',
    example: '+44 7700 900077',
    description: 'Accepts +44 or 07xx UK mobile numbers.',
  },
  {
    id: 'ae',
    label: 'UAE / GCC (+971)',
    example: '+971 50 123 4567',
    description: 'Accepts +971 or 05x UAE mobile numbers.',
  },
  {
    id: 'custom',
    label: 'Custom Pattern (Regex)',
    example: 'Custom format',
    description: 'Define your own validation pattern and example hint.',
  },
];

export function createDefaultWeeklySchedule(): DaySchedule[] {
  return [
    { day: 1, label: 'Monday', enabled: true, open: '12:30', close: '23:30' },
    { day: 2, label: 'Tuesday', enabled: true, open: '12:30', close: '23:30' },
    { day: 3, label: 'Wednesday', enabled: true, open: '12:30', close: '23:30' },
    { day: 4, label: 'Thursday', enabled: true, open: '12:30', close: '23:30' },
    { day: 5, label: 'Friday', enabled: true, open: '14:00', close: '23:59' },
    { day: 6, label: 'Saturday', enabled: true, open: '12:30', close: '23:59' },
    { day: 0, label: 'Sunday', enabled: true, open: '12:30', close: '23:30' },
  ];
}

export function createDefaultCustomerLabels(): CustomerUiLabels {
  return {
    dealsTitle: 'Top Deals',
    menuItemsTitle: 'Menu Items',
    seeAllLabel: 'See All',
    kitchenInfoLabel: 'Kitchen Info',
    chooseSizeLabel: 'Choose Size',
    chooseFlavorLabel: 'Choose Flavor',
    addExtrasLabel: 'Add Extras',
    preferencesLabel: 'Preferences',
    navHomeLabel: 'Home',
    navMenuLabel: 'Menu',
    navSavedLabel: 'Saved',
    navKitchenLabel: 'Kitchen',
  };
}

export function createDefaultPaymentMethods(): PaymentMethodOption[] {
  return [
    {
      id: 'cod',
      label: 'Cash on Delivery / Pickup',
      enabled: true,
      instructions: 'Pay with cash when picking up or upon delivery.',
    },
    {
      id: 'bank-transfer',
      label: 'Online Bank Transfer',
      enabled: false,
      instructions: 'Share payment screenshot on WhatsApp after transferring.',
    },
    {
      id: 'jazzcash-easypaisa',
      label: 'JazzCash / EasyPaisa',
      enabled: false,
      instructions: 'Send payment screenshot with your order number on WhatsApp.',
    },
    {
      id: 'card',
      label: 'Card on Delivery',
      enabled: false,
      instructions: 'Let us know in notes so our rider brings the card machine.',
    },
  ];
}

export function createDefaultStoreConfig(): StoreConfig {
  return {
    version: 2,
    branding: {
      brand: KITCHEN_INFO.brand,
      logoStyle: 'flame',
      logoUrl: '',
      halalNote: KITCHEN_INFO.halalNote,
      heroLine1: 'Choose',
      heroLine2Prefix: 'Your Favorite',
      heroLine2Highlight: 'Food',
      primaryColor: '#980B0B',
      defaultTheme: 'light',
      shareDescription:
        'Gourmet smash burgers, crispy sides, and handcrafted shakes. Customize your order for pickup or delivery.',
    },
    contact: {
      whatsappNumber: KITCHEN_INFO.whatsappNumber,
      displayPhone: KITCHEN_INFO.displayPhone,
      whatsappGreeting: `Hi ${KITCHEN_INFO.brand}! I have a question about the menu.`,
      area: KITCHEN_INFO.area,
      streetAddress: KITCHEN_INFO.streetAddress,
      cityLine: KITCHEN_INFO.cityLine,
      googleMapsUrl: '',
      instagramUrl: '',
      facebookUrl: '',
      tiktokUrl: '',
      websiteUrl: '',
      phoneValidationMode: 'international',
      phoneCustomPattern: '',
      phoneExample: '+1 555 123 4567',
    },
    hours: {
      isOpen: KITCHEN_INFO.isOpen,
      scheduleMode: 'manual',
      weeklySchedule: createDefaultWeeklySchedule(),
      holidayOverride: 'none',
      holidayNote: '',
      paused: false,
      blockCheckoutWhenClosed: true,
      closedMessage: 'We are currently closed. Please check our opening hours and order soon.',
      hoursShort: KITCHEN_INFO.hoursShort,
      hoursFull: KITCHEN_INFO.hoursFull,
      prepRange: KITCHEN_INFO.prepRange,
      deliveryTimeRange: '30–45 min delivery',
      fulfillmentNote: KITCHEN_INFO.fulfillmentNote,
    },
    pricing: {
      currency: 'PKR',
      pickupFee: PICKUP_FEE,
      deliveryFee: STANDARD_DELIVERY_FEE,
      orderPrefix: 'EB',
      pickupEnabled: true,
      deliveryEnabled: true,
      minimumOrderAmount: 0,
      freeDeliveryThreshold: 0,
      taxPercent: 0,
      taxLabel: 'GST / Tax',
      taxInclusive: false,
      packagingFee: 0,
      deliveryZones: [],
      paymentMethods: createDefaultPaymentMethods(),
      promoCodes: [],
    },
    sections: {
      searchPlaceholder: 'Search burgers, pizza, deals...',
      showPopularSection: true,
      popularTitle: 'Popular Food',
      showRecommendedSection: true,
      recommendedTitle: 'Recommended',
      dealsCategoryName: 'Deals',
      dealsPreviewCount: 4,
      showBrowseDealsFirst: true,
      announcementEnabled: false,
      announcementBadge: 'Special',
      announcementText: '',
      labels: createDefaultCustomerLabels(),
    },
    categories: [
      { id: 'deals', name: 'Deals', visible: true },
      { id: 'burgers', name: 'Burgers', visible: true },
      { id: 'pizza', name: 'Pizza', visible: true },
      { id: 'sides', name: 'Sides', visible: true },
      { id: 'drinks', name: 'Drinks', visible: true },
    ],
    menuItems: MENU_ITEMS.map((item) => ({
      ...item,
      ingredients: [...item.ingredients],
      dietaryTags: [...item.dietaryTags],
      sizes: item.sizes.map((s) => ({ ...s })),
      flavors: item.flavors ? item.flavors.map((f) => ({ ...f })) : undefined,
      extras: item.extras.map((e) => ({ ...e })),
    })),
  };
}

export function formatMoney(amount: number, currency = 'PKR'): string {
  const safeCurrency = currency.trim() || 'PKR';
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safeCurrency} ${safeAmount.toLocaleString()}`;
}

export function sanitizeWhatsappNumber(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function buildWhatsappUrl(number: string, message: string): string {
  const cleaned = sanitizeWhatsappNumber(number);
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function slugifyId(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

export function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function generateSafeOrderNumber(prefix: string, existingOrders: OrderRecord[]): string {
  const cleanPrefix = (prefix || 'EB').trim().toUpperCase();
  const used = new Set(existingOrders.map((o) => o.orderNumber));
  let maxSeq = 1000;
  for (const order of existingOrders) {
    const match = order.orderNumber.match(/-(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxSeq && n < 1000000) {
        maxSeq = n;
      }
    }
  }
  let candidate = `${cleanPrefix}-${maxSeq + 1}`;
  let attempts = 0;
  while (used.has(candidate) && attempts < 100) {
    attempts += 1;
    candidate = `${cleanPrefix}-${maxSeq + 1 + attempts}`;
  }
  return candidate;
}

// ——— Flexible Phone Validation ———
export interface PhoneValidationResult {
  valid: boolean;
  error?: string;
  example: string;
}

export function validateCustomerPhone(
  raw: string,
  contact: Pick<ContactConfig, 'phoneValidationMode' | 'phoneCustomPattern' | 'phoneExample'>
): PhoneValidationResult {
  const value = raw.trim();
  const mode = contact.phoneValidationMode || 'international';
  const preset = PHONE_VALIDATION_PRESETS.find((p) => p.id === mode);
  const example =
    contact.phoneExample?.trim() || preset?.example || '+1 555 123 4567';

  if (!value) {
    return {
      valid: false,
      error: `Please enter your phone number (e.g. ${example}).`,
      example,
    };
  }

  const digits = value.replace(/[^\d]/g, '');

  switch (mode) {
    case 'pk': {
      const ok = /^(\+92|92|0)?3\d{2}[\s-]?\d{7}$/.test(value);
      return ok
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid Pakistan mobile number (e.g. ${contact.phoneExample?.trim() || '0300 1234567'}).`,
            example: contact.phoneExample?.trim() || '0300 1234567',
          };
    }
    case 'us': {
      const ok = /^\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test(value);
      return ok
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid US/Canada number (e.g. ${contact.phoneExample?.trim() || '+1 (555) 234-5678'}).`,
            example: contact.phoneExample?.trim() || '+1 (555) 234-5678',
          };
    }
    case 'uk': {
      const ok = /^(\+44|44|0)[\s.-]?7\d{3}[\s.-]?\d{6}$/.test(value.replace(/[()]/g, ''));
      return ok
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid UK mobile number (e.g. ${contact.phoneExample?.trim() || '+44 7700 900077'}).`,
            example: contact.phoneExample?.trim() || '+44 7700 900077',
          };
    }
    case 'ae': {
      const ok = /^(\+971|971|0)?[\s.-]?5\d[\s.-]?\d{3}[\s.-]?\d{4}$/.test(value);
      return ok
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid UAE mobile number (e.g. ${contact.phoneExample?.trim() || '+971 50 123 4567'}).`,
            example: contact.phoneExample?.trim() || '+971 50 123 4567',
          };
    }
    case 'custom': {
      const pattern = contact.phoneCustomPattern?.trim();
      if (pattern) {
        try {
          const rx = new RegExp(pattern);
          if (rx.test(value)) return { valid: true, example };
          return {
            valid: false,
            error: `Enter a valid phone number (e.g. ${example}).`,
            example,
          };
        } catch {
          // If custom regex is malformed, fall through to flexible digit check
        }
      }
      const fallbackOk = /^[+\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
      return fallbackOk
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid phone number with 7–15 digits (e.g. ${example}).`,
            example,
          };
    }
    case 'international':
    default: {
      const ok = /^[+\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
      return ok
        ? { valid: true, example }
        : {
            valid: false,
            error: `Enter a valid phone number with 7–15 digits (e.g. ${example}).`,
            example,
          };
    }
  }
}

// ——— Store Availability & Weekly Schedule ———
export interface StoreAvailability {
  isOpen: boolean;
  isPaused: boolean;
  canOrder: boolean;
  statusLabel: string;
  reason: 'open' | 'paused' | 'holiday-closed' | 'holiday-open' | 'schedule-closed' | 'manual-closed';
  bannerMessage: string;
}

function parseTimeToMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function formatScheduleTime(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getStoreAvailability(hours: HoursConfig, now: Date = new Date()): StoreAvailability {
  const defaultClosedMsg =
    hours.closedMessage?.trim() || 'We are currently closed. Please check our opening hours.';

  if (hours.paused) {
    return {
      isOpen: false,
      isPaused: true,
      canOrder: !hours.blockCheckoutWhenClosed,
      statusLabel: 'Paused',
      reason: 'paused',
      bannerMessage:
        hours.closedMessage?.trim() || 'Ordering is temporarily paused during a rush. Back shortly!',
    };
  }

  if (hours.holidayOverride === 'closed') {
    return {
      isOpen: false,
      isPaused: false,
      canOrder: !hours.blockCheckoutWhenClosed,
      statusLabel: 'Closed',
      reason: 'holiday-closed',
      bannerMessage: hours.holidayNote?.trim() || defaultClosedMsg,
    };
  }

  if (hours.holidayOverride === 'open') {
    return {
      isOpen: true,
      isPaused: false,
      canOrder: true,
      statusLabel: 'Open',
      reason: 'holiday-open',
      bannerMessage: hours.holidayNote?.trim() || '',
    };
  }

  if (hours.scheduleMode === 'weekly' && Array.isArray(hours.weeklySchedule) && hours.weeklySchedule.length > 0) {
    const dayIndex = now.getDay();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const todayRule = hours.weeklySchedule.find((d) => d.day === dayIndex);

    // Check if yesterday had an overnight schedule carrying into early morning today
    const prevDayIndex = (dayIndex + 6) % 7;
    const prevRule = hours.weeklySchedule.find((d) => d.day === prevDayIndex);
    if (prevRule?.enabled) {
      const prevOpen = parseTimeToMinutes(prevRule.open);
      const prevClose = parseTimeToMinutes(prevRule.close);
      if (prevOpen !== null && prevClose !== null && prevClose < prevOpen && nowMins < prevClose) {
        return {
          isOpen: true,
          isPaused: false,
          canOrder: true,
          statusLabel: 'Open',
          reason: 'open',
          bannerMessage: '',
        };
      }
    }

    if (!todayRule || !todayRule.enabled) {
      return {
        isOpen: false,
        isPaused: false,
        canOrder: !hours.blockCheckoutWhenClosed,
        statusLabel: 'Closed',
        reason: 'schedule-closed',
        bannerMessage: defaultClosedMsg,
      };
    }

    const openMins = parseTimeToMinutes(todayRule.open);
    const closeMins = parseTimeToMinutes(todayRule.close);
    if (openMins !== null && closeMins !== null) {
      const withinHours =
        closeMins >= openMins
          ? nowMins >= openMins && nowMins <= closeMins
          : nowMins >= openMins; // overnight opens today
      if (withinHours) {
        return {
          isOpen: true,
          isPaused: false,
          canOrder: true,
          statusLabel: 'Open',
          reason: 'open',
          bannerMessage: '',
        };
      }
      return {
        isOpen: false,
        isPaused: false,
        canOrder: !hours.blockCheckoutWhenClosed,
        statusLabel: 'Closed',
        reason: 'schedule-closed',
        bannerMessage:
          hours.closedMessage?.trim() ||
          `We are closed right now. Today's hours: ${formatScheduleTime(todayRule.open)} – ${formatScheduleTime(todayRule.close)}.`,
      };
    }
  }

  if (!hours.isOpen) {
    return {
      isOpen: false,
      isPaused: false,
      canOrder: !hours.blockCheckoutWhenClosed,
      statusLabel: 'Closed',
      reason: 'manual-closed',
      bannerMessage: defaultClosedMsg,
    };
  }

  return {
    isOpen: true,
    isPaused: false,
    canOrder: true,
    statusLabel: 'Open',
    reason: 'open',
    bannerMessage: '',
  };
}

// ——— Sale / Discount Helpers ———
export function getSizeDiscountPercent(size: SizeOption): number {
  if (
    !size.compareAtPrice ||
    !Number.isFinite(size.compareAtPrice) ||
    size.compareAtPrice <= size.price ||
    size.price < 0
  ) {
    return 0;
  }
  return Math.round(((size.compareAtPrice - size.price) / size.compareAtPrice) * 100);
}

export function getStartingSize(item: MenuItem): SizeOption | undefined {
  if (!item.sizes || item.sizes.length === 0) return undefined;
  return item.sizes.reduce((min, curr) => (curr.price < min.price ? curr : min), item.sizes[0]);
}

// ——— Checkout Totals (Zones, Free Delivery, Min Order, Promo, Tax, Packaging) ———
export interface CheckoutCalculation {
  subtotal: number;
  discountAmount: number;
  appliedPromo: PromoCode | null;
  promoError?: string;
  discountedSubtotal: number;
  serviceFee: number;
  freeDeliveryApplied: boolean;
  freeDeliveryRemaining: number;
  packagingFee: number;
  taxAmount: number;
  taxIncludedAmount: number;
  total: number;
  belowMinOrder: boolean;
  minOrderShortfall: number;
}

export function computeCheckoutTotals(params: {
  subtotal: number;
  fulfillment: 'pickup' | 'delivery';
  pricing: PricingConfig;
  deliveryZoneId?: string;
  promoCodeInput?: string;
  itemCount: number;
}): CheckoutCalculation {
  const { subtotal, fulfillment, pricing, deliveryZoneId, promoCodeInput, itemCount } = params;
  const safeSubtotal = Math.max(0, Number.isFinite(subtotal) ? subtotal : 0);

  if (itemCount === 0 || safeSubtotal === 0) {
    return {
      subtotal: 0,
      discountAmount: 0,
      appliedPromo: null,
      discountedSubtotal: 0,
      serviceFee: 0,
      freeDeliveryApplied: false,
      freeDeliveryRemaining: pricing.freeDeliveryThreshold || 0,
      packagingFee: 0,
      taxAmount: 0,
      taxIncludedAmount: 0,
      total: 0,
      belowMinOrder: false,
      minOrderShortfall: 0,
    };
  }

  // Promo evaluation
  let appliedPromo: PromoCode | null = null;
  let promoError: string | undefined;
  let discountAmount = 0;

  const trimmedCode = (promoCodeInput ?? '').trim().toUpperCase();
  if (trimmedCode) {
    const found = (pricing.promoCodes ?? []).find(
      (p) => p.code.trim().toUpperCase() === trimmedCode
    );
    if (!found) {
      promoError = `Promo code "${trimmedCode}" was not found.`;
    } else if (!found.active) {
      promoError = `Promo code "${trimmedCode}" is not active.`;
    } else if (found.minOrder > 0 && safeSubtotal < found.minOrder) {
      promoError = `Add ${formatMoney(found.minOrder - safeSubtotal, pricing.currency)} more to use ${found.code}.`;
    } else {
      appliedPromo = found;
      if (found.type === 'percent') {
        const clampedPct = Math.max(0, Math.min(100, found.value));
        discountAmount = Math.round((safeSubtotal * clampedPct) / 100);
      } else {
        discountAmount = Math.min(safeSubtotal, Math.max(0, Math.round(found.value)));
      }
    }
  }

  const discountedSubtotal = Math.max(0, safeSubtotal - discountAmount);

  // Delivery zone fee & free delivery threshold
  let baseFee = fulfillment === 'pickup' ? pricing.pickupFee : pricing.deliveryFee;
  if (fulfillment === 'delivery' && deliveryZoneId && pricing.deliveryZones?.length > 0) {
    const zone = pricing.deliveryZones.find((z) => z.id === deliveryZoneId);
    if (zone && Number.isFinite(zone.fee) && zone.fee >= 0) {
      baseFee = zone.fee;
    }
  }

  const threshold = Math.max(0, pricing.freeDeliveryThreshold || 0);
  const freeDeliveryApplied =
    fulfillment === 'delivery' && threshold > 0 && discountedSubtotal >= threshold && baseFee > 0;
  const freeDeliveryRemaining =
    fulfillment === 'delivery' && threshold > 0 && discountedSubtotal < threshold
      ? threshold - discountedSubtotal
      : 0;
  const serviceFee = freeDeliveryApplied ? 0 : Math.max(0, Math.round(baseFee));

  // Packaging / service charge
  const packagingFee = Math.max(0, Math.round(pricing.packagingFee || 0));

  // Tax calculation
  const taxRate = Math.max(0, Math.min(100, Number(pricing.taxPercent) || 0));
  let taxAmount = 0;
  let taxIncludedAmount = 0;
  if (taxRate > 0) {
    if (pricing.taxInclusive) {
      taxIncludedAmount = Math.round(discountedSubtotal - discountedSubtotal / (1 + taxRate / 100));
    } else {
      taxAmount = Math.round((discountedSubtotal * taxRate) / 100);
    }
  }

  const total = Math.max(0, Math.round(discountedSubtotal + serviceFee + packagingFee + taxAmount));

  const minOrder = Math.max(0, pricing.minimumOrderAmount || 0);
  const belowMinOrder = minOrder > 0 && safeSubtotal < minOrder;
  const minOrderShortfall = belowMinOrder ? minOrder - safeSubtotal : 0;

  return {
    subtotal: Math.round(safeSubtotal),
    discountAmount,
    appliedPromo,
    promoError,
    discountedSubtotal,
    serviceFee,
    freeDeliveryApplied,
    freeDeliveryRemaining,
    packagingFee,
    taxAmount,
    taxIncludedAmount,
    total,
    belowMinOrder,
    minOrderShortfall,
  };
}

// ——— Bulk Menu Transformations ———
export function applyBulkPricePercent(
  items: MenuItem[],
  selectedIds: Set<string>,
  percentDelta: number
): MenuItem[] {
  if (selectedIds.size === 0 || !Number.isFinite(percentDelta) || percentDelta === 0) {
    return items;
  }
  const factor = Math.max(0.05, 1 + percentDelta / 100);
  return items.map((item) => {
    if (!selectedIds.has(item.id)) return item;
    return {
      ...item,
      sizes: item.sizes.map((s) => ({
        ...s,
        price: Math.max(0, Math.round((s.price * factor) / 5) * 5),
        compareAtPrice: s.compareAtPrice
          ? Math.max(0, Math.round((s.compareAtPrice * factor) / 5) * 5)
          : undefined,
      })),
    };
  });
}

// ——— Sales Report Aggregation & CSV Export ———
export interface TopDishStat {
  name: string;
  category: string;
  quantity: number;
  revenue: number;
}

export interface CategorySalesStat {
  category: string;
  quantity: number;
  revenue: number;
}

export interface DailySalesStat {
  dateKey: string;
  label: string;
  orders: number;
  revenue: number;
}

export interface SalesReport {
  totalOrders: number;
  cancelledOrders: number;
  grossRevenue: number;
  avgOrderValue: number;
  pickupOrders: number;
  deliveryOrders: number;
  totalDiscounts: number;
  totalTax: number;
  topDishes: TopDishStat[];
  byCategory: CategorySalesStat[];
  byDay: DailySalesStat[];
  hasStructuredItems: boolean;
}

export function computeSalesReport(
  orders: OrderRecord[],
  menuItems: MenuItem[] = []
): SalesReport {
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const cancelledOrders = orders.length - activeOrders.length;
  const grossRevenue = activeOrders.reduce(
    (sum, o) => sum + (Number.isFinite(o.total) ? o.total : 0),
    0
  );
  const avgOrderValue = activeOrders.length > 0 ? Math.round(grossRevenue / activeOrders.length) : 0;
  const pickupOrders = activeOrders.filter((o) => o.fulfillment === 'pickup').length;
  const deliveryOrders = activeOrders.filter((o) => o.fulfillment === 'delivery').length;
  const totalDiscounts = activeOrders.reduce((sum, o) => sum + (o.discountAmount ?? 0), 0);
  const totalTax = activeOrders.reduce((sum, o) => sum + (o.taxAmount ?? 0), 0);

  const categoryByItemName = new Map<string, string>();
  const categoryByItemId = new Map<string, string>();
  for (const m of menuItems) {
    categoryByItemId.set(m.id, m.category);
    categoryByItemName.set(m.name.toLowerCase(), m.category);
  }

  const dishMap = new Map<string, TopDishStat>();
  const catMap = new Map<string, CategorySalesStat>();
  const dayMap = new Map<string, DailySalesStat>();
  let hasStructuredItems = false;

  for (const order of activeOrders) {
    // Day bucket
    const dateKey = order.createdAtIso
      ? order.createdAtIso.slice(0, 10)
      : order.createdAt.split(',')[0] || 'Today';
    const dayLabel = order.createdAtIso
      ? new Date(order.createdAtIso).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })
      : dateKey;
    const dayStat = dayMap.get(dateKey) ?? { dateKey, label: dayLabel, orders: 0, revenue: 0 };
    dayStat.orders += 1;
    dayStat.revenue += order.total;
    dayMap.set(dateKey, dayStat);

    if (Array.isArray(order.items) && order.items.length > 0) {
      hasStructuredItems = true;
      for (const line of order.items) {
        const lineRev = line.unitPrice * line.quantity;
        const resolvedCategory =
          line.category ||
          (line.itemId ? categoryByItemId.get(line.itemId) : undefined) ||
          categoryByItemName.get(line.name.toLowerCase()) ||
          'Other';

        const dishKey = line.name.toLowerCase();
        const dStat = dishMap.get(dishKey) ?? {
          name: line.name,
          category: resolvedCategory,
          quantity: 0,
          revenue: 0,
        };
        dStat.quantity += line.quantity;
        dStat.revenue += lineRev;
        dishMap.set(dishKey, dStat);

        const cStat = catMap.get(resolvedCategory) ?? {
          category: resolvedCategory,
          quantity: 0,
          revenue: 0,
        };
        cStat.quantity += line.quantity;
        cStat.revenue += lineRev;
        catMap.set(resolvedCategory, cStat);
      }
    }
  }

  return {
    totalOrders: activeOrders.length,
    cancelledOrders,
    grossRevenue,
    avgOrderValue,
    pickupOrders,
    deliveryOrders,
    totalDiscounts,
    totalTax,
    topDishes: Array.from(dishMap.values()).sort((a, b) => b.revenue - a.revenue),
    byCategory: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
    byDay: Array.from(dayMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    hasStructuredItems,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrdersCsv(orders: OrderRecord[], currency: string): string {
  const headers = [
    'Order Number',
    'Date',
    'Status',
    'Customer',
    'Phone',
    'Fulfillment',
    'Delivery Zone',
    'Payment Method',
    'Promo Code',
    `Subtotal (${currency})`,
    `Discount (${currency})`,
    `Fee (${currency})`,
    `Packaging (${currency})`,
    `Tax (${currency})`,
    `Total (${currency})`,
    'Items',
  ];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt,
    o.status ?? 'new',
    o.customerName,
    o.phone,
    o.fulfillment,
    o.deliveryZone ?? '',
    o.paymentMethod ?? '',
    o.promoCode ?? '',
    o.subtotal,
    o.discountAmount ?? 0,
    o.serviceFee,
    o.packagingFee ?? 0,
    o.taxAmount ?? 0,
    o.total,
    (o.items ?? []).map((i) => `${i.quantity}x ${i.name} (${i.sizeLabel})`).join('; '),
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

// ——— Theme & Favicon Helpers ———
function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export interface DerivedBrandPalette {
  lightPrimary: string;
  lightContainer: string;
  lightSoft: string;
  lightOnSoft: string;
  darkPrimary: string;
  darkContainer: string;
  darkSoft: string;
  darkOnSoft: string;
  heroCenterBright: string;
  heroCenterDeep: string;
  heroEdgeDark: string;
}

export function deriveThemePalette(hex: string): DerivedBrandPalette {
  const rgb = hexToRgb(hex) ?? { r: 152, g: 11, b: 11 };
  const lightContainer = rgbToHex(rgb.r * 0.72, rgb.g * 0.72, rgb.b * 0.72);
  const lightSoft = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.9,
    rgb.g + (255 - rgb.g) * 0.9,
    rgb.b + (255 - rgb.b) * 0.9
  );
  const darkPrimary = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.22,
    rgb.g + (255 - rgb.g) * 0.22,
    rgb.b + (255 - rgb.b) * 0.22
  );
  const darkSoft = rgbToHex(rgb.r * 0.34, rgb.g * 0.34, rgb.b * 0.34);
  const darkOnSoft = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.78,
    rgb.g + (255 - rgb.g) * 0.78,
    rgb.b + (255 - rgb.b) * 0.78
  );
  const heroCenterBright = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.14,
    rgb.g + (255 - rgb.g) * 0.14,
    rgb.b + (255 - rgb.b) * 0.14
  );
  const heroCenterDeep = rgbToHex(rgb.r * 0.78, rgb.g * 0.78, rgb.b * 0.78);
  const heroEdgeDark = rgbToHex(rgb.r * 0.56, rgb.g * 0.56, rgb.b * 0.56);

  return {
    lightPrimary: rgbToHex(rgb.r, rgb.g, rgb.b),
    lightContainer,
    lightSoft,
    lightOnSoft: lightContainer,
    darkPrimary,
    darkContainer: rgbToHex(rgb.r, rgb.g, rgb.b),
    darkSoft,
    darkOnSoft,
    heroCenterBright,
    heroCenterDeep,
    heroEdgeDark,
  };
}

export function generateFaviconDataUrl(brand: string, primaryColor: string): string {
  const initial = (brand.trim().charAt(0) || 'R').toUpperCase();
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(primaryColor.trim())
    ? primaryColor.trim()
    : '#980B0B';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${safeColor}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="700">${initial.replace(/[<>&"']/g, '')}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// ——— Validators & Dashboard Stats ———
export function validateDishInput(dish: MenuItem): DishValidationErrors {
  const errors: DishValidationErrors = {};
  if (!dish.name.trim()) {
    errors.name = 'Dish name is required.';
  }
  if (!dish.shortName.trim()) {
    errors.shortName = 'Short card title is required.';
  }
  if (!dish.category.trim()) {
    errors.category = 'Select a category.';
  }
  if (!dish.prepMinutes.trim()) {
    errors.prepMinutes = 'Prep time is required (e.g. 15 min).';
  }
  if (dish.description.trim().length < 10) {
    errors.description = 'Add a short description (at least 10 characters).';
  }
  if (!dish.sizes || dish.sizes.length === 0) {
    errors.sizes = 'Add at least one size and price option.';
  } else if (dish.sizes.some((s) => !s.label.trim() || !Number.isFinite(s.price) || s.price < 0)) {
    errors.sizes = 'Every size needs a label and a non-negative price.';
  }
  return errors;
}

export function validateStoreConfig(raw: unknown): {
  valid: boolean;
  config?: StoreConfig;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Configuration must be a JSON object.' };
  }
  const obj = raw as Partial<StoreConfig>;
  if (!obj.branding || !obj.branding.brand || typeof obj.branding.brand !== 'string') {
    return { valid: false, error: 'Missing branding.brand field.' };
  }
  if (!obj.contact || typeof obj.contact.whatsappNumber !== 'string') {
    return { valid: false, error: 'Missing contact.whatsappNumber field.' };
  }
  if (!obj.pricing || !Number.isFinite(obj.pricing.pickupFee) || !Number.isFinite(obj.pricing.deliveryFee)) {
    return { valid: false, error: 'Missing valid pricing fees.' };
  }
  if (!Array.isArray(obj.categories) || obj.categories.length === 0) {
    return { valid: false, error: 'Categories list must contain at least one entry.' };
  }
  if (!Array.isArray(obj.menuItems)) {
    return { valid: false, error: 'menuItems must be an array.' };
  }

  const defaults = createDefaultStoreConfig();
  return {
    valid: true,
    config: {
      version: 2,
      branding: { ...defaults.branding, ...obj.branding },
      contact: { ...defaults.contact, ...obj.contact },
      hours: {
        ...defaults.hours,
        ...(obj.hours ?? {}),
        weeklySchedule:
          Array.isArray(obj.hours?.weeklySchedule) && obj.hours.weeklySchedule.length === 7
            ? obj.hours.weeklySchedule
            : defaults.hours.weeklySchedule,
      },
      pricing: {
        ...defaults.pricing,
        ...obj.pricing,
        deliveryZones: Array.isArray(obj.pricing.deliveryZones)
          ? obj.pricing.deliveryZones
          : defaults.pricing.deliveryZones,
        paymentMethods:
          Array.isArray(obj.pricing.paymentMethods) && obj.pricing.paymentMethods.length > 0
            ? obj.pricing.paymentMethods
            : defaults.pricing.paymentMethods,
        promoCodes: Array.isArray(obj.pricing.promoCodes)
          ? obj.pricing.promoCodes
          : defaults.pricing.promoCodes,
      },
      sections: {
        ...defaults.sections,
        ...(obj.sections ?? {}),
        labels: {
          ...defaults.sections.labels,
          ...(obj.sections?.labels ?? {}),
        },
      },
      categories: obj.categories.map((c) => ({
        id: String(c.id || slugifyId(c.name || 'category')),
        name: String(c.name || 'Category'),
        visible: c.visible !== false,
      })),
      menuItems: obj.menuItems.map((item) => ({
        ...item,
        available: item.available !== false,
        ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
        dietaryTags: Array.isArray(item.dietaryTags) ? item.dietaryTags : [],
        sizes: Array.isArray(item.sizes) ? item.sizes : [],
        extras: Array.isArray(item.extras) ? item.extras : [],
      })),
    },
  };
}

export interface DashboardStats {
  totalDishes: number;
  inStockDishes: number;
  soldOutDishes: number;
  popularDishes: number;
  recommendedDishes: number;
  activeCategories: number;
  totalOrders: number;
  openOrders: number;
  orderValueTotal: number;
}

export function computeDashboardStats(
  config: StoreConfig,
  orders: OrderRecord[]
): DashboardStats {
  const totalDishes = config.menuItems.length;
  const inStockDishes = config.menuItems.filter((i) => i.available).length;
  const soldOutDishes = totalDishes - inStockDishes;
  const popularDishes = config.menuItems.filter((i) => i.popular).length;
  const recommendedDishes = config.menuItems.filter((i) => i.recommended).length;
  const activeCategories = config.categories.filter((c) => c.visible).length;
  const totalOrders = orders.length;
  const openOrders = orders.filter(
    (o) => !o.status || o.status === 'new' || o.status === 'preparing' || o.status === 'ready'
  ).length;
  const orderValueTotal = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number.isFinite(o.total) ? o.total : 0), 0);

  return {
    totalDishes,
    inStockDishes,
    soldOutDishes,
    popularDishes,
    recommendedDishes,
    activeCategories,
    totalOrders,
    openOrders,
    orderValueTotal,
  };
}

export interface ManualOrderLine {
  itemId?: string;
  category?: string;
  name: string;
  sizeLabel: string;
  unitPrice: number;
  quantity: number;
}

export function buildManualOrderRecord(params: {
  config: StoreConfig;
  customerName: string;
  phone: string;
  fulfillment: 'pickup' | 'delivery';
  address: string;
  deliveryZoneId?: string;
  paymentMethodLabel?: string;
  promoCode?: string;
  notes: string;
  lines: ManualOrderLine[];
  existingCount: number;
  existingOrders?: OrderRecord[];
  now?: Date;
}): OrderRecord {
  const {
    config,
    customerName,
    phone,
    fulfillment,
    address,
    deliveryZoneId,
    paymentMethodLabel,
    promoCode,
    notes,
    lines,
    existingCount,
    existingOrders,
  } = params;
  const now = params.now ?? new Date();
  const prefix = (config.pricing.orderPrefix || 'EB').trim().toUpperCase();
  const orderNumber = existingOrders
    ? generateSafeOrderNumber(prefix, existingOrders)
    : `${prefix}-${1001 + existingCount}`;

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const calc = computeCheckoutTotals({
    subtotal,
    fulfillment,
    pricing: config.pricing,
    deliveryZoneId,
    promoCodeInput: promoCode,
    itemCount,
  });
  const zoneName =
    fulfillment === 'delivery' && deliveryZoneId
      ? config.pricing.deliveryZones.find((z) => z.id === deliveryZoneId)?.name
      : undefined;
  const resolvedPayment =
    paymentMethodLabel ||
    config.pricing.paymentMethods.find((p) => p.enabled)?.label ||
    'Cash on Delivery';

  const currency = config.pricing.currency;
  const createdAt = now.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const itemLines = lines
    .map(
      (l) =>
        `• ${l.quantity}× ${l.name} (${l.sizeLabel}) — ${formatMoney(l.unitPrice * l.quantity, currency)}`
    )
    .join('\n');

  const whatsappMessage = [
    `*New Order ${orderNumber}* — ${config.branding.brand}`,
    `Mode: ${fulfillment === 'pickup' ? 'Counter Pickup' : zoneName ? `Delivery (${zoneName})` : 'Delivery'}`,
    `Payment: ${resolvedPayment}`,
    `Customer: ${customerName.trim()}`,
    `Phone: ${phone.trim()}`,
    fulfillment === 'delivery' && address.trim() ? `Address: ${address.trim()}` : '',
    '',
    itemLines,
    '',
    `Subtotal: ${formatMoney(calc.subtotal, currency)}`,
    calc.discountAmount > 0 && calc.appliedPromo
      ? `Promo (${calc.appliedPromo.code}): -${formatMoney(calc.discountAmount, currency)}`
      : '',
    `${fulfillment === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}: ${
      calc.freeDeliveryApplied ? 'Free' : formatMoney(calc.serviceFee, currency)
    }`,
    calc.packagingFee > 0 ? `Packaging: ${formatMoney(calc.packagingFee, currency)}` : '',
    calc.taxAmount > 0
      ? `${config.pricing.taxLabel || 'Tax'} (${config.pricing.taxPercent}%): ${formatMoney(calc.taxAmount, currency)}`
      : '',
    `*Total: ${formatMoney(calc.total, currency)}*`,
    notes.trim() ? `\nNotes: ${notes.trim()}` : '',
  ]
    .filter((line) => line !== '')
    .join('\n')
    .trim();

  const items: OrderLineSummary[] = lines.map((l) => ({
    itemId: l.itemId,
    category: l.category,
    name: l.name,
    sizeLabel: l.sizeLabel,
    unitPrice: l.unitPrice,
    quantity: l.quantity,
  }));

  return {
    orderNumber,
    createdAt,
    createdAtIso: now.toISOString(),
    fulfillment,
    customerName: customerName.trim(),
    phone: phone.trim(),
    address: fulfillment === 'delivery' ? address.trim() : '',
    deliveryZone: zoneName,
    notes: notes.trim(),
    paymentMethod: resolvedPayment,
    promoCode: calc.appliedPromo?.code,
    discountAmount: calc.discountAmount,
    packagingFee: calc.packagingFee,
    taxAmount: calc.taxAmount + calc.taxIncludedAmount,
    subtotal: calc.subtotal,
    serviceFee: calc.serviceFee,
    total: calc.total,
    itemCount,
    items,
    whatsappMessage,
    status: 'new',
  };
}
