import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { movementService, productService } from '@/services';
import { formatDate } from '@/utils/date';
import {
  calculateProductReport,
  calculateReportSummary,
  filterMovementsByMonth,
  getAvailableMonths,
} from '@/features/report/utils/report-calculator';
import {
  exportReportToCsv,
  exportReportToExcel,
  exportProductInToExcel,
  exportNewProductToExcel,
} from '@/features/report/utils/excel-export';
import { exportTodaySalesToCsv } from '@/features/report/utils/today-sales-export';
export function useReport() {
  const currentMonthStr = formatDate(new Date(), 'yyyy-MM');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    data: rawMovements = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['report-movements'],
    queryFn: () => movementService.getAll(),
  });

  const monthOptions = useMemo(() => {
    return getAvailableMonths(rawMovements);
  }, [rawMovements]);

  const activeMonth = useMemo(() => {
    if (selectedMonth === 'ALL') return 'ALL';
    const exists = monthOptions.some((m) => m.value === selectedMonth);
    if (!exists && monthOptions.length > 1) {
      return monthOptions[1].value;
    }
    return selectedMonth;
  }, [selectedMonth, monthOptions]);

  const monthlyMovements = useMemo(() => {
    return filterMovementsByMonth(rawMovements, activeMonth);
  }, [rawMovements, activeMonth]);

  const summary = useMemo(() => {
    return calculateReportSummary(monthlyMovements);
  }, [monthlyMovements]);

  const allProductReports = useMemo(() => {
    return calculateProductReport(monthlyMovements);
  }, [monthlyMovements]);

  const filteredProductReports = useMemo(() => {
    if (!searchQuery.trim()) return allProductReports;
    const query = searchQuery.toLowerCase();
    return allProductReports.filter(
      (p) =>
        p.productName.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query),
    );
  }, [allProductReports, searchQuery]);

  const activeMonthLabel = useMemo(() => {
    const found = monthOptions.find((m) => m.value === activeMonth);
    return found ? found.label : activeMonth;
  }, [monthOptions, activeMonth]);

  const handleExportExcel = async (password?: string) => {
    try {
      await exportReportToExcel(
        summary,
        filteredProductReports,
        monthlyMovements,
        activeMonthLabel,
        password,
      );
    } catch (err) {
      console.error('Error exporting report to Excel:', err);
    }
  };

  const handleExportCsv = async (password?: string) => {
    try {
      await exportReportToCsv(
        filteredProductReports,
        activeMonthLabel,
        password,
      );
    } catch (err) {
      console.error('Error exporting report to CSV:', err);
    }
  };

  const handleExportTodayCsv = async (password?: string) => {
    try {
      await exportTodaySalesToCsv(rawMovements, password);
    } catch (err) {
      console.error('Error exporting today sales to CSV:', err);
    }
  };

  const handleExportProductInExcel = async (password?: string) => {
    try {
      await exportProductInToExcel(
        monthlyMovements,
        activeMonthLabel,
        password,
      );
    } catch (err) {
      console.error('Error exporting product-in report to Excel:', err);
    }
  };

  const handleExportNewProductExcel = async (password?: string) => {
    try {
      const response = await productService.getAll({ limit: 10000 });
      const products = response.data || [];
      let filtered = products;
      if (activeMonth !== 'ALL') {
        filtered = products.filter(
          (p) => p.createdAt && p.createdAt.startsWith(activeMonth),
        );
      }
      await exportNewProductToExcel(filtered, activeMonthLabel, password);
    } catch (err) {
      console.error('Error exporting new products:', err);
    }
  };

  return {
    isLoading,
    error,
    refetch,
    selectedMonth: activeMonth,
    setSelectedMonth,
    searchQuery,
    setSearchQuery,
    monthOptions,
    activeMonthLabel,
    summary,
    productReports: filteredProductReports,
    monthlyMovements,
    rawMovements,
    handleExportExcel,
    handleExportCsv,
    handleExportTodayCsv,
    handleExportProductInExcel,
    handleExportNewProductExcel,
  };
}
