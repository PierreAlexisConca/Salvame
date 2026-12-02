/**
 * Selector de productos con búsqueda en tiempo real.
 * Implementa el patrón accesible combobox WAI-ARIA con soporte de teclado (Escape, Flechas, Enter).
 */
import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { Search, Package, X, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../../../shared/utils/formatDate';
import type { Product } from '../../products/types';

interface ProductSelectorProps {
  products: Product[];
  onSelect: (product: Product) => void;
  disabledProductIds?: string[];
  disabled?: boolean;
  inputId?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}

const getProductStock = (p: Product): number => p.currentStock ?? 0;
const getProductPrice = (p: Product): number => p.unitPrice ?? 0;
const getProductName = (p: Product): string => p.name ?? '—';
const getProductUnit = (p: Product): string => p.unitMeasure ?? '—';
const getProductCode = (p: Product): string => p.code ?? '—';

export const ProductSelector = ({
  products,
  onSelect,
  disabledProductIds = [],
  disabled = false,
  inputId = 'order-product-search',
  ariaInvalid = false,
  ariaDescribedBy,
}: ProductSelectorProps) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Cerrar al hacer clic fuera del componente
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Solo productos activos y con precio válido
  const availableProducts = products.filter((p) => {
    const isActive = p.active !== false;
    const hasPrice = getProductPrice(p) > 0;
    return isActive && hasPrice;
  });

  const filtered = availableProducts.filter((p) => {
    if (!query.trim()) return true;
    const term = query.toLowerCase();
    return (
      getProductName(p).toLowerCase().includes(term) ||
      getProductCode(p).toLowerCase().includes(term) ||
      (p.category ?? '').toLowerCase().includes(term)
    );
  });

  const selectableProducts = filtered.filter((p) => {
    const isAdded = p.id ? disabledProductIds.includes(p.id) : false;
    const noStock = getProductStock(p) <= 0;
    return !isAdded && !noStock;
  });

  const handleSelect = (product: Product) => {
    if (!product.id) return;
    if (disabledProductIds.includes(product.id)) return;
    onSelect(product);
    setQuery('');
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex((prev) =>
          prev < selectableProducts.length - 1 ? prev + 1 : 0
        );
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(selectableProducts.length - 1);
      } else {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : selectableProducts.length - 1
        );
      }
      return;
    }

    if (e.key === 'Enter') {
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < selectableProducts.length) {
        e.preventDefault();
        handleSelect(selectableProducts[highlightedIndex]);
      }
    }
  };

  const activeOptionId =
    isOpen && highlightedIndex >= 0 && selectableProducts[highlightedIndex]?.id
      ? `product-opt-${selectableProducts[highlightedIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls="product-selector-listbox"
          aria-activedescendant={activeOptionId}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          aria-label="Buscar producto por nombre o código"
          placeholder={disabled ? 'Selector deshabilitado...' : 'Buscar producto por nombre o código...'}
          value={query}
          disabled={disabled}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          className={`w-full bg-slate-950 border rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            ariaInvalid ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
              setHighlightedIndex(-1);
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            aria-label="Limpiar búsqueda"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown de resultados accesible */}
      {isOpen && !disabled && (
        <div
          id="product-selector-listbox"
          role="listbox"
          aria-label="Resultados de búsqueda de productos"
          className="absolute z-30 mt-1.5 w-full bg-slate-900 border border-slate-700 rounded-xl shadow-2xl shadow-slate-950 max-h-64 overflow-y-auto"
        >
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <Package className="w-6 h-6 text-slate-600" />
              {query ? `Sin resultados para "${query}"` : 'No hay productos disponibles'}
            </div>
          ) : (
            filtered.map((product) => {
              const alreadyAdded = product.id ? disabledProductIds.includes(product.id) : false;
              const stock = getProductStock(product);
              const price = getProductPrice(product);
              const name = getProductName(product);
              const unit = getProductUnit(product);
              const code = getProductCode(product);
              const noStock = stock <= 0;
              const isSelectable = !alreadyAdded && !noStock;
              const itemIndex = isSelectable ? selectableProducts.indexOf(product) : -1;
              const isHighlighted = itemIndex === highlightedIndex;

              return (
                <div
                  key={product.id}
                  id={`product-opt-${product.id}`}
                  role="option"
                  aria-selected={isHighlighted}
                  aria-disabled={!isSelectable}
                  onClick={() => {
                    if (isSelectable) handleSelect(product);
                  }}
                  onMouseEnter={() => {
                    if (isSelectable) setHighlightedIndex(itemIndex);
                  }}
                  className={`w-full text-left px-4 py-3 border-b border-slate-800/60 last:border-0 transition-colors select-none ${
                    !isSelectable
                      ? 'opacity-40 cursor-not-allowed'
                      : isHighlighted
                        ? 'bg-emerald-950/40 text-emerald-200 cursor-pointer'
                        : 'hover:bg-slate-800/60 cursor-pointer'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-white truncate">{name}</span>
                        {code !== '—' && (
                          <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                            {code}
                          </span>
                        )}
                        {alreadyAdded && (
                          <span className="text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            Ya agregado
                          </span>
                        )}
                        {noStock && !alreadyAdded && (
                          <span className="text-[10px] text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> Sin stock
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        Stock: {stock} {unit} · {formatCurrency(price)}
                      </span>
                    </div>
                    <span className="text-xs text-emerald-400 font-semibold whitespace-nowrap shrink-0">
                      {formatCurrency(price)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default ProductSelector;
