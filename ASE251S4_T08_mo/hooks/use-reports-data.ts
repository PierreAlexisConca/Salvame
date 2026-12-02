import { useEffect, useState, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { productService, agrochemicalService, orderService, customerService } from '../services';
import type { Product, Agrochemical, Order, Customer } from '../types';

export interface ReportsDataState {
  products: Product[];
  agrochemicals: Agrochemical[];
  orders: Order[];
  customers: Customer[];
  loading: boolean;
  refetch: () => Promise<void>;
}

/**
 * Hook reutilizable para cargar y refrescar los cuatro catálogos requeridos
 * para reportes y analíticas (productos, agroquímicos, pedidos y clientes).
 */
export function useReportsData(): ReportsDataState {
  const [products, setProducts] = useState<Product[]>([]);
  const [agrochemicals, setAgrochemicals] = useState<Agrochemical[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [productsData, agrochemicalsData, ordersData, customersData] =
        await Promise.allSettled([
          productService.getAll(),
          agrochemicalService.getAll(),
          orderService.getAll(),
          customerService.getAll(),
        ]);

      if (!mountedRef.current) return;

      const failures = [productsData, agrochemicalsData, ordersData, customersData].filter(
        (result) => result.status === 'rejected'
      );
      if (failures.length > 0) {
        Alert.alert('Error', 'No se pudieron cargar todos los datos del reporte.');
      }

      if (productsData.status === 'fulfilled') setProducts(productsData.value);
      if (agrochemicalsData.status === 'fulfilled') setAgrochemicals(agrochemicalsData.value);
      if (ordersData.status === 'fulfilled') setOrders(ordersData.value);
      if (customersData.status === 'fulfilled') setCustomers(customersData.value);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAllData();
    return () => {
      mountedRef.current = false;
    };
  }, [loadAllData]);

  return {
    products,
    agrochemicals,
    orders,
    customers,
    loading,
    refetch: loadAllData,
  };
}

export default useReportsData;
