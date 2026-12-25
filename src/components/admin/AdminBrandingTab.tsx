import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Check, Crown, Flame, Image as ImageIcon, Moon, Sun, Upload, Utensils } from 'lucide-react';
import {
  BRAND_COLOR_PRESETS,
  BrandingConfig,
  LogoStyle,
  StoreConfig,
  deriveThemePalette,
  generateFaviconDataUrl,
} from '../../data/store';
import { BrandLogo } from '../BrandLogo';

interface AdminBrandingTabProps {
  config: StoreConfig;
  onUpdateBranding: (next: BrandingConfig) => void;
  onNotify: (message: string) => void;
}

const MAX_LOGO_BYTES = 700 * 1024;

export function AdminBrandingTab({
  config,
  onUpdateBranding,
  onNotify,
}: AdminBrandingTabProps) {
  const [draft, setDraft] = useState<BrandingConfig>(config.branding);
  const [error, setError] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');

  useEffect(() => {
    setDraft(config.branding);
  }, [config.branding]);

  const palette = deriveThemePalette(draft.primaryColor);
  const isDirty = JSON.stringify(draft) !== JSON.stringify(config.branding);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setUploadError('Logo file must be smaller than 700 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoStyle: 'image', logoUrl: reader.result as string }));
      }
    };
    reader.onerror = () => setUploadError('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.brand.trim()) {
      setError('Restaurant name is required.');
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(draft.primaryColor.trim())) {
      setError('Enter a valid 6-digit hex color like #980B0B.');
      return;
    }
    if (draft.logoStyle === 'image' && !draft.logoUrl.trim()) {
      setError('Upload a logo image or paste an image URL, or switch to an icon mark.');
      return;
    }
    setError('');
    onUpdateBranding({
      ...draft,
      brand: draft.brand.trim(),
      logoUrl: draft.logoUrl.trim(),
      halalNote: draft.halalNote.trim(),
      heroLine1: draft.heroLine1.trim() || 'Choose',
      heroLine2Prefix: draft.heroLine2Prefix.trim(),
      heroLine2Highlight: draft.heroLine2Highlight.trim(),
      primaryColor: draft.primaryColor.trim().toUpperCase(),
    });
    onNotify('Branding & theme saved');
  };

  const logoChoices: { id: LogoStyle; label: string; Icon: typeof Flame }[] = [
    { id: 'flame', label: 'Flame', Icon: Flame },
    { id: 'utensils', label: 'Utensils', Icon: Utensils },
    { id: 'crown', label: 'Crown', Icon: Crown },
    { id: 'image', label: 'Custom Image', Icon: ImageIcon },
  ];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-surface-in" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">Logo &amp; Branding</h1>
          <p className="type-body-md text-on-surface-variant mt-1">
            Control your restaurant name, logo mark, homepage headline, and brand color palette.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDirty && (
            <button
              type="button"
              onClick={() => {
                setDraft(config.branding);
                setError('');
                setUploadError('');
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
            >
              Discard
            </button>
          )}
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-container transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            Save Branding
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-error-soft text-on-error-soft px-4 py-3 font-label text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* Live Preview Strip */}
      <section className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5 flex flex-col gap-4">
        <span className="font-label text-[12px] text-on-surface-variant">
          Live Customer Header &amp; Headline Preview
        </span>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant/60">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo
              logoStyle={draft.logoStyle}
              logoUrl={draft.logoUrl}
              brandName={draft.brand || 'Restaurant'}
              className="w-11 h-11"
              iconClassName="w-5 h-5"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-[16px] font-bold text-on-surface truncate">
                  {draft.brand || 'Restaurant Name'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-label text-[11px] font-medium ${
                    config.hours.isOpen
                      ? 'bg-success-soft text-on-success-soft'
                      : 'bg-error-soft text-on-error-soft'
                  }`}
                >
                  {config.hours.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="font-label text-[12px] text-on-surface-variant truncate">
                {config.contact.area} · {config.hours.hoursShort}
              </p>
            </div>
          </div>
          <span
            className="hidden sm:inline-flex px-3 py-1.5 rounded-lg font-mono text-[11px] font-medium text-white shrink-0"
            style={{ backgroundColor: palette.lightPrimary }}
          >
            {palette.lightPrimary}
          </span>
        </div>

        <p className="type-display-lg text-on-surface leading-[1.12]">
          {draft.heroLine1 || 'Choose'}
          <br />
          {draft.heroLine2Prefix}{' '}
          <span style={{ color: palette.lightPrimary }}>
            {draft.heroLine2Highlight}
          </span>
        </p>
      </section>

      {/* Restaurant Identity */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">Restaurant Identity</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Restaurant Name
            </span>
            <input
              type="text"
              value={draft.brand}
              onChange={(e) => setDraft((prev) => ({ ...prev, brand: e.target.value }))}
              placeholder="e.g. Ember & Bun"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Kitchen Tagline / Halal Note
            </span>
            <input
              type="text"
              value={draft.halalNote}
              onChange={(e) => setDraft((prev) => ({ ...prev, halalNote: e.target.value }))}
              placeholder="100% Zabihah Halal chuck beef..."
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>

        {/* Logo Controls */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant/50">
          <span className="font-label text-[12px] font-medium text-on-surface">
            Logo Style
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {logoChoices.map(({ id, label, Icon }) => {
              const active = draft.logoStyle === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, logoStyle: id }))}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border font-label text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary-soft border-primary text-on-primary-soft font-semibold'
                      : 'bg-surface border-outline-variant/80 text-on-surface hover:border-primary/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          {draft.logoStyle === 'image' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  Paste Logo Image URL
                </span>
                <input
                  type="url"
                  value={draft.logoUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                  placeholder="https://example.com/logo.png"
                  className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[13px] text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  Or Upload Logo File (max 700 KB)
                </span>
                <label className="min-h-[42px] px-4 py-2 rounded-lg border border-dashed border-outline bg-surface text-on-surface font-label text-[13px] font-medium inline-flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-colors cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
                {uploadError && (
                  <span className="font-label text-[11px] text-error">{uploadError}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Hero Headline Copy */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">Homepage Headline</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Line 1
            </span>
            <input
              type="text"
              value={draft.heroLine1}
              onChange={(e) => setDraft((prev) => ({ ...prev, heroLine1: e.target.value }))}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Line 2 Prefix
            </span>
            <input
              type="text"
              value={draft.heroLine2Prefix}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, heroLine2Prefix: e.target.value }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Highlighted Word (Brand Color)
            </span>
            <input
              type="text"
              value={draft.heroLine2Highlight}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, heroLine2Highlight: e.target.value }))
              }
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>
        </div>
      </section>

      {/* Brand Color Picker */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">Brand Accent Color</h2>

        <div className="flex flex-wrap gap-2.5">
          {BRAND_COLOR_PRESETS.map((preset) => {
            const active = draft.primaryColor.toUpperCase() === preset.hex.toUpperCase();
            return (
              <button
                key={preset.hex}
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, primaryColor: preset.hex }))}
                aria-pressed={active}
                className={`min-h-[40px] pl-2.5 pr-3.5 py-1.5 rounded-lg border font-label text-[12px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'border-primary bg-primary-soft text-on-primary-soft font-semibold'
                    : 'border-outline-variant/80 bg-surface text-on-surface hover:border-primary/60'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-sm shrink-0 border border-black/10"
                  style={{ backgroundColor: preset.hex }}
                  aria-hidden="true"
                />
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <label className="inline-flex items-center gap-2.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Custom Color
            </span>
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(draft.primaryColor) ? draft.primaryColor : '#980B0B'}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, primaryColor: e.target.value.toUpperCase() }))
              }
              aria-label="Choose custom brand color"
              className="w-10 h-10 rounded-lg border border-outline-variant bg-surface p-0.5 cursor-pointer"
            />
          </label>
          <input
            type="text"
            value={draft.primaryColor}
            onChange={(e) => setDraft((prev) => ({ ...prev, primaryColor: e.target.value }))}
            aria-label="Brand color hex code"
            placeholder="#980B0B"
            className="w-36 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px] text-on-surface uppercase focus:outline-none focus:border-primary"
          />
          <span className="font-label text-[12px] text-on-surface-variant">
            Updates buttons, active tabs, borders, and hero arches across both light and dark modes.
          </span>
        </div>
      </section>

      {/* Default Customer Theme & Share Preview */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <h2 className="type-title-md text-on-surface">Default Theme, Favicon &amp; Share Preview</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Default Theme for First-Time Visitors
            </span>
            <div className="inline-flex p-0.5 rounded-lg border border-outline-variant bg-surface self-start">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, defaultTheme: 'light' }))}
                aria-pressed={draft.defaultTheme !== 'dark'}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  draft.defaultTheme !== 'dark'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, defaultTheme: 'dark' }))}
                aria-pressed={draft.defaultTheme === 'dark'}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  draft.defaultTheme === 'dark'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                Dark
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Browser Tab &amp; Favicon Preview
            </span>
            <div className="inline-flex items-center gap-2.5 rounded-lg border border-outline-variant bg-surface px-3 py-2 self-start max-w-full">
              <img
                src={generateFaviconDataUrl(draft.brand, palette.lightPrimary)}
                alt="Generated favicon preview"
                className="w-5 h-5 rounded shrink-0"
              />
              <span className="font-label text-[12px] font-medium text-on-surface truncate">
                {draft.brand || 'Restaurant'} — Order Menu
              </span>
            </div>
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[12px] font-medium text-on-surface">
            Link Share Description (SEO &amp; Social Preview)
          </span>
          <textarea
            rows={2}
            value={draft.shareDescription}
            onChange={(e) => setDraft((prev) => ({ ...prev, shareDescription: e.target.value }))}
            placeholder="Short summary shown when someone shares your menu link..."
            className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
          />
        </label>
      </section>
    </form>
  );
}
