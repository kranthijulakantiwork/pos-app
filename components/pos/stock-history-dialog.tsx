"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Product, InventoryTransaction } from "@/lib/pos/types";
import { format } from "date-fns";

interface StockHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product;
  getTransactions: (productId: string) => Promise<InventoryTransaction[]>;
}

export function StockHistoryDialog({
  open,
  onOpenChange,
  product,
  getTransactions,
}: StockHistoryDialogProps) {
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      getTransactions(product.id).then((data) => {
        // Sort by timestamp desc
        setTransactions(data.sort((a, b) => b.timestamp - a.timestamp));
        setLoading(false);
      });
    }
  }, [open, product.id, getTransactions]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Stock History: {product.name}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    Loading history...
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No history available
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>{format(tx.timestamp, "PP p")}</TableCell>
                    <TableCell className="capitalize">{tx.type}</TableCell>
                    <TableCell
                      className={
                        tx.quantity > 0 ? "text-green-600" : "text-red-600"
                      }
                    >
                      {tx.quantity > 0 ? "+" : ""}
                      {tx.quantity}
                    </TableCell>
                    <TableCell>{tx.reason || "-"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
