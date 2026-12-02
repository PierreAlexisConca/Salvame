import { useState, useMemo, useCallback, useRef } from 'react';
import { formatIsoDateToDdMmYyyy, getLocalDateString } from '../../../shared/utils/dateUtils';
import { validateOrder, REGEX_DATE } from '../../../shared/utils/validators';
import { ORDER_STATUS } from '../../../shared/types/domain';
import type { ClientCatalogItem, ProductCatalogItem } from '../../../shared/services/catalogService';
import type {
  OrderHeader,
  OrderDetail,
  OrderFormErrors,
  OrderPayload,
} from '../types';

export const getClientDisplayName = (c: ClientCatalogItem): string =>
  c.businessName ?? c.fullName ?? ([c.firstName, c.lastName].filter(Boolean).join(' ') || '—');

const getProductStock = (p: ProductCatalogItem): number => p.currentStock ?? 0;
const getProductPrice = (p: ProductCatalogItem): number => p.unitPrice ?? 0;
const getProductName = (p: ProductCatalogItem): string => p.name ?? '—';
const getProductUnit = (p: ProductCatalogItem): string => p.unitMeasure ?? '';
const getProductCode = (p: ProductCatalogItem): string => p.code ?? '';

const INITIAL_HEADER: OrderHeader = {
  clientId: '',
  clientName: '',
  orderDate: getLocalDateString(),
  status: ORDER_STATUS.PENDING,
  observations: '',
};

const INITIAL_ERRORS: OrderFormErrors = {
  detailErrors: {},
};

interface UseOrderFormParams {
  clients: ClientCatalogItem[];
  submitting: boolean;
  onSubmit: (
    payload: OrderPayload,
    clientName: string,
    productMeta: Array<{
      productId: string;
      productName: string;
      productCode: string;
      unitMeasure: string;
      availableStock: number;
      unitPrice: number;
    }>
  ) => Promise<void>;
  onCancel: () => void;
}

export const useOrderForm = ({
  clients,
  submitting,
  onSubmit,
  onCancel,
}: UseOrderFormParams) => {
  const [header, setHeader] = useState<OrderHeader>(INITIAL_HEADER);
  const [details, setDetails] = useState<OrderDetail[]>([]);
  const [errors, setErrors] = useState<OrderFormErrors>(INITIAL_ERRORS);
  const isSubmittingRef = useRef(false);

  const addedProductIds = useMemo(() => details.map((d) => d.productId), [details]);

  const validate = useCallback((): boolean => {
    const newErrors: OrderFormErrors = { detailErrors: {} };
    let valid = true;

    // Validación mediante validador formal de dominio
    const orderValidationError = validateOrder({
      clientId: header.clientId,
      orderDate: header.orderDate,
      details: details.map((d) => ({
        productId: d.productId,
        quantity: d.quantity,
        unitPrice: d.unitPrice,
      })),
    });

    if (!header.clientId) {
      newErrors.clientId = 'Selecciona un cliente';
      valid = false;
    }

    if (!header.orderDate) {
      newErrors.orderDate = 'La fecha del pedido es obligatoria';
      valid = false;
    } else if (!REGEX_DATE.test(header.orderDate) || Number.isNaN(Date.parse(header.orderDate))) {
      newErrors.orderDate = 'La fecha debe tener un formato válido (AAAA-MM-DD)';
      valid = false;
    }

    if (details.length === 0) {
      newErrors.details = orderValidationError ?? 'Agrega al menos un producto al pedido';
      valid = false;
    }

    for (const d of details) {
      if (!Number.isInteger(d.quantity) || d.quantity <= 0) {
        newErrors.detailErrors[d.productId] = 'La cantidad debe ser un entero mayor a 0';
        valid = false;
      } else if (d.quantity > d.availableStock) {
        newErrors.detailErrors[d.productId] = `Cantidad supera el stock disponible (${d.availableStock})`;
        valid = false;
      }
      if (d.unitPrice <= 0) {
        newErrors.detailErrors[d.productId] = 'El producto no tiene precio válido';
        valid = false;
      }
    }

    setErrors(newErrors);
    return valid;
  }, [header, details]);

  const hasErrors = useMemo(() => {
    return !!(
      errors.clientId ||
      errors.orderDate ||
      errors.details ||
      Object.keys(errors.detailErrors).length > 0
    );
  }, [errors]);

  const handleHeaderChange = <K extends keyof OrderHeader>(key: K, value: OrderHeader[K]) => {
    setHeader((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleClientChange = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    setHeader((prev) => ({
      ...prev,
      clientId,
      clientName: client ? getClientDisplayName(client) : '',
    }));
    setErrors((prev) => ({ ...prev, clientId: undefined }));
  };

  const handleAddProduct = (product: ProductCatalogItem) => {
    if (!product.id) return;
    const existing = details.find((d) => d.productId === product.id);
    if (existing) {
      setDetails((prev) =>
        prev.map((d) =>
          d.productId === product.id
            ? { ...d, quantity: Math.min(d.quantity + 1, d.availableStock) }
            : d
        )
      );
      return;
    }

    const stock = getProductStock(product);
    const price = getProductPrice(product);
    if (stock <= 0 || price <= 0) return;

    const newDetail: OrderDetail = {
      productId: product.id,
      productCode: getProductCode(product),
      productName: getProductName(product),
      unitMeasure: getProductUnit(product),
      unitPrice: price,
      availableStock: stock,
      quantity: 1,
    };
    setDetails((prev) => [...prev, newDetail]);
    setErrors((prev) => ({ ...prev, details: undefined }));
  };

  const handleQuantityChange = (productId: string, quantity: number) => {
    setDetails((prev) =>
      prev.map((d) => (d.productId === productId ? { ...d, quantity } : d))
    );
    setErrors((prev) => {
      const { [productId]: _removed, ...rest } = prev.detailErrors;
      return { ...prev, detailErrors: rest };
    });
  };

  const handleRemoveProduct = (productId: string) => {
    setDetails((prev) => prev.filter((d) => d.productId !== productId));
    setErrors((prev) => {
      const { [productId]: _removed, ...rest } = prev.detailErrors;
      return { ...prev, detailErrors: rest };
    });
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (isSubmittingRef.current || submitting) return;

    isSubmittingRef.current = true;
    try {
      const payload: OrderPayload = {
        customerId: header.clientId,
        orderDate: header.orderDate || undefined,
        estimatedDeliveryDate: header.orderDate ? formatIsoDateToDdMmYyyy(header.orderDate) : undefined,
        remarks: header.observations.trim() || undefined,
        details: details.map((d) => ({
          productId: d.productId,
          quantity: d.quantity,
        })),
      };

      const productMeta = details.map((d) => ({
        productId: d.productId,
        productName: d.productName,
        productCode: d.productCode,
        unitMeasure: d.unitMeasure,
        availableStock: d.availableStock,
        unitPrice: d.unitPrice,
      }));

      await onSubmit(payload, header.clientName, productMeta);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleCancel = () => {
    setHeader(INITIAL_HEADER);
    setDetails([]);
    setErrors(INITIAL_ERRORS);
    onCancel();
  };

  return {
    header,
    details,
    errors,
    hasErrors,
    addedProductIds,
    handleHeaderChange,
    handleClientChange,
    handleAddProduct,
    handleQuantityChange,
    handleRemoveProduct,
    handleSubmit,
    handleCancel,
  };
};

export default useOrderForm;
