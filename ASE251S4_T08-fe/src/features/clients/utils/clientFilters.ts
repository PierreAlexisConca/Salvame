import {
  CLIENT_STATES,
  isClientActive,
  STATUS_FILTERS,
  type StatusFilterType,
} from '../../../shared/types/domain';
import type { Client, ClientFormData, ClientPayload } from '../types';

/**
 * Transforma los datos de formulario al contrato estricto del payload de la API.
 */
export const buildClientPayload = (formData: ClientFormData): ClientPayload => ({
  ...formData,
  firstName: formData.businessName.trim(),
  fullName: formData.businessName.trim(),
  ruc: (formData.documentNumber || '').trim(),
  state: CLIENT_STATES.ACTIVE,
  active: true,
});

/**
 * Filtra la lista de clientes según término de búsqueda y filtro de estado.
 */
export const filterClients = (
  clients: Client[],
  searchTerm: string,
  filterActive: StatusFilterType
): Client[] => {
  const term = searchTerm.trim().toLowerCase();

  return clients.filter((c) => {
    const name = c.businessName || c.fullName || `${c.firstName || ''} ${c.lastName || ''}`;
    const doc = c.documentNumber || c.ruc || '';

    const matchesSearch =
      !term ||
      name.toLowerCase().includes(term) ||
      doc.toLowerCase().includes(term);

    const matchesStatus =
      filterActive === STATUS_FILTERS.ALL ||
      (filterActive === STATUS_FILTERS.ACTIVE && isClientActive(c)) ||
      (filterActive === STATUS_FILTERS.INACTIVE && !isClientActive(c));

    return matchesSearch && matchesStatus;
  });
};
