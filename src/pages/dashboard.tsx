import { PageMeta } from '@/components/seo/page-meta';
import { PageContainer } from '@/components/layout/page-container';
import { useDashboardData } from '@/features/dashboard/hooks/use-dashboard-data';
import { DashboardOverviewBar } from '@/features/dashboard/components/dashboard-overview-bar';
import { DashboardTopKpiStrip } from '@/features/dashboard/components/dashboard-top-kpi-strip';
import { DashboardSalesPurchasesChart } from '@/features/dashboard/components/dashboard-sales-purchases-chart';
import { DashboardCategoryPieCard } from '@/features/dashboard/components/dashboard-category-pie-card';
import { DashboardRecentInvoicesTable } from '@/features/dashboard/components/dashboard-recent-invoices-table';
import { DashboardStockHistoryCard } from '@/features/dashboard/components/dashboard-stock-history-card';
import { DashboardPaymentsLineChart } from '@/features/dashboard/components/dashboard-payments-line-chart';
import { DashboardStockAlertCard } from '@/features/dashboard/components/dashboard-stock-alert-card';

export function DashboardPage() {
  const {
    productSummary,
    isSummaryLoading,
    movements,
    isMovementsLoading,
    monthlyMovements,
    isMonthlyLoading,
  } = useDashboardData();

  const analyticsMovements =
    monthlyMovements.length > 0 ? monthlyMovements : movements;

  const isLoading =
    (isMovementsLoading && !movements.length) ||
    (isSummaryLoading && !productSummary);

  return (
    <PageContainer className='space-y-5 pb-24 lg:pb-8'>
      <PageMeta
        title='Dashboard'
        description='Overview of inventory KPIs, sales analytics, top sellers, and stock alerts.'
      />

      <DashboardOverviewBar />

      {/* 1. Top 4 Pastel KPI Summary Strip */}
      <DashboardTopKpiStrip
        movements={analyticsMovements}
        productSummary={productSummary}
        isLoading={isLoading}
      />

      {/* 2. Sales & Purchases Grouped Bar Chart + Category Breakdown Pie */}
      <div className='grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch'>
        <div className='lg:col-span-8 min-w-0'>
          <DashboardSalesPurchasesChart
            movements={analyticsMovements}
            isLoading={isMonthlyLoading}
          />
        </div>
        <div className='lg:col-span-4 min-w-0'>
          <DashboardCategoryPieCard
            movements={analyticsMovements}
            productSummary={productSummary}
          />
        </div>
      </div>

      {/* 3. Recent Activity Table + Stock History KPI Stack */}
      <div className='grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch'>
        <div className='lg:col-span-8 min-w-0'>
          <DashboardRecentInvoicesTable
            movements={movements}
            isLoading={isMovementsLoading && !movements.length}
          />
        </div>
        <div className='lg:col-span-4 min-w-0'>
          <DashboardStockHistoryCard movements={analyticsMovements} />
        </div>
      </div>

      {/* 4. Cash Flow Dual-Line Chart + Stock Alert List */}
      <div className='grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch'>
        <div className='lg:col-span-8 min-w-0'>
          <DashboardPaymentsLineChart movements={analyticsMovements} />
        </div>
        <div className='lg:col-span-4 min-w-0'>
          <DashboardStockAlertCard />
        </div>
      </div>
    </PageContainer>
  );
}

export default DashboardPage;
