import { Product } from '@/data/productsData';

export interface RevenueSummary {
  totalRevenue: number;
  totalSales: number;
  totalProducts: number;
}

export function calculateRevenue(
  products: Product[]
): RevenueSummary {
  const totalRevenue = products.reduce(
    (sum, p) => sum + p.price * p.sales,
    0
  );

  const totalSales = products.reduce(
    (sum, p) => sum + p.sales,
    0
  );

  return {
    totalRevenue,
    totalSales,
    totalProducts: products.length,
  };
}