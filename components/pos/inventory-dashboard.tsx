"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, History, Plus, AlertTriangle } from "lucide-react";
import type { Product } from "@/lib/pos/types";
import { ReceiveStockDialog } from "./receive-stock-dialog";
import { StockHistoryDialog } from "./stock-history-dialog";

interface InventoryDashboardProps {
  products: Product[];
  onUpdateStock: (
    productId: string,
    quantity: number,
    reason?: string
  ) => Promise<void>;
  getTransactions: (productId: string) => Promise<any[]>;
}

export function InventoryDashboard({
  products,
  onUpdateStock,
  getTransactions,
}: InventoryDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleReceiveStock = (product: Product) => {
    setSelectedProduct(product);
    setIsReceiveOpen(true);
  };

  const handleViewHistory = (product: Product) => {
    setSelectedProduct(product);
    setIsHistoryOpen(true);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 border-b border-border flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search inventory..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Stock Level</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.map((product) => {
              const lowStockThreshold = product.lowStockThreshold ?? 10;
              const isLowStock = product.stockQuantity <= lowStockThreshold;

              return (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell>{product.category}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {product.stockQuantity}
                      {isLowStock && (
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {product.inStock ? (
                      <Badge
                        variant={isLowStock ? "secondary" : "default"}
                        className={
                          isLowStock
                            ? "bg-yellow-500/15 text-yellow-700 hover:bg-yellow-500/25"
                            : "bg-green-500/15 text-green-700 hover:bg-green-500/25"
                        }
                      >
                        {isLowStock ? "Low Stock" : "In Stock"}
                      </Badge>
                    ) : (
                      <Badge variant="destructive">Out of Stock</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewHistory(product)}
                      >
                        <History className="w-4 h-4 mr-2" />
                        History
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleReceiveStock(product)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Receive
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {selectedProduct && (
        <>
          <ReceiveStockDialog
            open={isReceiveOpen}
            onOpenChange={setIsReceiveOpen}
            product={selectedProduct}
            onConfirm={async (qty, reason) => {
              await onUpdateStock(selectedProduct.id, qty, reason);
            }}
          />
          <StockHistoryDialog
            open={isHistoryOpen}
            onOpenChange={setIsHistoryOpen}
            product={selectedProduct}
            getTransactions={getTransactions}
          />
        </>
      )}
    </div>
  );
}
