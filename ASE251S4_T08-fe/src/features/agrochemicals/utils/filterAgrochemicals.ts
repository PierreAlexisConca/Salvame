import { STATUS_FILTERS, type StatusFilterType } from '../../../shared/types/domain';
import type { Agrochemical } from '../types';

/**
 * Función pura para el filtrado de agroquímicos por búsqueda, categoría y estado.
 */
export const filterAgrochemicals = (
  items: Agrochemical[],
  searchTerm: string,
  filterCategory: string,
  filterActive: StatusFilterType,
): Agrochemical[] => {
  const term = searchTerm.trim().toLowerCase();

  return items.filter((item) => {
    const matchesSearch =
      !term ||
      item.commercialName.toLowerCase().includes(term) ||
      item.activeIngredient.toLowerCase().includes(term) ||
      (item.senasaRegistrationNumber &&
        item.senasaRegistrationNumber.toLowerCase().includes(term));

    const matchesCategory =
      filterCategory === 'ALL' || item.category === filterCategory;

    const isActive = item.active !== false;
    const matchesActive =
      filterActive === STATUS_FILTERS.ALL ||
      (filterActive === STATUS_FILTERS.ACTIVE && isActive) ||
      (filterActive === STATUS_FILTERS.INACTIVE && !isActive);

    return matchesSearch && matchesCategory && matchesActive;
  });
};
