'use client';
import { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { generateMLDataset, OrderData } from '../data/ordersData';
import { Product } from '../data/productsData';

interface DashboardContextValue {
  orders: OrderData[];
  products: Product[];
  loadingProducts: boolean;
  refreshProducts: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const orders = useMemo(() => generateMLDataset(), []);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setProducts(data);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <DashboardContext.Provider
      value={{
        orders,
        products,
        loadingProducts,
        refreshProducts: fetchProducts,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export const useDashboardData = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    return {
      orders: [] as OrderData[],
      products: [] as Product[],
      loadingProducts: false,
      refreshProducts: async () => {},
    };
  }
  return ctx;
};