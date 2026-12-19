import type { ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { PRODUCT_BADGES, productBadgeLabel, type ProductBadgeId } from '../../../shared/product-badges';

interface CatalogProductCardProps {
  name: string;
  category?: string;
  badge?: ProductBadgeId | null;
  isDark?: boolean;
  description?: string;
  image: string;
  fallbackImage: string;
  price: string;
  currency: string;
  list: boolean;
  isArabic: boolean;
  onOpen: () => void;
  controls: ReactNode;
}

export function CatalogProductCard({
  name, category, badge, isDark = false, description, image, fallbackImage, price, currency, list, isArabic, onOpen, controls,
}: CatalogProductCardProps) {
  const badgeStyle = badge ? (isDark ? PRODUCT_BADGES[badge].darkPillClass : PRODUCT_BADGES[badge].pillClass) : '';
  return (
    <article data-catalog-card className={[
      'store-catalog-card min-w-0 border border-[var(--store-border)] bg-[var(--store-panel)] p-1.5 sm:p-2.5 shadow-sm transition-shadow hover:shadow-md',
      list ? 'grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-3 md:grid-cols-[7rem_minmax(0,1fr)_10rem] lg:grid-cols-[9rem_minmax(0,1fr)_12rem] lg:gap-5' : 'flex flex-col',
    ].join(' ')}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={(isArabic ? 'معاينة ' : 'Quick view ') + name}
        className={[
          'relative block w-full overflow-hidden rounded-xl bg-[var(--store-image)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700',
          list ? 'aspect-square' : 'store-catalog-card-grid-media',
        ].join(' ')}
      >
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(event) => {
            if (event.currentTarget.getAttribute('src') !== fallbackImage) event.currentTarget.src = fallbackImage;
          }}
          className="absolute inset-0 h-full w-full object-contain"
        />
        {category && !list && <span className="absolute start-2 top-2 max-w-[65%] truncate rounded-full bg-[var(--store-action)] px-2.5 py-1 text-xs font-bold text-[var(--store-on-action)]">{category}</span>}
        {badge && !list && (
          <span
            data-product-badge={badge}
            className={`absolute bottom-2 start-2 max-w-[82%] truncate rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-sm ${badgeStyle}`}
          >
            {productBadgeLabel(badge, isArabic)}
          </span>
        )}
        <span className="absolute end-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white text-[#153e32] shadow-sm">
          <Eye size={17} aria-hidden="true" />
        </span>
      </button>
      <div className={list ? 'min-w-0' : 'px-1 pt-3'}>
        {list && (category || badge) && (
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            {category && <span className="text-xs font-semibold text-[var(--store-price)]">{category}</span>}
            {badge && (
              <span data-product-badge={badge} className={`rounded-full px-2 py-0.5 text-[10.5px] font-black ${badgeStyle}`}>
                {productBadgeLabel(badge, isArabic)}
              </span>
            )}
          </div>
        )}
        <h3 className="break-words text-sm font-black leading-snug sm:text-base text-[var(--store-ink)]">
          <button type="button" onClick={onOpen} className="text-start hover:text-[var(--store-price)] focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700">
            {name}
          </button>
        </h3>
        {list && description && <p className="mt-2 line-clamp-2 text-sm text-[var(--store-muted)]">{description}</p>}
      </div>
      <div className={list ? 'col-span-2 min-w-0 md:col-span-1' : 'mt-auto px-1 pb-1 pt-2'}>
        <p className="mb-2 flex flex-wrap items-baseline gap-x-1.5 break-words text-lg font-black sm:text-[25px] leading-none text-[var(--store-price)]">
          <bdi>{price}</bdi>
          <span className="text-sm font-bold">{currency}</span>
        </p>
        {controls}
      </div>
    </article>
  );
}
