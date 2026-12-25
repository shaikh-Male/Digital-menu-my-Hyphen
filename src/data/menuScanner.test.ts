import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeShortName,
  normalizeScannedMenuResponse,
  pickBestImageForCategory,
  scannedDraftToMenuItem,
  validateScannedDraft,
} from './menuScanner';

test('makeShortName trims long dish titles cleanly at word boundary', () => {
  assert.equal(makeShortName('Double Smash'), 'Double Smash');
  assert.equal(makeShortName('Crispy Nashville Hot Chicken Burger Supreme'), 'Crispy Nashville Hot');
  assert.equal(makeShortName('   '), '');
});

test('pickBestImageForCategory matches dish keywords to appropriate food photos', () => {
  assert.match(pickBestImageForCategory('Pizza', 'Pepperoni Feast'), /pizza/i);
  assert.match(pickBestImageForCategory('Drinks', 'Mint Lemonade'), /shake|drink/i);
  assert.match(pickBestImageForCategory('Sides', 'Spicy Chicken Wings'), /wings/i);
  assert.match(pickBestImageForCategory('Deals', 'Family Platter'), /family/i);
  assert.match(pickBestImageForCategory('Burgers', 'Truffle Mushroom Burger'), /mushroom/i);
});

test('normalizeScannedMenuResponse sanitizes multi-size dishes, detects new categories, and matches existing ones', () => {
  const raw = {
    currencyDetected: 'PKR',
    restaurantNameDetected: 'Spice House',
    notes: 'Bottom right corner was slightly dim.',
    items: [
      {
        name: 'Classic Beef Smash',
        category: 'burger', // singular should match existing 'Burgers'
        description: 'Two smashed beef patties with cheddar.',
        sizes: [
          { label: 'Single', price: 650 },
          { label: 'Double', price: 'Rs. 890' as unknown as number },
        ],
        flavors: [{ label: 'Spicy', priceDelta: 50 }],
        extras: [{ label: 'Extra Cheese', price: 120, kind: 'addon' }],
        ingredients: ['Beef', 'Cheddar', 'beef'],
        dietaryTags: ['Halal'],
        popular: true,
        confidence: 'high',
        rawPriceText: 'Rs. 650 / 890',
      },
      {
        name: 'Alfredo Fettuccine',
        category: 'Pasta', // new category
        description: 'Creamy garlic parmesan pasta.',
        sizes: [],
        confidence: 'medium',
      },
      {
        name: '   ', // blank entry should be dropped
        category: 'Burgers',
        sizes: [{ label: 'Regular', price: 100 }],
      },
    ],
  };

  const result = normalizeScannedMenuResponse(raw, ['Deals', 'Burgers', 'Pizza', 'Sides', 'Drinks']);
  assert.equal(result.items.length, 2);
  assert.equal(result.detectedCurrency, 'PKR');
  assert.equal(result.detectedRestaurantName, 'Spice House');
  assert.deepEqual(result.newCategories, ['Pasta']);

  const first = result.items[0];
  assert.equal(first.category, 'Burgers');
  assert.equal(first.sizes.length, 2);
  assert.equal(first.sizes[0].price, 650);
  assert.equal(first.sizes[1].price, 890);
  assert.equal(first.ingredients.length, 2); // deduped case-insensitively
  assert.equal(first.flavors.length, 1);
  assert.equal(first.extras.length, 1);
  assert.equal(first.selected, true);

  const second = result.items[1];
  assert.equal(second.category, 'Pasta');
  assert.equal(second.sizes.length, 1); // defaulted to Regular: 0
  assert.equal(second.sizes[0].label, 'Regular');
  assert.equal(second.confidence, 'medium');
});

test('validateScannedDraft and scannedDraftToMenuItem enforce unique IDs and valid fields', () => {
  const { items } = normalizeScannedMenuResponse(
    {
      items: [
        {
          name: 'Loaded Cheese Fries',
          category: 'Sides',
          description: 'Crispy fries topped with cheese sauce.',
          sizes: [{ label: 'Regular', price: 450 }],
        },
        {
          name: 'Loaded Cheese Fries',
          category: 'Sides',
          description: 'Duplicate dish name from another column.',
          sizes: [{ label: 'Large', price: 650 }],
        },
      ],
    },
    ['Sides']
  );

  assert.deepEqual(validateScannedDraft(items[0]), []);
  const invalid = { ...items[0], name: '', sizes: [] };
  assert.ok(validateScannedDraft(invalid).length >= 2);

  const existingIds = new Set<string>(['loaded-cheese-fries']);
  const m1 = scannedDraftToMenuItem(items[0], existingIds);
  const m2 = scannedDraftToMenuItem(items[1], existingIds);
  assert.equal(m1.id, 'loaded-cheese-fries-2');
  assert.equal(m2.id, 'loaded-cheese-fries-3');
  assert.equal(m1.defaultSizeId, 'regular');
  assert.equal(m2.defaultSizeId, 'large');
});
