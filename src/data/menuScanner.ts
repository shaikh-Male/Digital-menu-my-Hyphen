import { ExtraOption, FlavorOption, MenuItem, SizeOption } from './menu';
import { BUILT_IN_IMAGES, slugifyId } from './store';

export interface RawScannedSize {
  label?: string;
  price?: number;
}

export interface RawScannedFlavor {
  label?: string;
  priceDelta?: number;
}

export interface RawScannedExtra {
  label?: string;
  price?: number;
  kind?: 'addon' | 'preference';
}

export interface RawScannedDish {
  name?: string;
  shortName?: string;
  category?: string;
  description?: string;
  prepMinutes?: string;
  sizes?: RawScannedSize[];
  flavors?: RawScannedFlavor[];
  extras?: RawScannedExtra[];
  ingredients?: string[];
  dietaryTags?: string[];
  dealSummary?: string;
  popular?: boolean;
  confidence?: 'high' | 'medium' | 'low';
  rawPriceText?: string;
}

export interface RawScanMenuResponse {
  currencyDetected?: string;
  restaurantNameDetected?: string;
  notes?: string;
  items?: RawScannedDish[];
}

export interface ScannedDishDraft {
  tempId: string;
  selected: boolean;
  name: string;
  shortName: string;
  category: string;
  description: string;
  prepMinutes: string;
  sizes: SizeOption[];
  flavors: FlavorOption[];
  extras: ExtraOption[];
  ingredients: string[];
  dietaryTags: string[];
  dealSummary: string;
  popular: boolean;
  available: boolean;
  image: string;
  confidence: 'high' | 'medium' | 'low';
  rawPriceText: string;
}

export interface NormalizedScanResult {
  items: ScannedDishDraft[];
  detectedCurrency: string;
  detectedRestaurantName: string;
  scanNotes: string;
  newCategories: string[];
}

export function makeShortName(name: string): string {
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (cleaned.length <= 22) return cleaned;
  const words = cleaned.split(' ');
  let out = '';
  for (const w of words) {
    const candidate = out ? `${out} ${w}` : w;
    if (candidate.length > 22) break;
    out = candidate;
  }
  return out || cleaned.slice(0, 22).trim();
}

export function pickBestImageForCategory(category: string, name: string): string {
  const catLower = category.toLowerCase();
  const text = `${catLower} ${name.toLowerCase()}`;

  if (catLower.includes('deal') || catLower.includes('combo') || /combo|bundle|meal/.test(text)) {
    if (/family|box|platter|feast/.test(text)) {
      return BUILT_IN_IMAGES.find((i) => i.label.includes('Family'))?.url ?? BUILT_IN_IMAGES[0].url;
    }
    if (/duo|couple|2 person|two burger/.test(text)) {
      return BUILT_IN_IMAGES.find((i) => i.label.includes('Duo'))?.url ?? BUILT_IN_IMAGES[0].url;
    }
    if (/pizza/.test(text)) {
      return BUILT_IN_IMAGES.find((i) => i.label.includes('Pizza Party'))?.url ?? BUILT_IN_IMAGES[0].url;
    }
    if (/snack|midnight|late night/.test(text)) {
      return BUILT_IN_IMAGES.find((i) => i.label.includes('Snack'))?.url ?? BUILT_IN_IMAGES[0].url;
    }
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Solo'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/pizza|flatbread|calzone|margherita|pepperoni/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.category === 'Pizza')?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/wing|nugget|tender|strip|drumstick/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Wings'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/fries|fry|loaded|nachos|wedge|onion ring|side|starter|appetizer/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Fries'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/shake|drink|beverage|soda|cola|juice|lemonade|mint|coffee|tea|latte|mojito|smoothie/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.category === 'Drinks')?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/mushroom|truffle|swiss/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Mushroom'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/chicken|zinger|crispy|nashville|fillet|grilled chicken/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Nashville'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  if (/family|box|platter/.test(text)) {
    return BUILT_IN_IMAGES.find((i) => i.label.includes('Family'))?.url ?? BUILT_IN_IMAGES[0].url;
  }
  return BUILT_IN_IMAGES[0].url;
}

function parseNumericPrice(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value * 100) / 100);
  }
  if (typeof value === 'string') {
    const match = value.match(/\d+(?:,\d{3})*(?:\.\d+)?/);
    if (match) {
      const parsed = Number.parseFloat(match[0].replace(/,/g, ''));
      if (Number.isFinite(parsed)) {
        return Math.max(0, Math.round(parsed * 100) / 100);
      }
    }
  }
  return 0;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function matchExistingCategory(rawCategory: string, existingCategories: string[]): string {
  const clean = rawCategory.replace(/\s+/g, ' ').trim();
  if (!clean) return existingCategories[0] ?? 'Menu';
  const lower = clean.toLowerCase();
  const exact = existingCategories.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  // Simple plural/singular matching (e.g., "Burger" -> "Burgers", "Beverages" -> "Drinks")
  const singular = lower.endsWith('s') ? lower.slice(0, -1) : lower;
  const fuzzy = existingCategories.find((c) => {
    const cLower = c.toLowerCase();
    const cSingular = cLower.endsWith('s') ? cLower.slice(0, -1) : cLower;
    return cSingular === singular;
  });
  if (fuzzy) return fuzzy;
  return clean;
}

export function normalizeScannedMenuResponse(
  raw: unknown,
  existingCategories: string[]
): NormalizedScanResult {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as RawScanMenuResponse;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const existingLower = new Set(existingCategories.map((c) => c.toLowerCase()));
  const newCategorySet = new Set<string>();

  const items: ScannedDishDraft[] = [];

  rawItems.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const name = typeof entry.name === 'string' ? entry.name.replace(/\s+/g, ' ').trim() : '';
    if (!name) return;

    const shortNameRaw =
      typeof entry.shortName === 'string' ? entry.shortName.replace(/\s+/g, ' ').trim() : '';
    const shortName = shortNameRaw ? makeShortName(shortNameRaw) : makeShortName(name);

    const categoryRaw =
      typeof entry.category === 'string' ? entry.category : '';
    const category = matchExistingCategory(categoryRaw, existingCategories);
    if (!existingLower.has(category.toLowerCase())) {
      newCategorySet.add(category);
    }

    const rawSizes = Array.isArray(entry.sizes) ? entry.sizes : [];
    const sizes: SizeOption[] = rawSizes
      .map((s, sIdx) => {
        const label =
          typeof s?.label === 'string' && s.label.trim() ? s.label.trim() : 'Regular';
        const price = parseNumericPrice(s?.price);
        return {
          id: `${slugifyId(label)}-${sIdx + 1}`,
          label,
          price,
        };
      })
      .filter((s) => s.label.length > 0);

    if (sizes.length === 0) {
      sizes.push({ id: 'regular-1', label: 'Regular', price: 0 });
    }

    // Deduplicate size IDs cleanly within the item
    const usedSizeIds = new Set<string>();
    sizes.forEach((s, sIdx) => {
      let id = slugifyId(s.label);
      if (!id || usedSizeIds.has(id)) {
        id = `${slugifyId(s.label) || 'size'}-${sIdx + 1}`;
      }
      usedSizeIds.add(id);
      s.id = id;
    });

    const rawFlavors = Array.isArray(entry.flavors) ? entry.flavors : [];
    const flavors: FlavorOption[] = rawFlavors
      .filter((f) => f && typeof f.label === 'string' && f.label.trim().length > 0)
      .map((f, fIdx) => ({
        id: `${slugifyId(f.label!.trim())}-${fIdx + 1}`,
        label: f.label!.trim(),
        priceDelta: parseNumericPrice(f.priceDelta),
      }));

    const rawExtras = Array.isArray(entry.extras) ? entry.extras : [];
    const extras: ExtraOption[] = rawExtras
      .filter((ex) => ex && typeof ex.label === 'string' && ex.label.trim().length > 0)
      .map((ex, eIdx) => ({
        id: `${slugifyId(ex.label!.trim())}-${eIdx + 1}`,
        label: ex.label!.trim(),
        price: parseNumericPrice(ex.price),
        kind: ex.kind === 'preference' ? 'preference' : 'addon',
      }));

    const description =
      typeof entry.description === 'string' ? entry.description.replace(/\s+/g, ' ').trim() : '';
    const prepMinutes =
      typeof entry.prepMinutes === 'string' && entry.prepMinutes.trim()
        ? entry.prepMinutes.trim()
        : '15 min';
    const ingredients = normalizeStringArray(entry.ingredients);
    const dietaryTags = normalizeStringArray(entry.dietaryTags);
    const dealSummary =
      typeof entry.dealSummary === 'string' ? entry.dealSummary.trim() : '';
    const rawPriceText =
      typeof entry.rawPriceText === 'string' ? entry.rawPriceText.trim() : '';
    const confidence: 'high' | 'medium' | 'low' =
      entry.confidence === 'low'
        ? 'low'
        : entry.confidence === 'medium'
          ? 'medium'
          : 'high';

    items.push({
      tempId: `scan-${idx}-${slugifyId(name)}`,
      selected: true,
      name,
      shortName,
      category,
      description,
      prepMinutes,
      sizes,
      flavors,
      extras,
      ingredients,
      dietaryTags,
      dealSummary,
      popular: Boolean(entry.popular),
      available: true,
      image: pickBestImageForCategory(category, name),
      confidence,
      rawPriceText,
    });
  });

  return {
    items,
    detectedCurrency:
      typeof obj.currencyDetected === 'string' ? obj.currencyDetected.trim() : '',
    detectedRestaurantName:
      typeof obj.restaurantNameDetected === 'string'
        ? obj.restaurantNameDetected.trim()
        : '',
    scanNotes: typeof obj.notes === 'string' ? obj.notes.trim() : '',
    newCategories: Array.from(newCategorySet),
  };
}

export function validateScannedDraft(draft: ScannedDishDraft): string[] {
  const issues: string[] = [];
  if (!draft.name.trim()) issues.push('Missing dish name');
  if (!draft.category.trim()) issues.push('Missing category');
  if (draft.sizes.length === 0) {
    issues.push('Add at least one price');
  } else if (draft.sizes.some((s) => !s.label.trim() || !Number.isFinite(s.price) || s.price < 0)) {
    issues.push('Invalid size label or price');
  }
  return issues;
}

export function scannedDraftToMenuItem(
  draft: ScannedDishDraft,
  existingIds: Set<string>
): MenuItem {
  const baseId = slugifyId(draft.name);
  let uniqueId = baseId;
  let counter = 2;
  while (existingIds.has(uniqueId)) {
    uniqueId = `${baseId}-${counter++}`;
  }
  existingIds.add(uniqueId);

  const cleanSizes: SizeOption[] = draft.sizes.map((s, idx) => ({
    id: slugifyId(s.label) || `size-${idx + 1}`,
    label: s.label.trim() || 'Regular',
    price: Number.isFinite(s.price) && s.price >= 0 ? s.price : 0,
  }));

  // Ensure size IDs are unique inside the dish
  const sizeIdSet = new Set<string>();
  cleanSizes.forEach((s, idx) => {
    let id = s.id;
    if (sizeIdSet.has(id)) id = `${id}-${idx + 1}`;
    sizeIdSet.add(id);
    s.id = id;
  });

  const cleanFlavors = draft.flavors
    .filter((f) => f.label.trim().length > 0)
    .map((f, idx) => ({
      id: slugifyId(f.label) || `flavor-${idx + 1}`,
      label: f.label.trim(),
      priceDelta: f.priceDelta && Number.isFinite(f.priceDelta) ? Math.max(0, f.priceDelta) : 0,
    }));

  const cleanExtras = draft.extras
    .filter((ex) => ex.label.trim().length > 0)
    .map((ex, idx) => ({
      id: slugifyId(ex.label) || `extra-${idx + 1}`,
      label: ex.label.trim(),
      price: Number.isFinite(ex.price) ? Math.max(0, ex.price) : 0,
      kind: ex.kind,
    }));

  const description =
    draft.description.trim() || `Freshly prepared ${draft.name.trim()}.`;

  return {
    id: uniqueId,
    name: draft.name.trim(),
    shortName: draft.shortName.trim() || makeShortName(draft.name),
    category: draft.category.trim() || 'Menu',
    available: draft.available,
    popular: draft.popular,
    recommended: false,
    dealSummary: draft.dealSummary.trim() || undefined,
    prepMinutes: draft.prepMinutes.trim() || '15 min',
    description,
    image: draft.image || pickBestImageForCategory(draft.category, draft.name),
    imageMood: 'burgundy',
    ingredients: draft.ingredients.map((i) => i.trim()).filter(Boolean),
    dietaryTags: draft.dietaryTags.map((t) => t.trim()).filter(Boolean),
    sizes: cleanSizes,
    defaultSizeId: cleanSizes[0].id,
    flavors: cleanFlavors.length > 0 ? cleanFlavors : undefined,
    defaultFlavorId: cleanFlavors.length > 0 ? cleanFlavors[0].id : undefined,
    extras: cleanExtras,
  };
}
