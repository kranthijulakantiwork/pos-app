"use client";

import type React from "react";
import {
  useState,
  useMemo,
  useCallback,
  memo,
  type RefObject,
  useRef,
  useEffect,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Icons } from "@/lib/pos/icons";
import type { Product, CartItem, SelectedModifier } from "@/lib/pos/types";
import { categories } from "@/lib/pos/sample-data"; // Updated import to use sample-data instead of categories file

interface ProductGridProps {
  products: Product[];
  onAddToCart: (item: CartItem) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchInputRef?: RefObject<HTMLInputElement>;
}

// Memoized product card for performance
const ProductCard = memo(function ProductCard({
  product,
  onSelect,
  style,
}: {
  product: Product;
  onSelect: (product: Product) => void;
  style?: React.CSSProperties;
}) {
  const lowStockThreshold = product.lowStockThreshold ?? 10;
  const isLowStock =
    product.inStock && product.stockQuantity <= lowStockThreshold;

  return (
    <button
      onClick={() => onSelect(product)}
      disabled={!product.inStock}
      style={style}
      className="flex flex-col p-3 bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-md transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] touch-manipulation focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      aria-label={`Add ${product.name} to cart, ${product.price.toFixed(
        2
      )} dollars${!product.inStock ? ", out of stock" : ""}`}
      aria-disabled={!product.inStock}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-medium text-card-foreground line-clamp-2 text-sm">
          {product.name}
        </h3>
        {!product.inStock && (
          <Badge
            variant="destructive"
            className="text-xs shrink-0"
            aria-label="Out of stock"
          >
            Out
          </Badge>
        )}
        {isLowStock && (
          <Badge
            variant="secondary"
            className="text-xs shrink-0 bg-yellow-500/15 text-yellow-700 hover:bg-yellow-500/25"
            aria-label="Low stock"
          >
            Low Stock
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2 mb-2 flex-1">
        {product.description}
      </p>
      <div className="flex items-center justify-between mt-auto">
        <span
          className="font-semibold text-primary"
          aria-label={`Price: ${product.price.toFixed(2)} dollars`}
        >
          ${product.price.toFixed(2)}
        </span>
        <div
          className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center"
          aria-hidden="true"
        >
          <Icons.Plus />
        </div>
      </div>
    </button>
  );
});

// Product modifier modal
function ProductModifierModal({
  product,
  onAdd,
  onClose,
}: {
  product: Product;
  onAdd: (item: CartItem) => void;
  onClose: () => void;
}) {
  const [selectedModifiers, setSelectedModifiers] = useState<
    Map<string, string[]>
  >(() => {
    const initialMap = new Map<string, string[]>();

    // Pre-select first option for required single-select modifiers (like Size -> Regular)
    product.modifiers?.forEach((modifier) => {
      if (
        modifier.required &&
        !modifier.multiSelect &&
        modifier.options.length > 0
      ) {
        // Select the first option (typically "Regular" or default option)
        initialMap.set(modifier.id, [modifier.options[0].id]);
      }
    });

    return initialMap;
  });
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Calculate total price with modifiers
  const totalPrice = useMemo(() => {
    let price = product.price;
    selectedModifiers.forEach((optionIds, modifierId) => {
      const modifier = product.modifiers?.find((m) => m.id === modifierId);
      if (modifier) {
        optionIds.forEach((optionId) => {
          const option = modifier.options.find((o) => o.id === optionId);
          if (option) {
            price += option.priceAdjustment;
          }
        });
      }
    });
    return price * quantity;
  }, [product, selectedModifiers, quantity]);

  const handleModifierChange = (
    modifierId: string,
    optionId: string,
    multiSelect: boolean
  ) => {
    setSelectedModifiers((prev) => {
      const newMap = new Map(prev);
      if (multiSelect) {
        const current = newMap.get(modifierId) || [];
        if (current.includes(optionId)) {
          newMap.set(
            modifierId,
            current.filter((id) => id !== optionId)
          );
        } else {
          newMap.set(modifierId, [...current, optionId]);
        }
      } else {
        newMap.set(modifierId, [optionId]);
      }
      return newMap;
    });
  };

  const handleAdd = () => {
    // Check required modifiers
    const missingRequired = product.modifiers?.filter(
      (m) => m.required && !selectedModifiers.get(m.id)?.length
    );
    if (missingRequired && missingRequired.length > 0) {
      alert(`Please select: ${missingRequired.map((m) => m.name).join(", ")}`);
      return;
    }

    const modifiers: SelectedModifier[] = [];
    selectedModifiers.forEach((optionIds, modifierId) => {
      const modifier = product.modifiers?.find((m) => m.id === modifierId);
      if (modifier && optionIds.length > 0) {
        const priceAdjustment = optionIds.reduce((sum, optionId) => {
          const option = modifier.options.find((o) => o.id === optionId);
          return sum + (option?.priceAdjustment || 0);
        }, 0);
        modifiers.push({
          modifierId,
          optionIds,
          priceAdjustment,
        });
      }
    });

    const unitPrice = totalPrice / quantity;
    const cartItem: CartItem = {
      id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      productId: product.id,
      product,
      quantity,
      selectedModifiers: modifiers,
      specialInstructions: specialInstructions || undefined,
      unitPrice,
      totalPrice,
    };

    onAdd(cartItem);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modifier-title"
    >
      <div className="bg-card rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border">
          <h2
            id="modifier-title"
            className="text-lg font-semibold text-card-foreground"
          >
            {product.name}
          </h2>
          <p className="text-sm text-muted-foreground">{product.description}</p>
        </div>

        <div className="p-4 space-y-4">
          {/* Modifiers */}
          {product.modifiers?.map((modifier) => (
            <fieldset key={modifier.id} className="space-y-2">
              <legend className="flex items-center gap-2">
                <span className="font-medium text-sm">{modifier.name}</span>
                {modifier.required && (
                  <Badge
                    variant="outline"
                    className="text-xs"
                    aria-label="Required field"
                  >
                    Required
                  </Badge>
                )}
              </legend>
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label={modifier.name}
              >
                {modifier.options.map((option) => {
                  const isSelected = selectedModifiers
                    .get(modifier.id)
                    ?.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      onClick={() =>
                        handleModifierChange(
                          modifier.id,
                          option.id,
                          modifier.multiSelect
                        )
                      }
                      className={`p-2 rounded-lg border text-sm text-left transition-colors touch-manipulation focus:outline-none focus:ring-2 focus:ring-ring ${
                        isSelected
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/50"
                      }`}
                      role={modifier.multiSelect ? "checkbox" : "radio"}
                      aria-checked={isSelected}
                      aria-label={`${option.name}${
                        option.priceAdjustment > 0
                          ? `, plus ${option.priceAdjustment.toFixed(
                              2
                            )} dollars`
                          : ""
                      }`}
                    >
                      <span>{option.name}</span>
                      {option.priceAdjustment > 0 && (
                        <span
                          className="text-muted-foreground ml-1"
                          aria-hidden="true"
                        >
                          +${option.priceAdjustment.toFixed(2)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {/* Special Instructions */}
          <div className="space-y-2">
            <label
              htmlFor="special-instructions"
              className="font-medium text-sm"
            >
              Special Instructions
            </label>
            <Input
              id="special-instructions"
              placeholder="Any special requests..."
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              aria-describedby="special-instructions-hint"
            />
            <span id="special-instructions-hint" className="sr-only">
              Enter any special instructions for this item
            </span>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm" id="quantity-label">
              Quantity
            </span>
            <div
              className="flex items-center gap-3"
              role="group"
              aria-labelledby="quantity-label"
            >
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8 bg-transparent touch-manipulation"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
              >
                -
              </Button>
              <span
                className="w-8 text-center font-medium"
                aria-live="polite"
                aria-atomic="true"
              >
                {quantity}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8 bg-transparent touch-manipulation"
                onClick={() => setQuantity(quantity + 1)}
                aria-label="Increase quantity"
              >
                +
              </Button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border flex gap-3">
          <Button
            variant="outline"
            className="flex-1 bg-transparent touch-manipulation"
            onClick={onClose}
            aria-label="Cancel and close"
          >
            Cancel
          </Button>
          <Button
            className="flex-1 touch-manipulation"
            onClick={handleAdd}
            aria-label={`Add to cart for ${totalPrice.toFixed(2)} dollars`}
          >
            Add ${totalPrice.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({
  products,
  onAddToCart,
  searchQuery,
  onSearchChange,
  searchInputRef,
}: ProductGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [containerHeight, setContainerHeight] = useState(600);
  const [containerWidth, setContainerWidth] = useState(0);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const filteredProducts = useMemo(() => {
    let filtered = products;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    return filtered;
  }, [products, searchQuery, selectedCategory]);

  const gridConfig = useMemo(() => {
    let columns = 2;
    if (containerWidth >= 1024) columns = 4;
    else if (containerWidth >= 640) columns = 3;

    const gap = 12; // 0.75rem = 12px
    const padding = 12; // p-3
    const availableWidth = containerWidth - padding * 2 - gap * (columns - 1);
    const cardWidth = Math.floor(availableWidth / columns);
    const cardHeight = 140; // Approximate card height

    const rows = Math.ceil(filteredProducts.length / columns);

    return { columns, cardWidth, cardHeight, gap, rows, padding };
  }, [containerWidth, filteredProducts.length]);

  useEffect(() => {
    const measureContainer = () => {
      if (gridContainerRef.current) {
        const rect = gridContainerRef.current.getBoundingClientRect();
        setContainerHeight(rect.height);
        setContainerWidth(rect.width);
      }
    };

    measureContainer();
    const resizeObserver = new ResizeObserver(measureContainer);
    if (gridContainerRef.current) {
      resizeObserver.observe(gridContainerRef.current);
    }

    return () => resizeObserver.disconnect();
  }, []);

  const [scrollTop, setScrollTop] = useState(0);
  const rowHeight = gridConfig.cardHeight + gridConfig.gap;
  const visibleRowStart = Math.max(0, Math.floor(scrollTop / rowHeight) - 1);
  const visibleRowEnd = Math.min(
    gridConfig.rows - 1,
    Math.ceil((scrollTop + containerHeight) / rowHeight) + 1
  );

  const virtualProducts = useMemo(() => {
    const items: Array<{ product: Product; style: React.CSSProperties }> = [];

    for (let row = visibleRowStart; row <= visibleRowEnd; row++) {
      const startIdx = row * gridConfig.columns;
      const endIdx = Math.min(
        startIdx + gridConfig.columns,
        filteredProducts.length
      );

      for (let i = startIdx; i < endIdx; i++) {
        const col = i % gridConfig.columns;
        const product = filteredProducts[i];

        items.push({
          product,
          style: {
            position: "absolute",
            top: `${row * rowHeight}px`,
            left: `${
              col * (gridConfig.cardWidth + gridConfig.gap) + gridConfig.padding
            }px`,
            width: `${gridConfig.cardWidth}px`,
            height: `${gridConfig.cardHeight}px`,
          },
        });
      }
    }

    return items;
  }, [filteredProducts, visibleRowStart, visibleRowEnd, gridConfig, rowHeight]);

  const totalHeight = gridConfig.rows * rowHeight;

  const handleScroll = useCallback(() => {
    if (gridContainerRef.current) {
      setScrollTop(gridContainerRef.current.scrollTop);
    }
  }, []);

  const handleProductSelect = useCallback(
    (product: Product) => {
      if (product.modifiers && product.modifiers.length > 0) {
        setSelectedProduct(product);
      } else {
        const cartItem: CartItem = {
          id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          productId: product.id,
          product,
          quantity: 1,
          selectedModifiers: [],
          unitPrice: product.price,
          totalPrice: product.price,
        };
        onAddToCart(cartItem);
      }
    },
    [onAddToCart]
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border">
        <div className="relative">
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Icons.Search />
          </div>
          <Input
            id="product-search"
            ref={searchInputRef}
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
            aria-label="Search products by name or description"
            aria-describedby="search-results-count"
          />
        </div>
        <span
          id="search-results-count"
          className="sr-only"
          role="status"
          aria-live="polite"
        >
          {filteredProducts.length} products found
        </span>
      </div>

      <nav
        className="flex gap-2 p-3 overflow-x-auto border-b border-border scroll-smooth-touch"
        aria-label="Product categories"
      >
        <Button
          variant={selectedCategory === null ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategory(null)}
          className="shrink-0 touch-manipulation"
          aria-pressed={selectedCategory === null}
          aria-label="Show all products"
        >
          All
        </Button>
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className="shrink-0 touch-manipulation"
            aria-pressed={selectedCategory === category}
            aria-label={`Show ${category} products`}
          >
            {category}
          </Button>
        ))}
      </nav>

      <div
        ref={gridContainerRef}
        className="flex-1 overflow-y-auto scroll-smooth-touch"
        onScroll={handleScroll}
        role="region"
        aria-label="Products"
      >
        <div
          className="relative"
          style={{ height: `${totalHeight}px`, minHeight: "100%" }}
        >
          {virtualProducts.map(({ product, style }) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={handleProductSelect}
              style={style}
            />
          ))}

          {filteredProducts.length === 0 && (
            <div
              className="flex flex-col items-center justify-center py-12 text-muted-foreground absolute inset-0"
              role="status"
              aria-live="polite"
            >
              <p>No products found</p>
            </div>
          )}
        </div>
      </div>

      {selectedProduct && (
        <ProductModifierModal
          product={selectedProduct}
          onAdd={onAddToCart}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
