import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Locale } from '@/types'
import { buildBreadcrumbJsonLd } from '@/lib/seo'

export interface BreadcrumbItem {
  name: string
  path: string
}

interface BreadcrumbsProps {
  locale: Locale
  items: BreadcrumbItem[]
  /** Set false if the parent page already injects its own BreadcrumbList JSON-LD */
  includeJsonLd?: boolean
  className?: string
}

export function Breadcrumbs({
  locale,
  items,
  includeJsonLd = true,
  className = 'mb-6',
}: BreadcrumbsProps) {
  const isAr = locale === 'ar'
  const Sep = isAr ? ChevronLeft : ChevronRight
  const jsonLd = includeJsonLd ? buildBreadcrumbJsonLd(items) : null

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <nav
        aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
        className={className}
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#64768a] dark:text-[#96b0c7]">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1
            return (
              <li key={item.path} className="inline-flex items-center gap-1.5 min-w-0">
                {idx > 0 && (
                  <Sep size={13} className="text-[#96a6b2] shrink-0" aria-hidden="true" />
                )}
                {isLast ? (
                  <span
                    aria-current="page"
                    className="font-extrabold text-[#11263c] dark:text-white truncate max-w-[260px] sm:max-w-none"
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.path}
                    className="hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors py-1"
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
