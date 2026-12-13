import { useId } from 'react';
import { ArrowLeft, ChevronDown, Download, Globe, Search, ShoppingCart } from 'lucide-react';

interface DesktopStoreHeaderProps {
  isArabic: boolean;
  name: string;
  subtitle?: string;
  logo: string;
  query: string;
  categories: string[];
  selectedCategory: string;
  allCategory: string;
  cartCount: number;
  canOrder: boolean;
  onQueryChange: (query: string) => void;
  onBrowse: () => void;
  onHome: () => void;
  onCategory: (category: string) => void;
  onToggleLanguage: () => void;
  onOpenCart: () => void;
  onInstall?: () => void;
}

export function DesktopStoreHeader({
  isArabic, name, subtitle, logo, query, categories, selectedCategory, allCategory,
  cartCount, canOrder, onQueryChange, onBrowse, onHome, onCategory,
  onToggleLanguage, onOpenCart, onInstall,
}: DesktopStoreHeaderProps) {
  const searchId = useId();
  const label = (ar: string, en: string) => isArabic ? ar : en;
  const isHome = selectedCategory === allCategory && query.trim() === '';
  const buttonClass = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[var(--store-border)] px-2.5 text-xs lg:min-h-11 lg:gap-2 lg:px-3.5 lg:text-sm font-bold text-[var(--store-ink)] hover:bg-[var(--store-soft)]';
  const navClass = 'inline-flex min-h-11 items-center gap-2 border-b-2 px-4 whitespace-nowrap text-sm font-bold';
  const activeClass = 'border-[var(--store-action)] text-[var(--store-price)]';
  const inactiveClass = 'border-transparent text-[var(--store-muted)] hover:text-[var(--store-price)]';
  const chooseCategory = (category: string) => {
    onQueryChange('');
    onCategory(category);
  };

  return (
    <div className="bg-[var(--store-panel)] text-[var(--store-ink)] [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[var(--store-action)]">
      <div className="mx-auto grid min-h-[76px] max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3.5 py-2.5 sm:px-6 lg:grid-cols-[minmax(200px,1fr)_minmax(220px,1.6fr)_auto] lg:gap-6 lg:px-8 lg:py-0 xl:grid-cols-[minmax(335px,1fr)_minmax(260px,1.5fr)_auto] xl:gap-8 xl:px-10">
        <button type="button" onClick={onHome} className="flex min-w-0 items-center gap-2 rounded-lg text-start lg:gap-3">
          <img src={logo} alt="" className="h-9 w-9 shrink-0 lg:h-12 lg:w-12 rounded-xl border border-[var(--store-border)] bg-[var(--store-soft)] object-contain p-1" />
          <span className="min-w-0">
            <span className="line-clamp-2 break-words text-sm font-black leading-tight sm:text-lg lg:text-xl xl:text-[23px]">{name}</span>
            {subtitle && <span className="mt-0.5 hidden truncate text-[13px] sm:block lg:mt-1 font-semibold text-[var(--store-muted)]">{subtitle}</span>}
          </span>
        </button>
        <form role="search" className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1" onSubmit={(event) => { event.preventDefault(); onBrowse(); }}>
          <label htmlFor={searchId} className="sr-only">{label('ابحث عن منتج أو تصنيف', 'Search by product or category')}</label>
          <div className="flex min-h-11 items-center rounded-full border border-[var(--store-border)] bg-[var(--store-soft)] ps-4 pe-1 focus-within:border-[var(--store-action)]">
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.currentTarget.value)}
              placeholder={label('ابحث عن منتج أو تصنيف…', 'Search by product or category…')}
              className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-[var(--store-ink)] placeholder:text-[var(--store-muted)] focus-visible:!outline-none"
            />
            <button type="submit" aria-label={label('عرض نتائج البحث', 'Show search results')} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--store-price)] hover:bg-[var(--store-soft)]">
              <Search aria-hidden="true" size={19} />
            </button>
          </div>
        </form>
        <div className="flex items-center gap-1.5 lg:gap-2 xl:gap-3">
          <button type="button" onClick={onToggleLanguage} aria-label={label('English', 'العربية')} className={buttonClass}>
            <Globe aria-hidden="true" size={17} /><span className="hidden sm:inline">{label('English', 'العربية')}</span>
          </button>
          {onInstall && (
            <button type="button" onClick={onInstall} aria-label={label('تثبيت التطبيق', 'Install app')} title={label('تثبيت التطبيق', 'Install app')} className={`${buttonClass} w-11 px-0`}>
              <Download aria-hidden="true" size={18} />
            </button>
          )}
          <button type="button" onClick={onOpenCart} aria-label={label('السلة', 'Cart') + ' · ' + cartCount} disabled={!canOrder} className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-50`}>
            <ShoppingCart aria-hidden="true" size={19} />
            <span className="hidden sm:inline">{label('السلة', 'Cart')}</span>
            <span className="rounded-full bg-[var(--store-soft)] px-1.5 text-xs font-black tabular-nums text-[var(--store-price)]">{cartCount.toLocaleString(isArabic ? 'ar-EG' : 'en-US')}</span>
          </button>
          <button type="button" onClick={onBrowse} className="hidden min-h-11 items-center gap-2 rounded-full bg-[var(--store-action)] lg:inline-flex px-4 text-sm font-bold text-[var(--store-on-action)] hover:bg-[var(--store-action-hover)]">
            {label('تسوّق الآن', 'Shop now')} <ArrowLeft aria-hidden="true" size={16} className={isArabic ? undefined : 'rotate-180'} />
          </button>
        </div>
      </div>
      <div className="hidden border-t border-[var(--store-border)] lg:block">
        <nav aria-label={label('التنقل في المتجر', 'Store navigation')} className="mx-auto flex max-w-[1440px] items-center gap-2 px-8 xl:px-10">
          <button type="button" onClick={onHome} aria-current={isHome ? 'page' : undefined} className={`${navClass} ${isHome ? activeClass : inactiveClass}`}>
            {label('الرئيسية', 'Home')}
          </button>
          <details
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }}
          >
            <summary className={`${navClass} ${inactiveClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              {label('جميع الأقسام', 'All categories')} <ChevronDown aria-hidden="true" size={16} />
            </summary>
            <ul className="absolute start-0 top-full z-10 max-h-72 w-64 overflow-y-auto rounded-xl border border-[var(--store-border)] bg-[var(--store-panel)] p-2 shadow-lg">
              {[allCategory, ...categories].map((category, index) => (
                <li key={`${index}:${category}`}>
                  <button type="button" onClick={(event) => {
                    const disclosure = event.currentTarget.closest('details');
                    if (disclosure) {
                      disclosure.open = false;
                      disclosure.querySelector('summary')?.focus();
                    }
                    chooseCategory(category);
                  }} className="w-full break-words rounded-lg px-3 py-2.5 text-start text-sm font-semibold hover:bg-[var(--store-soft)]">
                    {index === 0 ? label('كل المنتجات', 'All products') : category}
                  </button>
                </li>
              ))}
            </ul>
          </details>
          {categories.slice(0, 5).map((category) => (
            <button key={category} type="button" onClick={() => chooseCategory(category)} aria-pressed={selectedCategory === category} className={`${navClass} ${selectedCategory === category ? activeClass : inactiveClass}`}>
              <span className="max-w-28 truncate" title={category}>{category}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
