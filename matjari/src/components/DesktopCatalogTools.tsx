import { Check, ChevronDown, LayoutGrid, Package, Tag } from 'lucide-react';
import { PRODUCT_BADGE_IDS, PRODUCT_BADGES, productBadgeLabel, type ProductBadgeId } from '../../../shared/product-badges';

type SortOption = 'default' | 'price_asc' | 'price_desc';
type ViewMode = 'grid' | 'list';

interface Category {
  name: string;
  count: number;
  image?: string;
}

interface DesktopCatalogToolsProps {
  isArabic: boolean;
  all: string;
  categories: Category[];
  selected: string;
  selectedBadge: 'all' | ProductBadgeId;
  badgeCounts: Record<ProductBadgeId, number>;
  total: number;
  shown: number;
  sortBy: SortOption;
  view: ViewMode;
  hasFilters: boolean;
  allowList: boolean;
  onCategory: (category: string) => void;
  onBadge: (badge: 'all' | ProductBadgeId) => void;
  onSort: (sort: SortOption) => void;
  onView: (view: ViewMode) => void;
  onReset: () => void;
}

export function DesktopCatalogTools({
  isArabic, all, categories, selected, selectedBadge, badgeCounts, total, shown, sortBy, view, hasFilters, allowList,
  onCategory, onBadge, onSort, onView, onReset,
}: DesktopCatalogToolsProps) {
  const text = (ar: string, en: string) => isArabic ? ar : en;
  const count = (value: number) => value.toLocaleString(isArabic ? 'ar-EG' : 'en-US');
  const tiles: Category[] = [{ name: all, count: total }, ...categories];
  const control = 'inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--store-border)] bg-[var(--store-panel)] px-2.5 text-xs font-bold lg:px-4 lg:text-sm text-[var(--store-ink)] hover:border-[var(--store-action)]';
  const filterLabel = text('تصفية المنتجات', 'Filter products');
  const hasAnyBadges = PRODUCT_BADGE_IDS.some((id) => (badgeCounts[id] || 0) > 0) || selectedBadge !== 'all';

  return (
    <div data-desktop-catalog-tools className="space-y-3 text-[var(--store-ink)] lg:space-y-4 [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[var(--store-action)]">
      <section aria-labelledby="desktop-categories-title">
        <h2 id="desktop-categories-title" className="mb-3 text-lg font-black sm:text-xl lg:text-2xl">{text('تسوّق حسب التصنيف', 'Shop by category')}</h2>
        <div className="flex max-w-full snap-x gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(130px,1fr))] lg:gap-2.5 lg:overflow-visible lg:pb-0">
          {tiles.map((tile) => {
            const active = selected === tile.name;
            return (
              <button
                key={tile.name}
                type="button"
                aria-pressed={active}
                onClick={() => onCategory(tile.name)}
                className={[
                  'flex min-h-[78px] w-24 shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl border px-2 py-2 text-center lg:min-h-[78px] lg:w-auto lg:min-w-0 lg:flex-row lg:gap-3 lg:rounded-2xl lg:px-3 lg:py-2.5 lg:text-start transition-colors',
                  active
                    ? 'border-[var(--store-action)] bg-[var(--store-action)] text-[var(--store-on-action)] shadow-sm'
                    : 'border-[var(--store-border)] bg-[var(--store-panel)] text-[var(--store-ink)] hover:border-[var(--store-action)] hover:bg-[var(--store-soft)]',
                ].join(' ')}
              >
                <span className={['grid h-9 w-9 shrink-0 lg:h-12 lg:w-12 place-items-center overflow-hidden rounded-xl', active ? 'bg-[var(--store-panel)]/15' : 'bg-[var(--store-soft)] text-[var(--store-price)]'].join(' ')}>
                  {tile.name === all ? <LayoutGrid size={23} aria-hidden="true" /> : (
                    <span className="relative grid h-full w-full place-items-center">
                      <Package size={22} aria-hidden="true" />
                      {tile.image && <img src={tile.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full bg-[#f7f5f0] object-contain" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} />}
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block break-words text-xs font-black lg:text-sm leading-snug">{tile.name}</span>
                  <span className={['mt-0.5 block text-xs font-medium', active ? 'text-current' : 'text-[var(--store-muted)]'].join(' ')}>
                    {isArabic ? count(tile.count) + ' منتج' : count(tile.count) + ' products'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="desktop-products-title" className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--store-border)] pb-3">
        <div>
          <h2 id="desktop-products-title" className="text-lg font-black sm:text-xl lg:text-2xl">{text('المنتجات', 'Products')}</h2>
          <p role="status" className="mt-1 text-sm text-[var(--store-muted)]">
            {isArabic ? 'عرض ' + count(shown) + ' من ' + count(total) + ' منتج' : 'Showing ' + count(shown) + ' of ' + count(total) + ' products'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <details
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }
            }}
          >
            <summary className={control + ' cursor-pointer list-none [&::-webkit-details-marker]:hidden'}>
              {filterLabel}
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <ul aria-label={filterLabel} className="absolute start-0 top-full lg:start-auto lg:end-0 z-20 mt-2 max-h-72 w-64 overflow-y-auto rounded-2xl border border-[var(--store-border)] bg-[var(--store-panel)] p-2 shadow-lg">
              {tiles.map((tile) => (
                <li key={tile.name}>
                  <button
                    type="button"
                    aria-pressed={tile.name === selected}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-sm font-bold hover:bg-[var(--store-soft)]"
                    onClick={(event) => {
                      onCategory(tile.name);
                      const panel = event.currentTarget.closest('details');
                      if (panel) {
                        panel.open = false;
                        panel.querySelector('summary')?.focus();
                      }
                    }}
                  >
                    <span className="break-words">{tile.name}</span>
                    {tile.name === selected && <Check size={16} aria-hidden="true" className="shrink-0 text-[var(--store-price)]" />}
                  </button>
                </li>
              ))}
            </ul>
          </details>
          <select aria-label={text('ترتيب المنتجات', 'Sort products')} value={sortBy} onChange={(event) => onSort(event.currentTarget.value as SortOption)} className={control}>
            <option value="default">{text('الترتيب الافتراضي', 'Default order')}</option>
            <option value="price_asc">{text('السعر: الأقل أولًا', 'Price: Low to high')}</option>
            <option value="price_desc">{text('السعر: الأعلى أولًا', 'Price: High to low')}</option>
          </select>
          {allowList && <div role="group" aria-label={text('طريقة عرض المنتجات', 'Product layout')} className="inline-flex rounded-full border border-[var(--store-border)] bg-[var(--store-panel)] p-0.5">
            <button type="button" aria-label={text('عرض شبكة', 'Grid view')} aria-pressed={view === 'grid'} onClick={() => onView('grid')} className={'grid h-9 w-9 place-items-center rounded-full ' + (view === 'grid' ? 'bg-[var(--store-soft)] text-[var(--store-price)]' : 'hover:bg-slate-100')}>
              <LayoutGrid size={17} aria-hidden="true" />
            </button>
            <button type="button" aria-label={text('عرض قائمة سريعة', 'Quick list view')} aria-pressed={view === 'list'} onClick={() => onView('list')} className={'grid h-9 w-9 place-items-center rounded-full ' + (view === 'list' ? 'bg-[var(--store-soft)] text-[var(--store-price)]' : 'hover:bg-slate-100')}>
              <span aria-hidden="true" className="grid w-4 gap-1">
                <span className="h-0.5 rounded bg-current" /><span className="h-0.5 rounded bg-current" /><span className="h-0.5 rounded bg-current" />
              </span>
            </button>
          </div>}
          {hasFilters && <button type="button" onClick={onReset} className="rounded-full px-2 text-sm font-bold text-[var(--store-price)] underline underline-offset-4">{text('مسح الفلاتر', 'Clear filters')}</button>}
        </div>
      </section>

      {hasAnyBadges && (
        <div role="group" aria-label={text('تصفية حسب الشارة', 'Filter by badge')} className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--store-muted)] shrink-0">
            <Tag size={14} aria-hidden="true" />
            <span>{text('الشارات:', 'Badges:')}</span>
          </span>
          <button
            type="button"
            aria-pressed={selectedBadge === 'all'}
            onClick={() => onBadge('all')}
            className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-black transition-colors cursor-pointer ${
              selectedBadge === 'all'
                ? 'border-[var(--store-action)] bg-[var(--store-action)] text-[var(--store-on-action)]'
                : 'border-[var(--store-border)] bg-[var(--store-panel)] text-[var(--store-ink)] hover:border-[var(--store-action)]'
            }`}
          >
            {text('الكل', 'All')}
          </button>
          {PRODUCT_BADGE_IDS.map((badgeId) => {
            const c = badgeCounts[badgeId] || 0;
            const active = selectedBadge === badgeId;
            return (
              <button
                key={badgeId}
                type="button"
                aria-pressed={active}
                onClick={() => onBadge(active ? 'all' : badgeId)}
                className={`min-h-9 shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 text-xs font-black transition-colors cursor-pointer ${
                  active
                    ? `${PRODUCT_BADGES[badgeId].pillClass} shadow-sm`
                    : 'border-[var(--store-border)] bg-[var(--store-panel)] text-[var(--store-ink)] hover:border-[var(--store-action)]'
                }`}
              >
                <span>{productBadgeLabel(badgeId, isArabic)}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${active ? 'bg-black/20 text-current' : 'bg-[var(--store-soft)] text-[var(--store-muted)]'}`}>
                  {count(c)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
