'use client'

import type { Locale } from '@/types'
import { CustomSystemCostTool, StoreCostTool, WebsiteCostTool } from './CostCalculators'
import {
  BreakEvenTool,
  DiscountCalculatorTool,
  InstallmentsTool,
  ProfitMarginTool,
  SellingPriceTool,
  ShopNetProfitTool,
} from './CommerceCalculators'
import {
  DocumentGeneratorTool,
  ProductCatalogTool,
  QrCodeTool,
  WhatsAppLinkTool,
} from './UtilityGenerators'
import { ExcelTemplatesTool } from './ExcelTemplatesTool'
import { ReadyVsCustomTool, SoftwareNeedsTool } from './DecisionTools'
import { ExpenseBudgetTrackerTool } from './ExpenseBudgetTrackerTool'

export function ToolRenderer({ slug, locale }: { slug: string; locale: Locale }) {
  switch (slug) {
    case 'website-cost-calculator':
      return <WebsiteCostTool locale={locale} />
    case 'online-store-cost-calculator':
      return <StoreCostTool locale={locale} />
    case 'custom-system-cost-calculator':
      return <CustomSystemCostTool locale={locale} />
    case 'software-needs-assessment-tool':
      return <SoftwareNeedsTool locale={locale} />
    case 'ready-vs-custom-cost-comparison-tool':
      return <ReadyVsCustomTool locale={locale} />
    case 'shop-net-profit-calculator':
      return <ShopNetProfitTool locale={locale} />
    case 'profit-margin-calculator':
      return <ProfitMarginTool locale={locale} />
    case 'selling-price-calculator':
      return <SellingPriceTool locale={locale} />
    case 'discount-calculator':
      return <DiscountCalculatorTool locale={locale} />
    case 'interest-free-installments-calculator':
      return <InstallmentsTool locale={locale} />
    case 'break-even-calculator':
      return <BreakEvenTool locale={locale} />
    case 'qr-code-generator':
      return <QrCodeTool locale={locale} />
    case 'whatsapp-link-generator':
      return <WhatsAppLinkTool locale={locale} />
    case 'printable-invoice-generator':
      return <DocumentGeneratorTool locale={locale} kind="invoice" />
    case 'quotation-generator':
      return <DocumentGeneratorTool locale={locale} kind="quotation" />
    case 'product-catalog-builder':
      return <ProductCatalogTool locale={locale} />
    case 'inventory-excel-template':
      return <ExcelTemplatesTool locale={locale} kind="inventory" />
    case 'sales-excel-template':
      return <ExcelTemplatesTool locale={locale} kind="sales" />
    case 'expenses-excel-template':
      return <ExcelTemplatesTool locale={locale} kind="expenses" />
    case 'feasibility-study-template':
      return <ExcelTemplatesTool locale={locale} kind="feasibility" />
    case 'expense-budget-tracker':
      return <ExpenseBudgetTrackerTool locale={locale} />
    default:
      return null
  }
}
