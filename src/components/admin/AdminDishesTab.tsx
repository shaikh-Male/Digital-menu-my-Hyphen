import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Pencil,
  Plus,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import { MenuItem } from '../../data/menu';
import { StoreConfig, formatMoney, getSizeDiscountPercent, getStartingSize } from '../../data/store';
import { FoodImage } from '../FoodImage';
import { AdminDishEditorModal } from './AdminDishEditorModal';
import { AdminScanMenuModal } from './AdminScanMenuModal';

interface AdminDishesTabProps {
  config: StoreConfig;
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
  onNotify: (message: string) => void;
}

export function AdminDishesTab({
  config,
  onSaveDish,
  onImportScannedDishes,
  onDeleteDish,
  onDuplicateDish,
  onToggleDishAvailability,
  onToggleDishFlag,
  onMoveDish,
  onBulkUpdateDishes,
  onNotify,
}: AdminDishesTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock' | 'sold-out'>('all');
  const [editorState, setEditorState] = useState<{ open: boolean; dish: MenuItem | null }>({
    open: false,
    dish: null,
  });
  const [scanOpen, setScanOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState<string>(config.categories[0]?.name ?? 'Burgers');
  const [bulkPercent, setBulkPercent] = useState<string>('10');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const currency = config.pricing.currency;
  const isUnfiltered = !search.trim() && categoryFilter === 'All' && stockFilter === 'all';

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return config.menuItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (stockFilter === 'in-stock' && !item.available) return false;
      if (stockFilter === 'sold-out' && item.available) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [config.menuItems, search, categoryFilter, stockFilter]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    filteredDishes.length > 0 && filteredDishes.every((d) => selectedSet.has(d.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
      setConfirmBulkDelete(false);
    } else {
      setSelectedIds(filteredDishes.map((d) => d.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setConfirmBulkDelete(false);
  };

  const handleModalSave = (dish: MenuItem, isNew: boolean) => {
    onSaveDish(dish, isNew);
    setEditorState({ open: false, dish: null });
    onNotify(isNew ? `Added "${dish.shortName}"` : `Updated "${dish.shortName}"`);
  };

  const handleImportDishes = (dishes: MenuItem[], newCategoryNames: string[]) => {
    onImportScannedDishes(dishes, newCategoryNames);
    setScanOpen(false);
    const catNote =
      newCategoryNames.length > 0
        ? ` and ${newCategoryNames.length} new ${
            newCategoryNames.length === 1 ? 'category' : 'categories'
          }`
        : '';
    onNotify(
      `Added ${dishes.length} scanned ${dishes.length === 1 ? 'dish' : 'dishes'}${catNote}`
    );
  };

  const runBulkAction = (
    action:
      | { type: 'availability'; available: boolean }
      | { type: 'category'; category: string }
      | { type: 'price-percent'; percent: number }
      | { type: 'delete' },
    message: string
  ) => {
    onBulkUpdateDishes(selectedIds, action);
    if (action.type === 'delete') {
      setSelectedIds([]);
      setConfirmBulkDelete(false);
    }
    onNotify(message);
  };

  return (
    <div className="flex flex-col gap-5 animate-surface-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">Menu &amp; Dishes</h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Add, reorder, bulk-update prices or stock, scan physical menus, and set sale &quot;Was&quot; prices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-soft hover:text-on-primary-soft hover:border-primary/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            Scan Menu
          </button>

          <button
            type="button"
            onClick={() => setEditorState({ open: true, dish: null })}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add New Dish
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        <label className="relative flex-1">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes by name or category..."
            aria-label="Search dishes"
            className="w-full h-10 rounded-lg border border-outline-variant bg-surface-container-lowest pl-10 pr-3 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
          />
        </label>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-[13px] text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="All">All Categories</option>
          {config.categories.map((cat) => (
            <option key={cat.id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) =>
            setStockFilter(e.target.value as 'all' | 'in-stock' | 'sold-out')
          }
          aria-label="Filter by availability"
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-[13px] text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">All Stock Statuses</option>
          <option value="in-stock">In Stock Only</option>
          <option value="sold-out">Sold Out Only</option>
        </select>
      </div>

      {/* Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk menu actions"
          className="rounded-xl bg-primary-soft/75 border border-primary/35 p-3.5 flex flex-wrap items-center justify-between gap-3 animate-surface-in"
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-label text-[13px] font-bold text-on-primary-soft tabular-nums">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() =>
                runBulkAction(
                  { type: 'availability', available: true },
                  `Marked ${selectedIds.length} dishes In Stock`
                )
              }
              className="min-h-[32px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label text-[12px] font-semibold text-on-surface hover:border-primary cursor-pointer"
            >
              In Stock
            </button>
            <button
              type="button"
              onClick={() =>
                runBulkAction(
                  { type: 'availability', available: false },
                  `Marked ${selectedIds.length} dishes Sold Out`
                )
              }
              className="min-h-[32px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label text-[12px] font-semibold text-on-surface hover:border-primary cursor-pointer"
            >
              Sold Out
            </button>

            <div className="inline-flex items-center gap-1">
              <select
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                aria-label="Move selected dishes to category"
                className="h-8 rounded-lg border border-outline-variant/80 bg-surface-container-lowest px-2 text-[12px] text-on-surface"
              >
                {config.categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  runBulkAction(
                    { type: 'category', category: bulkCategory },
                    `Moved ${selectedIds.length} dishes to ${bulkCategory}`
                  )
                }
                className="h-8 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label text-[12px] font-semibold text-on-surface hover:border-primary cursor-pointer"
              >
                Move
              </button>
            </div>

            <div className="inline-flex items-center gap-1">
              <input
                type="number"
                value={bulkPercent}
                onChange={(e) => setBulkPercent(e.target.value)}
                aria-label="Bulk price percentage adjustment"
                className="w-16 h-8 rounded-lg border border-outline-variant/80 bg-surface-container-lowest px-2 font-mono text-[12px] tabular-nums text-on-surface"
              />
              <button
                type="button"
                onClick={() => {
                  const pct = Number(bulkPercent);
                  if (!Number.isFinite(pct) || pct === 0) return;
                  runBulkAction(
                    { type: 'price-percent', percent: pct },
                    `Adjusted prices by ${pct > 0 ? `+${pct}` : pct}% for ${selectedIds.length} dishes`
                  );
                }}
                className="h-8 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label text-[12px] font-semibold text-on-surface hover:border-primary cursor-pointer whitespace-nowrap"
              >
                Price %
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmBulkDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="h-8 px-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest font-label text-[12px] text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runBulkAction(
                      { type: 'delete' },
                      `Deleted ${selectedIds.length} dishes`
                    )
                  }
                  className="h-8 px-2.5 rounded-lg bg-error text-on-error font-label text-[12px] font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="h-8 px-2.5 rounded-lg bg-surface-container-lowest border border-error/40 text-error font-label text-[12px] font-semibold hover:bg-error-soft cursor-pointer"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setConfirmBulkDelete(false);
              }}
              className="font-label text-[12px] font-medium text-on-primary-soft underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Dishes Table */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
        {filteredDishes.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-3">
            <p className="type-title-md text-on-surface">No dishes match your filters</p>
            <p className="type-body-md text-on-surface-variant">
              Clear your search or add a new dish to your menu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All');
                setStockFilter('all');
              }}
              className="min-h-[38px] px-4 py-1.5 rounded-lg border border-outline-variant font-label text-[12px] font-semibold text-on-surface cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr className="border-b border-outline-variant/70 bg-surface/60 text-[12px] font-label text-on-surface-variant">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible dishes"
                      className="ember-checkbox"
                    />
                  </th>
                  <th className="py-2.5 px-2 font-medium w-20">Order</th>
                  <th className="py-2.5 px-3 font-medium">Dish</th>
                  <th className="py-2.5 px-3 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium text-right">Starting Price</th>
                  <th className="py-2.5 px-3 font-medium">Availability</th>
                  <th className="py-2.5 px-3 font-medium">Home Sections</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/55 text-[13px]">
                {filteredDishes.map((item) => {
                  const fullIndex = config.menuItems.findIndex((m) => m.id === item.id);
                  const startSize = getStartingSize(item);
                  const startPrice = startSize?.price ?? 0;
                  const discountPct = startSize ? getSizeDiscountPercent(startSize) : 0;
                  const confirmDelete = pendingDeleteId === item.id;
                  const checked = selectedSet.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-surface-container-low/45 transition-colors ${
                        checked ? 'bg-primary-soft/25' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectOne(item.id)}
                          aria-label={`Select ${item.name}`}
                          className="ember-checkbox"
                        />
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={fullIndex <= 0}
                            onClick={() => onMoveDish(item.id, -1)}
                            aria-label={`Move ${item.name} up`}
                            title={isUnfiltered ? 'Move up' : 'Move up in catalog order'}
                            className="w-7 h-7 rounded-md border border-outline-variant/70 inline-flex items-center justify-center text-on-surface hover:bg-surface-container disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={fullIndex < 0 || fullIndex >= config.menuItems.length - 1}
                            onClick={() => onMoveDish(item.id, 1)}
                            aria-label={`Move ${item.name} down`}
                            title={isUnfiltered ? 'Move down' : 'Move down in catalog order'}
                            className="w-7 h-7 rounded-md border border-outline-variant/70 inline-flex items-center justify-center text-on-surface hover:bg-surface-container disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-9 rounded-md overflow-hidden bg-surface-container-low shrink-0">
                            <FoodImage
                              src={item.image}
                              alt={item.name}
                              className={`w-full h-full object-cover ${
                                item.available ? '' : 'grayscale opacity-65'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-title text-[14px] font-semibold text-on-surface truncate">
                              {item.name}
                            </p>
                            <p className="font-label text-[11px] text-on-surface-variant tabular-nums">
                              {item.sizes.length} {item.sizes.length === 1 ? 'size' : 'sizes'} · {item.prepMinutes}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                        {item.category}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-medium tabular-nums text-on-surface whitespace-nowrap">
                        <div className="flex flex-col items-end">
                          <span>{formatMoney(startPrice, currency)}</span>
                          {discountPct > 0 && startSize?.compareAtPrice && (
                            <span className="text-[10px] text-on-surface-variant flex items-center gap-1">
                              <span className="line-through">
                                {formatMoney(startSize.compareAtPrice, currency)}
                              </span>
                              <span className="text-success font-bold">-{discountPct}%</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.available}
                          aria-label={`Toggle availability for ${item.name}`}
                          onClick={() => {
                            onToggleDishAvailability(item.id);
                            onNotify(
                              item.available
                                ? `${item.shortName} marked Sold Out`
                                : `${item.shortName} marked In Stock`
                            );
                          }}
                          className={`px-2.5 py-1 rounded-md font-label text-[11px] font-semibold cursor-pointer transition-colors ${
                            item.available
                              ? 'bg-success-soft text-on-success-soft'
                              : 'bg-error-soft text-on-error-soft'
                          }`}
                        >
                          {item.available ? 'In Stock' : 'Sold Out'}
                        </button>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleDishFlag(item.id, 'popular')}
                            aria-pressed={Boolean(item.popular)}
                            aria-label={`Toggle Popular for ${item.name}`}
                            className={`px-2 py-1 rounded-md font-label text-[11px] font-medium border cursor-pointer transition-colors ${
                              item.popular
                                ? 'bg-primary-soft border-primary/50 text-on-primary-soft font-semibold'
                                : 'bg-surface border-outline-variant/80 text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            Popular
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleDishFlag(item.id, 'recommended')}
                            aria-pressed={Boolean(item.recommended)}
                            aria-label={`Toggle Recommended for ${item.name}`}
                            className={`px-2 py-1 rounded-md font-label text-[11px] font-medium border cursor-pointer transition-colors ${
                              item.recommended
                                ? 'bg-primary-soft border-primary/50 text-on-primary-soft font-semibold'
                                : 'bg-surface border-outline-variant/80 text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            Recommended
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 rounded-md border border-outline-variant font-label text-[11px] text-on-surface cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteDish(item.id);
                                setPendingDeleteId(null);
                                onNotify(`Deleted "${item.shortName}"`);
                              }}
                              className="px-2 py-1 rounded-md bg-error text-on-error font-label text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditorState({ open: true, dish: item })}
                              aria-label={`Edit ${item.name}`}
                              className="w-8 h-8 rounded-lg border border-outline-variant/70 inline-flex items-center justify-center text-on-surface hover:bg-primary-soft hover:text-primary cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDuplicateDish(item);
                                onNotify(`Duplicated "${item.shortName}"`);
                              }}
                              aria-label={`Duplicate ${item.name}`}
                              className="w-8 h-8 rounded-lg border border-outline-variant/70 inline-flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              aria-label={`Delete ${item.name}`}
                              className="w-8 h-8 rounded-lg border border-outline-variant/70 inline-flex items-center justify-center text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editorState.open && (
        <AdminDishEditorModal
          initialDish={editorState.dish}
          categories={config.categories}
          currency={currency}
          onClose={() => setEditorState({ open: false, dish: null })}
          onSave={handleModalSave}
          onOpenScanMenu={() => {
            setEditorState({ open: false, dish: null });
            setScanOpen(true);
          }}
        />
      )}

      {scanOpen && (
        <AdminScanMenuModal
          categories={config.categories}
          currency={currency}
          existingMenuItems={config.menuItems}
          onClose={() => setScanOpen(false)}
          onImportDishes={handleImportDishes}
        />
      )}
    </div>
  );
}
