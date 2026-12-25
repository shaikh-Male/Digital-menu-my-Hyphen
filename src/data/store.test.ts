import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBulkPricePercent,
  buildManualOrderRecord,
  buildOrdersCsv,
  buildWhatsappUrl,
  computeCheckoutTotals,
  computeDashboardStats,
  computeSalesReport,
  createDefaultStoreConfig,
  deriveThemePalette,
  formatMoney,
  formatScheduleTime,
  generateFaviconDataUrl,
  generateSafeOrderNumber,
  getSizeDiscountPercent,
  getStartingSize,
  getStoreAvailability,
  reorderArray,
  sanitizeWhatsappNumber,
  slugifyId,
  validateCustomerPhone,
  validateDishInput,
  validateStoreConfig,
} from './store';
import type { MenuItem, OrderRecord } from './menu';

test('formatMoney formats integer amounts with custom currency', () => {
  assert.equal(formatMoney(850, 'PKR'), 'PKR 850');
  assert.equal(formatMoney(1990.4, 'USD'), 'USD 1,990');
  assert.equal(formatMoney(0, ' '), 'PKR 0');
});

test('sanitizeWhatsappNumber and buildWhatsappUrl clean formatting', () => {
  assert.equal(sanitizeWhatsappNumber('+92 300-123 4567'), '923001234567');
  const url = buildWhatsappUrl('+92 300 1234567', 'Hello Ember & Bun');
  assert.equal(url, 'https://wa.me/923001234567?text=Hello%20Ember%20%26%20Bun');
});

test('slugifyId converts dish names into clean slugs', () => {
  assert.equal(slugifyId('Double Smash Burger!'), 'double-smash-burger');
  assert.equal(slugifyId('  Loaded Fries  '), 'loaded-fries');
});

test('reorderArray swaps elements immutably', () => {
  const input = ['Deals', 'Burgers', 'Pizza'];
  const moved = reorderArray(input, 2, 0);
  assert.deepEqual(moved, ['Pizza', 'Deals', 'Burgers']);
  assert.deepEqual(input, ['Deals', 'Burgers', 'Pizza']);
});

test('deriveThemePalette produces valid hex strings including hero gradient stops', () => {
  const palette = deriveThemePalette('#14532D');
  assert.equal(palette.lightPrimary, '#14532D');
  assert.match(palette.lightContainer, /^#[0-9A-F]{6}$/);
  assert.match(palette.lightSoft, /^#[0-9A-F]{6}$/);
  assert.match(palette.darkPrimary, /^#[0-9A-F]{6}$/);
  assert.match(palette.heroCenterBright, /^#[0-9A-F]{6}$/);
  assert.match(palette.heroCenterDeep, /^#[0-9A-F]{6}$/);
  assert.match(palette.heroEdgeDark, /^#[0-9A-F]{6}$/);
});

test('generateFaviconDataUrl creates encoded SVG favicon', () => {
  const url = generateFaviconDataUrl('Ember & Bun', '#14532D');
  assert.ok(url.startsWith('data:image/svg+xml,'));
  const decoded = decodeURIComponent(url.replace('data:image/svg+xml,', ''));
  assert.match(decoded, /#14532D/);
  assert.match(decoded, />E</);
});

test('validateCustomerPhone supports all 6 validation modes', () => {
  // International (flexible 7-15 digits)
  assert.equal(
    validateCustomerPhone('+1 555 234 5678', {
      phoneValidationMode: 'international',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    true
  );
  assert.equal(
    validateCustomerPhone('12345', {
      phoneValidationMode: 'international',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    false
  );

  // Pakistan
  assert.equal(
    validateCustomerPhone('0300 1234567', {
      phoneValidationMode: 'pk',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    true
  );
  assert.equal(
    validateCustomerPhone('+1 555 234 5678', {
      phoneValidationMode: 'pk',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    false
  );

  // US / Canada
  assert.equal(
    validateCustomerPhone('+1 (555) 234-5678', {
      phoneValidationMode: 'us',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    true
  );
  assert.equal(
    validateCustomerPhone('0300 1234567', {
      phoneValidationMode: 'us',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    false
  );

  // UK
  assert.equal(
    validateCustomerPhone('+44 7700 900077', {
      phoneValidationMode: 'uk',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    true
  );

  // UAE / GCC
  assert.equal(
    validateCustomerPhone('+971 50 123 4567', {
      phoneValidationMode: 'ae',
      phoneCustomPattern: '',
      phoneExample: '',
    }).valid,
    true
  );

  // Custom regex
  assert.equal(
    validateCustomerPhone('EXT-1234', {
      phoneValidationMode: 'custom',
      phoneCustomPattern: '^EXT-\\d{4}$',
      phoneExample: 'EXT-1234',
    }).valid,
    true
  );
  assert.equal(
    validateCustomerPhone('999', {
      phoneValidationMode: 'custom',
      phoneCustomPattern: '^EXT-\\d{4}$',
      phoneExample: 'EXT-1234',
    }).valid,
    false
  );

  // Malformed custom regex falls back to flexible 7-15 digits without throwing
  assert.equal(
    validateCustomerPhone('+49 170 1234567', {
      phoneValidationMode: 'custom',
      phoneCustomPattern: '[unclosed',
      phoneExample: '',
    }).valid,
    true
  );
});

test('getStoreAvailability handles manual, paused, holiday, and weekly overnight schedules', () => {
  const cfg = createDefaultStoreConfig();

  // Manual closed with blocking enabled
  const closed = getStoreAvailability({
    ...cfg.hours,
    isOpen: false,
    scheduleMode: 'manual',
    paused: false,
    holidayOverride: 'none',
    blockCheckoutWhenClosed: true,
    closedMessage: 'Back at 5 PM',
  });
  assert.equal(closed.isOpen, false);
  assert.equal(closed.canOrder, false);
  assert.equal(closed.statusLabel, 'Closed');
  assert.equal(closed.bannerMessage, 'Back at 5 PM');

  // Paused overrides open status
  const paused = getStoreAvailability({
    ...cfg.hours,
    isOpen: true,
    paused: true,
    blockCheckoutWhenClosed: true,
  });
  assert.equal(paused.isPaused, true);
  assert.equal(paused.statusLabel, 'Paused');
  assert.equal(paused.canOrder, false);

  // Holiday closed & open
  const holidayClosed = getStoreAvailability({
    ...cfg.hours,
    isOpen: true,
    holidayOverride: 'closed',
    holidayNote: 'Closed for Eid',
  });
  assert.equal(holidayClosed.reason, 'holiday-closed');
  assert.equal(holidayClosed.bannerMessage, 'Closed for Eid');

  const holidayOpen = getStoreAvailability({
    ...cfg.hours,
    isOpen: false,
    holidayOverride: 'open',
  });
  assert.equal(holidayOpen.isOpen, true);
  assert.equal(holidayOpen.reason, 'holiday-open');

  // Weekly schedule including overnight close (12:00 to 01:00 next day)
  const weekly = cfg.hours.weeklySchedule.map((d) => ({
    ...d,
    enabled: true,
    open: '12:00',
    close: '01:00',
  }));
  const lateNightOpen = getStoreAvailability(
    { ...cfg.hours, scheduleMode: 'weekly', weeklySchedule: weekly, paused: false, holidayOverride: 'none' },
    new Date(2026, 11, 24, 0, 30) // 12:30 AM carried over from previous day
  );
  assert.equal(lateNightOpen.isOpen, true);

  const morningClosed = getStoreAvailability(
    { ...cfg.hours, scheduleMode: 'weekly', weeklySchedule: weekly, paused: false, holidayOverride: 'none' },
    new Date(2026, 11, 24, 9, 0) // 9:00 AM closed
  );
  assert.equal(morningClosed.isOpen, false);
  assert.equal(morningClosed.reason, 'schedule-closed');

  assert.equal(formatScheduleTime('13:05'), '1:05 PM');
  assert.equal(formatScheduleTime('00:30'), '12:30 AM');
});

test('getSizeDiscountPercent and getStartingSize calculate sale discounts', () => {
  const cfg = createDefaultStoreConfig();
  const baseDish: MenuItem = {
    ...cfg.menuItems[0],
    sizes: [
      { id: 'lg', label: 'Large', price: 1000 },
      { id: 'sm', label: 'Small', price: 750, compareAtPrice: 1000 },
    ],
  };
  const starting = getStartingSize(baseDish);
  assert.equal(starting?.id, 'sm');
  assert.equal(getSizeDiscountPercent(starting!), 25);
  assert.equal(getSizeDiscountPercent({ id: 'x', label: 'X', price: 500, compareAtPrice: 400 }), 0);
});

test('computeCheckoutTotals handles zones, free delivery, min order, promo, tax, and packaging', () => {
  const cfg = createDefaultStoreConfig();
  const pricing = {
    ...cfg.pricing,
    minimumOrderAmount: 1000,
    freeDeliveryThreshold: 2000,
    packagingFee: 50,
    taxPercent: 10,
    taxLabel: 'GST',
    taxInclusive: false,
    deliveryZones: [{ id: 'z-dha', name: 'DHA', fee: 250 }],
    promoCodes: [
      { id: 'p1', code: 'SAVE10', type: 'percent' as const, value: 10, minOrder: 500, active: true },
    ],
  };

  // Below min order with zone fee and promo
  const below = computeCheckoutTotals({
    subtotal: 800,
    fulfillment: 'delivery',
    pricing,
    deliveryZoneId: 'z-dha',
    promoCodeInput: 'save10',
    itemCount: 1,
  });
  assert.equal(below.belowMinOrder, true);
  assert.equal(below.minOrderShortfall, 200);
  assert.equal(below.discountAmount, 80); // 10% of 800
  assert.equal(below.serviceFee, 250);
  assert.equal(below.freeDeliveryApplied, false);
  assert.equal(below.packagingFee, 50);
  assert.equal(below.taxAmount, 72); // 10% of 720
  assert.equal(below.total, 720 + 250 + 50 + 72);

  // Qualifies for free delivery (discounted subtotal >= 2000) and inclusive tax
  const free = computeCheckoutTotals({
    subtotal: 2500,
    fulfillment: 'delivery',
    pricing: { ...pricing, taxInclusive: true },
    deliveryZoneId: 'z-dha',
    promoCodeInput: 'SAVE10',
    itemCount: 2,
  });
  assert.equal(free.discountAmount, 250);
  assert.equal(free.discountedSubtotal, 2250);
  assert.equal(free.freeDeliveryApplied, true);
  assert.equal(free.serviceFee, 0);
  assert.equal(free.taxAmount, 0);
  assert.ok(free.taxIncludedAmount > 0);
  assert.equal(free.total, 2250 + 50);
});

test('applyBulkPricePercent adjusts selected dishes rounded to nearest 5', () => {
  const cfg = createDefaultStoreConfig();
  const target = cfg.menuItems[0];
  const other = cfg.menuItems[1];
  const originalPrice = target.sizes[0].price;
  const untouchedPrice = other.sizes[0].price;
  const updated = applyBulkPricePercent(cfg.menuItems, new Set([target.id]), 10);
  assert.equal(updated[0].sizes[0].price, Math.round((originalPrice * 1.1) / 5) * 5);
  assert.equal(updated[1].sizes[0].price, untouchedPrice);
});

test('generateSafeOrderNumber avoids collisions', () => {
  const orders: OrderRecord[] = [
    {
      orderNumber: 'EB-1004',
      createdAt: '12:00',
      fulfillment: 'pickup',
      customerName: 'A',
      phone: '1234567',
      address: '',
      notes: '',
      subtotal: 100,
      serviceFee: 0,
      total: 100,
      itemCount: 1,
      whatsappMessage: '',
      status: 'new',
    },
  ];
  assert.equal(generateSafeOrderNumber('eb', orders), 'EB-1005');
});

test('computeSalesReport and buildOrdersCsv aggregate item-level analytics', () => {
  const orders: OrderRecord[] = [
    {
      orderNumber: 'EB-1001',
      createdAt: 'Dec 24, 1:00 PM',
      createdAtIso: '2026-12-24T13:00:00.000Z',
      fulfillment: 'delivery',
      customerName: 'Ali, Jr',
      phone: '03001234567',
      address: 'Gulberg',
      deliveryZone: 'Gulberg',
      paymentMethod: 'Cash on Delivery',
      promoCode: 'SAVE10',
      discountAmount: 100,
      packagingFee: 20,
      taxAmount: 50,
      notes: '',
      subtotal: 1000,
      serviceFee: 150,
      total: 1120,
      itemCount: 2,
      items: [
        { name: 'Double Smash', category: 'Burgers', sizeLabel: 'Single', unitPrice: 500, quantity: 2 },
      ],
      whatsappMessage: '',
      status: 'completed',
    },
    {
      orderNumber: 'EB-1002',
      createdAt: 'Dec 24, 2:00 PM',
      createdAtIso: '2026-12-24T14:00:00.000Z',
      fulfillment: 'pickup',
      customerName: 'Sara',
      phone: '03007654321',
      address: '',
      notes: '',
      subtotal: 500,
      serviceFee: 10,
      total: 510,
      itemCount: 1,
      whatsappMessage: '',
      status: 'cancelled',
    },
  ];
  const report = computeSalesReport(orders);
  assert.equal(report.totalOrders, 1);
  assert.equal(report.cancelledOrders, 1);
  assert.equal(report.grossRevenue, 1120);
  assert.equal(report.hasStructuredItems, true);
  assert.equal(report.topDishes[0].name, 'Double Smash');
  assert.equal(report.topDishes[0].quantity, 2);
  assert.equal(report.byCategory[0].category, 'Burgers');
  assert.equal(report.byDay.length, 1);

  const csv = buildOrdersCsv(orders, 'PKR');
  assert.match(csv, /^Order Number,Date,Status/);
  assert.match(csv, /"Ali, Jr"/);
  assert.match(csv, /2x Double Smash \(Single\)/);
});

test('validateDishInput catches missing required fields and negative prices', () => {
  const invalid: MenuItem = {
    id: 'bad',
    name: '',
    shortName: '',
    category: '',
    available: true,
    prepMinutes: '',
    description: 'short',
    image: '',
    imageMood: 'neutral',
    ingredients: [],
    dietaryTags: [],
    sizes: [{ id: 's', label: 'Small', price: -50 }],
    defaultSizeId: 's',
    extras: [],
  };
  const errors = validateDishInput(invalid);
  assert.ok(errors.name);
  assert.ok(errors.shortName);
  assert.ok(errors.category);
  assert.ok(errors.prepMinutes);
  assert.ok(errors.description);
  assert.ok(errors.sizes);

  const validConfig = createDefaultStoreConfig();
  assert.deepEqual(validateDishInput(validConfig.menuItems[0]), {});
});

test('validateStoreConfig merges defaults for legacy backups and rejects bad shapes', () => {
  assert.equal(validateStoreConfig(null).valid, false);
  assert.equal(validateStoreConfig({}).valid, false);
  const cfg = createDefaultStoreConfig();
  const legacy = {
    ...cfg,
    pricing: {
      currency: 'USD',
      pickupFee: 2,
      deliveryFee: 5,
      orderPrefix: 'TB',
      pickupEnabled: true,
      deliveryEnabled: true,
    },
  };
  const result = validateStoreConfig(legacy);
  assert.equal(result.valid, true);
  assert.equal(result.config?.pricing.currency, 'USD');
  assert.ok(Array.isArray(result.config?.pricing.paymentMethods));
  assert.ok(result.config!.pricing.paymentMethods.length > 0);
  assert.equal(result.config?.contact.phoneValidationMode, 'international');
});

test('computeDashboardStats summarizes dishes and non-cancelled orders', () => {
  const cfg = createDefaultStoreConfig();
  cfg.menuItems[0].available = false;
  const orders: OrderRecord[] = [
    {
      orderNumber: 'EB-1001',
      createdAt: '12:10 PM',
      fulfillment: 'pickup',
      customerName: 'Ali',
      phone: '03001234567',
      address: '',
      notes: '',
      subtotal: 1000,
      serviceFee: 10,
      total: 1010,
      itemCount: 1,
      whatsappMessage: 'Order 1',
      status: 'new',
    },
    {
      orderNumber: 'EB-1002',
      createdAt: '12:20 PM',
      fulfillment: 'delivery',
      customerName: 'Sara',
      phone: '03007654321',
      address: 'Gulberg',
      notes: '',
      subtotal: 2000,
      serviceFee: 150,
      total: 2150,
      itemCount: 2,
      whatsappMessage: 'Order 2',
      status: 'cancelled',
    },
  ];
  const stats = computeDashboardStats(cfg, orders);
  assert.equal(stats.totalDishes, cfg.menuItems.length);
  assert.equal(stats.soldOutDishes, 1);
  assert.equal(stats.totalOrders, 2);
  assert.equal(stats.openOrders, 1);
  assert.equal(stats.orderValueTotal, 1010);
});

test('buildManualOrderRecord computes subtotal, fee, total, and whatsapp summary', () => {
  const cfg = createDefaultStoreConfig();
  const order = buildManualOrderRecord({
    config: cfg,
    customerName: 'Ayesha Khan',
    phone: '03001112233',
    fulfillment: 'delivery',
    address: 'Block K, Gulberg',
    notes: 'Extra napkins',
    lines: [
      { itemId: 'double-smash', category: 'Burgers', name: 'Double Smash Burger', sizeLabel: 'Double', unitPrice: 850, quantity: 2 },
      { itemId: 'loaded-fries', category: 'Sides', name: 'Ember Loaded Fries', sizeLabel: 'Regular', unitPrice: 450, quantity: 1 },
    ],
    existingCount: 3,
    now: new Date('2026-12-24T14:30:00Z'),
  });
  assert.equal(order.orderNumber, 'EB-1004');
  assert.equal(order.subtotal, 2150);
  assert.equal(order.serviceFee, cfg.pricing.deliveryFee);
  assert.equal(order.total, 2150 + cfg.pricing.deliveryFee);
  assert.equal(order.itemCount, 3);
  assert.equal(order.items?.length, 2);
  assert.ok(order.createdAtIso);
  assert.equal(order.status, 'new');
  assert.match(order.whatsappMessage, /Ayesha Khan/);
  assert.match(order.whatsappMessage, /Double Smash Burger/);
  assert.match(order.whatsappMessage, /Block K, Gulberg/);
  assert.match(order.whatsappMessage, /Extra napkins/);
});
