import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CategoryConfig,
  CustomerUiLabels,
  SectionsConfig,
  StoreConfig,
  createDefaultCustomerLabels,
  reorderArray,
  slugifyId,
} from '../../data/store';

interface AdminCategoriesTabProps {
  config: StoreConfig;
  onUpdateCategories: (next: CategoryConfig[]) => void;
  onUpdateSections: (next: SectionsConfig) => void;
  onNotify: (message: string) => void;
}

export function AdminCategoriesTab({
  config,
  onUpdateCategories,
  onUpdateSections,
  onNotify,
}: AdminCategoriesTabProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catError, setCatError] = useState('');
  const [sections, setSections] = useState<SectionsConfig>(config.sections);

  useEffect(() => {
    setSections(config.sections);
  }, [config.sections]);

  const dishCountByCategory = (catName: string) =>
    config.menuItems.filter((item) => item.category === catName).length;

  const handleAddCategory = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCatError('Enter a category name.');
      return;
    }
    if (
      config.categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setCatError('That category already exists.');
      return;
    }
    setCatError('');
    onUpdateCategories([
      ...config.categories,
      { id: slugifyId(trimmed), name: trimmed, visible: true },
    ]);
    setNewCategoryName('');
    onNotify(`Added category "${trimmed}"`);
  };

  const handleMove = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= config.categories.length) return;
    onUpdateCategories(reorderArray(config.categories, index, target));
  };

  const handleToggleVisible = (id: string) => {
    onUpdateCategories(
      config.categories.map((cat) =>
        cat.id === id ? { ...cat, visible: !cat.visible } : cat
      )
    );
  };

  const handleDelete = (cat: CategoryConfig) => {
    const count = dishCountByCategory(cat.name);
    if (count > 0) {
      setCatError(
        `Move or delete the ${count} ${count === 1 ? 'dish' : 'dishes'} in "${cat.name}" before removing it.`
      );
      return;
    }
    if (config.categories.length <= 1) {
      setCatError('Keep at least one category.');
      return;
    }
    setCatError('');
    onUpdateCategories(config.categories.filter((c) => c.id !== cat.id));
    onNotify(`Deleted category "${cat.name}"`);
  };

  const handleSaveSections = (e: FormEvent) => {
    e.preventDefault();
    onUpdateSections({
      ...sections,
      searchPlaceholder: sections.searchPlaceholder.trim() || 'Search menu...',
      popularTitle: sections.popularTitle.trim() || 'Popular Food',
      recommendedTitle: sections.recommendedTitle.trim() || 'Recommended',
      dealsPreviewCount: Math.max(1, Math.min(20, Math.round(sections.dealsPreviewCount) || 4)),
    });
    onNotify('Homepage layout settings saved');
  };

  return (
    <div className="flex flex-col gap-6 animate-surface-in">
      <div>
        <h1 className="type-headline-lg text-on-surface">Categories &amp; Layout</h1>
        <p className="type-body-md text-on-surface-variant mt-1">
          Reorder or hide menu category tabs and customize the homepage sections customers see first.
        </p>
      </div>

      {/* Category Manager */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 overflow-hidden">
        <div className="p-5 border-b border-outline-variant/70 flex flex-col gap-3">
          <h2 className="type-title-md text-on-surface">Menu Categories</h2>
          <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                if (catError) setCatError('');
              }}
              placeholder="New category name (e.g. Desserts)"
              aria-label="New category name"
              className="flex-1 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Category
            </button>
          </form>
          {catError && (
            <p role="alert" className="font-label text-[12px] text-error">
              {catError}
            </p>
          )}
        </div>

        <ul className="divide-y divide-outline-variant/60">
          {config.categories.map((cat, index) => {
            const count = dishCountByCategory(cat.name);
            return (
              <li
                key={cat.id}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                      {cat.name}
                    </span>
                    <span className="font-label text-[12px] text-on-surface-variant tabular-nums">
                      · {count} {count === 1 ? 'dish' : 'dishes'}
                    </span>
                  </div>
                  <p className="font-label text-[11px] text-on-surface-variant">
                    {cat.visible ? 'Visible on customer tabs' : 'Hidden from customer tabs'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${cat.name} up`}
                    className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === config.categories.length - 1}
                    aria-label={`Move ${cat.name} down`}
                    className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(cat.id)}
                    aria-label={cat.visible ? `Hide ${cat.name}` : `Show ${cat.name}`}
                    className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    {cat.visible ? (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="w-8 h-8 rounded-lg border border-outline-variant/80 flex items-center justify-center text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Homepage & Browse Sections */}
      <form
        onSubmit={handleSaveSections}
        className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="type-title-md text-on-surface">Homepage &amp; Browse Sections</h2>
          <button
            type="submit"
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            Save Layout
          </button>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[12px] font-medium text-on-surface">
            Search Bar Placeholder Text
          </span>
          <input
            type="text"
            value={sections.searchPlaceholder}
            onChange={(e) =>
              setSections((prev) => ({ ...prev, searchPlaceholder: e.target.value }))
            }
            className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/50">
          <div className="flex flex-col gap-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] font-medium text-on-surface">
              <input
                type="checkbox"
                checked={sections.showPopularSection}
                onChange={(e) =>
                  setSections((prev) => ({
                    ...prev,
                    showPopularSection: e.target.checked,
                  }))
                }
                className="ember-checkbox"
              />
              Show Popular Section on Home
            </label>
            <input
              type="text"
              value={sections.popularTitle}
              onChange={(e) =>
                setSections((prev) => ({ ...prev, popularTitle: e.target.value }))
              }
              aria-label="Popular section heading"
              placeholder="Popular Food"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] font-medium text-on-surface">
              <input
                type="checkbox"
                checked={sections.showRecommendedSection}
                onChange={(e) =>
                  setSections((prev) => ({
                    ...prev,
                    showRecommendedSection: e.target.checked,
                  }))
                }
                className="ember-checkbox"
              />
              Show Recommended Section on Home
            </label>
            <input
              type="text"
              value={sections.recommendedTitle}
              onChange={(e) =>
                setSections((prev) => ({ ...prev, recommendedTitle: e.target.value }))
              }
              aria-label="Recommended section heading"
              placeholder="Recommended"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/50">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Featured Deals Category (shown first on Browse)
            </span>
            <select
              value={sections.dealsCategoryName}
              onChange={(e) =>
                setSections((prev) => ({ ...prev, dealsCategoryName: e.target.value }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            >
              {config.categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Deals Shown Before &quot;See More&quot;
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={sections.dealsPreviewCount}
              onChange={(e) =>
                setSections((prev) => ({
                  ...prev,
                  dealsPreviewCount: Number(e.target.value),
                }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer font-label text-[13px] font-medium text-on-surface">
          <input
            type="checkbox"
            checked={sections.showBrowseDealsFirst}
            onChange={(e) =>
              setSections((prev) => ({ ...prev, showBrowseDealsFirst: e.target.checked }))
            }
            className="ember-checkbox"
          />
          Feature the Deals section at the top of the Menu / Browse page
        </label>

        {/* Editable Customer UI Labels */}
        <div className="pt-3 border-t border-outline-variant/60 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-[14px] font-semibold text-on-surface">
                Customer UI Headings &amp; Labels
              </h3>
              <p className="font-label text-[11px] text-on-surface-variant">
                Customize section headings, customizer titles, and bottom navigation labels.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSections((prev) => ({
                  ...prev,
                  labels: createDefaultCustomerLabels(),
                }))
              }
              className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer whitespace-nowrap"
            >
              Reset Labels
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {(
              [
                ['dealsTitle', 'Deals Heading'],
                ['menuItemsTitle', 'Menu Items Heading'],
                ['seeAllLabel', 'See All Link'],
                ['kitchenInfoLabel', 'Kitchen Info Button'],
                ['chooseSizeLabel', 'Size Picker Title'],
                ['chooseFlavorLabel', 'Flavor Picker Title'],
                ['addExtrasLabel', 'Extras Title'],
                ['preferencesLabel', 'Preferences Title'],
                ['navHomeLabel', 'Nav: Home'],
                ['navMenuLabel', 'Nav: Menu'],
                ['navSavedLabel', 'Nav: Saved'],
                ['navKitchenLabel', 'Nav: Kitchen'],
              ] as [keyof CustomerUiLabels, string][]
            ).map(([key, label]) => (
              <label key={key} className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-medium text-on-surface-variant">
                  {label}
                </span>
                <input
                  type="text"
                  value={sections.labels?.[key] ?? ''}
                  onChange={(e) =>
                    setSections((prev) => ({
                      ...prev,
                      labels: {
                        ...createDefaultCustomerLabels(),
                        ...prev.labels,
                        [key]: e.target.value,
                      },
                    }))
                  }
                  className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                />
              </label>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
