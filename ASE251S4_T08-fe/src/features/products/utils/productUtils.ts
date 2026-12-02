import { STATUS_FILTERS, type StatusFilterType } from '../../../shared/types/domain';
import type { Product } from '../types';

/**
 * Filtra la lista de productos por término de búsqueda y estado activo/inactivo.
 */
export const filterProducts = (
  products: Product[],
  searchTerm: string,
  filterState: StatusFilterType,
): Product[] => {
  const cleanSearch = searchTerm.trim().toLowerCase();

  return products.filter((prod) => {
    const name = prod.name ?? '';
    const category = prod.category ?? '';
    const code = prod.code ?? '';

    const matchesSearch =
      !cleanSearch ||
      name.toLowerCase().includes(cleanSearch) ||
      category.toLowerCase().includes(cleanSearch) ||
      code.toLowerCase().includes(cleanSearch);

    const isActive = prod.active !== false;
    const matchesState =
      filterState === STATUS_FILTERS.ALL ||
      (filterState === STATUS_FILTERS.ACTIVE && isActive) ||
      (filterState === STATUS_FILTERS.INACTIVE && !isActive);

    return matchesSearch && matchesState;
  });
};

/**
 * Determina si un producto tiene stock crítico o por debajo del mínimo establecido.
 */
export const isProductLowStock = (product: Product): boolean => {
  const stock = product.currentStock ?? 0;
  const minStock = product.minimumStock ?? 0;
  return minStock > 0 && stock <= minStock;
};

/**
 * Obtiene el nombre visual de un producto con valor de respaldo seguro.
 */
export const getProductDisplayName = (product?: Product | null): string => {
  return product?.name?.trim() || 'Producto';
};
