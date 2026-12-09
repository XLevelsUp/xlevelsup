/**
 * Database helper functions for service billing & tax invoices (Supabase)
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import { handleDatabaseError } from './error-handler';
import type { Order, OrderItem, PaymentMethod } from '@/types/billing';

export { GST_RATE, computeGstBreakdown } from '@/lib/billing-tax';

export async function createOrder(order: {
  client_name: string;
  payment_method: PaymentMethod;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  grand_total: number;
  notes: string | null;
  created_by: number;
}): Promise<Order> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .insert({
        ...order,
        status: 'delivered',
        payment_status: 'completed',
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    throw handleDatabaseError(error, 'create order');
  }
}

export async function createOrderItems(
  orderId: number,
  items: Array<{ description: string; quantity: number; rate: number }>,
): Promise<OrderItem[]> {
  const { data, error } = await supabase
    .from('order_items')
    .insert(items.map((item) => ({ ...item, order_id: orderId })))
    .select();

  if (error) throw error;
  return data || [];
}

/**
 * Update an existing invoice's editable fields — deliberately excludes
 * invoice_number and client_name, which stay fixed once an invoice exists.
 */
export async function updateOrder(
  orderId: number,
  patch: {
    payment_method: PaymentMethod;
    taxable_value: number;
    cgst_amount: number;
    sgst_amount: number;
    grand_total: number;
    notes: string | null;
  },
): Promise<Order> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    throw handleDatabaseError(error, 'update order');
  }
}

/**
 * Swap an order's line items wholesale — simpler and safer than diffing
 * individual rows, and nothing else references order_items by id.
 */
export async function replaceOrderItems(
  orderId: number,
  items: Array<{ description: string; quantity: number; rate: number }>,
): Promise<OrderItem[]> {
  try {
    const { error: deleteError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', orderId);
    if (deleteError) throw deleteError;

    const { data, error } = await supabase
      .from('order_items')
      .insert(items.map((item) => ({ ...item, order_id: orderId })))
      .select();

    if (error) throw error;
    return data || [];
  } catch (error) {
    throw handleDatabaseError(error, 'update order items');
  }
}

/**
 * Rollback helper: remove an order created earlier in the same checkout
 * if a later step (line items) fails.
 */
export async function deleteOrder(orderId: number): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) {
    console.error(`Rollback failed to delete order ${orderId}:`, error);
  }
}

/**
 * Link an invoice back to the client_transactions row that was
 * auto-created for it, once that finance-ledger sync succeeds.
 */
export async function linkOrderTransaction(
  orderId: number,
  transactionId: number,
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ linked_transaction_id: transactionId })
    .eq('id', orderId);

  if (error) throw error;
}

/**
 * Find the order (if any) already invoicing a given financial_ledger row —
 * used to make "generate invoice for this transaction" idempotent instead
 * of creating a duplicate invoice on a second click.
 */
export async function getOrderIdByLinkedTransaction(transactionId: number): Promise<number | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('id')
    .eq('linked_transaction_id', transactionId)
    .maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

/**
 * Find an invoice that already exists for a ledger row but was never linked
 * to it, such as one raised from the Billing Terminal whose number was
 * entered as the row's reference number. Only orders with no linked
 * transaction count. An order already linked to a different row belongs to
 * that row.
 */
export async function getUnlinkedOrderIdByInvoiceNumber(invoiceNumber: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('id')
    .eq('invoice_number', invoiceNumber)
    .is('linked_transaction_id', null)
    .maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

/**
 * Map of financial_ledger id → invoice number, for every ledger row that
 * already has an invoice. The Finances screen uses it to offer "View
 * Invoice" instead of "Generate Invoice" once an invoice exists.
 */
export async function getInvoiceNumbersByLinkedTransaction(): Promise<Record<number, string>> {
  const { data, error } = await supabase
    .from('orders')
    .select('linked_transaction_id, invoice_number')
    .not('linked_transaction_id', 'is', null);

  if (error) throw error;

  const map: Record<number, string> = {};
  for (const row of data || []) {
    if (row.linked_transaction_id != null) map[row.linked_transaction_id] = row.invoice_number;
  }
  return map;
}

/**
 * List past invoices (newest first), optionally filtered by month
 * (YYYY-MM) and/or a case-insensitive client-name search.
 */
export async function getOrders(filters?: {
  month?: string;
  clientName?: string;
}): Promise<Order[]> {
  try {
    let query = supabase.from('orders').select('*');

    if (filters?.month) {
      const startDate = `${filters.month}-01`;
      const nextMonth = new Date(`${filters.month}-01`);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const nextMonthStr = nextMonth.toISOString().slice(0, 10);
      query = query.gte('created_at', startDate).lt('created_at', nextMonthStr);
    }

    if (filters?.clientName) {
      query = query.ilike('client_name', `%${filters.clientName}%`);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (error) {
    throw handleDatabaseError(error, 'fetch orders');
  }
}

/**
 * Fetch a single invoice with its line items — used to reconstruct a
 * printable/downloadable receipt for a past invoice.
 */
export async function getOrderWithItems(
  orderId: number,
): Promise<{ order: Order; items: OrderItem[] } | null> {
  try {
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (orderError) throw orderError;
    if (!order) return null;

    const { data: items, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId)
      .order('id', { ascending: true });

    if (itemsError) throw itemsError;

    return { order, items: items || [] };
  } catch (error) {
    throw handleDatabaseError(error, 'fetch invoice');
  }
}
