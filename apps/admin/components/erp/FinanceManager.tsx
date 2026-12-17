'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Table, TableRow, TableCell, SortSelect } from './Table';
import { useTableSort } from './useTableSort';
import { dateSortValue } from '@/lib/table-sort';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import FinanceForm from './FinanceForm';
import CompanyAccountManager from './CompanyAccountManager';
import InvoiceReceiptModal from './InvoiceReceiptModal';
import { DeleteIcon } from './ActionIcons';
import MonthPicker from './MonthPicker';
import SensitiveValue from './SensitiveValue';
import DeleteConfirmButton from './DeleteConfirmButton';
import {
  PageHeader,
  PageTabs,
  FilterField,
  FIELD_CLASS,
  FILTER_GRID_CLASS,
  PRIMARY_ACTION_CLASS,
  SECONDARY_ACTION_CLASS,
} from './PageChrome';
import { StatTile, BarBreakdown, TrendChart, type BarBreakdownItem } from './charts/FinanceCharts';
import type { FinancialLedgerEntry, Employee, CompanyAccount, Client } from '@/types/erp';
import type { ReceiptData } from '@/types/billing';
import { formatCurrency, formatDisplayDate } from '@/lib/erp/utils';
import { toast } from '@/lib/toast';
import {
  deleteLedgerEntryAction,
  approveLedgerEntryAction,
  getReceiptUrlAction,
  getPayslipUrlAction,
  uploadLedgerReceiptAction,
  deleteLedgerReceiptAction,
  toggleGstClaimAction,
} from '@/actions/erp/finance';
import { getOrCreateInvoiceForTransactionAction } from '@/actions/erp/billing';

/** One labeled field in the transaction details modal — renders nothing when the value is empty, so the modal only shows what's actually populated. */
function DetailField({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  if (!value) return null;
  return (
    <div className='min-w-0'>
      <p className='text-[11px] text-gray-500 uppercase tracking-wide'>{label}</p>
      <p className={`text-gray-200 [overflow-wrap:anywhere] ${mono ? 'font-mono text-xs' : 'text-sm'}`}>{value}</p>
    </div>
  );
}

interface FinanceManagerProps {
  initialEntries: FinancialLedgerEntry[];
  employees: Employee[];
  categories: string[];
  accounts: CompanyAccount[];
  accountTransactions: FinancialLedgerEntry[];
  clients: Client[];
  userRole: string;
  userId: number;
  /** Server-resolved "today" (IST) — the client initializes its default
   * period from these rather than computing its own `new Date()`, so the
   * default can't drift a day from what the server already fetched. */
  defaultMonth: string;
  defaultYear: string;
  /** The actual account balance across all of history — deliberately not
   * affected by the period filter. See app/erp/finances/page.tsx. */
  trueNetBalance: number;
  /** financial_ledger id → invoice number for every row that already has an
   * invoice. Those rows offer "View Invoice" instead of "Generate Invoice". */
  invoicedTransactions?: Record<number, string>;
}

// Company Accounts tab is hidden for everyone; the code is kept intact.
const SHOW_COMPANY_ACCOUNTS_TAB = false;

export default function FinanceManager({
  initialEntries,
  employees,
  categories,
  accounts,
  accountTransactions,
  clients = [],
  userRole,
  userId: _userId,
  defaultMonth,
  defaultYear,
  trueNetBalance,
  invoicedTransactions = {},
}: FinanceManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';

  // Who may change anything on this screen. Mirrors ERP_FULL_ACCESS_ROLES in
  // lib/auth.ts, which is server-only and cannot be imported into a client
  // component — keep the two in step. The write actions enforce the same rule
  // server-side; this only decides which controls are worth showing.
  const canManage = userRole === 'admin' || userRole === 'hr';
  // The accountant reads the whole Finances area but cannot create, edit,
  // approve, delete or attach anything.
  const isAccountant = userRole === 'accountant';

  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState<'income' | 'expense' | 'investment'>('expense');

  // Ledger Filter states
  const [filterType, setFilterType] = useState(searchParams.get('type') || '');
  const [filterCategory, setFilterCategory] = useState(searchParams.get('category') || '');
  // Period defaults to the current month (see defaultMonth) so the page
  // opens scoped to "now" rather than dumping the whole company history
  // into every tab; an explicit ?year= switches the picker into year mode.
  const [periodType, setPeriodType] = useState<'month' | 'year' | 'all'>(
    searchParams.get('all') ? 'all' : searchParams.get('year') ? 'year' : 'month',
  );
  const [filterMonth, setFilterMonth] = useState(
    searchParams.get('month') || (searchParams.get('year') ? '' : defaultMonth),
  );
  const [filterYear, setFilterYear] = useState(searchParams.get('year') || defaultYear);
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || '');
  const [filterMode, setFilterMode] = useState(searchParams.get('mode') || '');
  const [filterPayee, setFilterPayee] = useState(searchParams.get('payee') || '');
  // 'claimed' | 'unclaimed' | '' — kept as this three-state string, not a
  // boolean, so "no filter applied" and "filter set to false" stay distinct
  // both in this state and in the ?gst= URL param it mirrors.
  const [filterGst, setFilterGst] = useState(searchParams.get('gst') || '');
  // 'yes' | 'no' | '' — same three-state reasoning, mirrors ?gstApplicable=.
  const [filterGstApplicable, setFilterGstApplicable] = useState(searchParams.get('gstApplicable') || '');

  const yearOptions = Array.from({ length: 6 }, (_, i) => String(Number(defaultYear) - i));

  // On narrow screens everything but Period folds behind a toggle — seven
  // stacked fields filled a whole phone screen before any figure showed.
  // Wide containers always show every field (see `collapsibleField`).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [
    filterType,
    filterCategory,
    filterStatus,
    filterMode,
    filterPayee,
    filterGst,
    filterGstApplicable,
  ].filter(Boolean).length;
  const collapsibleField = filtersOpen ? '' : 'hidden @3xl:block';

  // Apply filters to URL query params — accepts overrides so a field's
  // onChange can push its new value immediately without waiting for
  // the (async) state update to land. Month and year are mutually
  // exclusive in the URL — only whichever periodType is active gets set.
  const applyFilters = (overrides?: Partial<{
    type: string;
    category: string;
    periodType: 'month' | 'year' | 'all';
    month: string;
    year: string;
    status: string;
    mode: string;
    payee: string;
    gst: string;
    gstApplicable: string;
  }>) => {
    const next = {
      type: filterType,
      category: filterCategory,
      periodType,
      month: filterMonth,
      year: filterYear,
      status: filterStatus,
      mode: filterMode,
      payee: filterPayee,
      gst: filterGst,
      gstApplicable: filterGstApplicable,
      ...overrides,
    };
    const params = new URLSearchParams();
    params.set('tab', currentTab);
    if (next.type) params.set('type', next.type);
    if (next.category) params.set('category', next.category);
    if (next.periodType === 'all') {
      params.set('all', '1');
    } else if (next.periodType === 'year') {
      if (next.year) params.set('year', next.year);
    } else if (next.month) {
      params.set('month', next.month);
    }
    if (next.status) params.set('status', next.status);
    if (next.mode) params.set('mode', next.mode);
    if (next.payee) params.set('payee', next.payee);
    if (next.gst) params.set('gst', next.gst);
    if (next.gstApplicable) params.set('gstApplicable', next.gstApplicable);
    router.push(`/erp/finances?${params.toString()}`);
  };

  const handlePeriodTypeChange = (type: 'month' | 'year' | 'all') => {
    setPeriodType(type);
    applyFilters({ periodType: type });
  };

  // Resets back to the default view (current month) rather than an
  // unbounded all-time view — a fresh company-wide dump isn't a useful
  // "cleared" state for a finance dashboard.
  const handleClearFilters = () => {
    setFilterType('');
    setFilterCategory('');
    setFilterStatus('');
    setFilterMode('');
    setFilterPayee('');
    setFilterGst('');
    setFilterGstApplicable('');
    setPeriodType('month');
    setFilterMonth(defaultMonth);
    setFilterYear(defaultYear);
    router.push(`/erp/finances?tab=${currentTab}&month=${defaultMonth}`);
  };

  // Debounce the free-text payee filter so it applies automatically
  // without pushing a new URL on every keystroke.
  useEffect(() => {
    const currentPayee = searchParams.get('payee') || '';
    if (filterPayee === currentPayee) return;
    const timer = setTimeout(() => applyFilters({ payee: filterPayee }), 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterPayee]);

  const handleDelete = async (id: number) => {
    const result = await deleteLedgerEntryAction(id);
    if (result.success) {
      toast.success('Ledger entry deleted');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to delete entry');
    }
  };

  const handleApproval = async (id: number, status: 'approved' | 'rejected' | 'paid', comment?: string) => {
    const result = await approveLedgerEntryAction(id, status, comment);
    if (result.success) {
      toast.success(`Entry marked as ${status}`);
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to update approval state');
    }
  };

  const handleOpenAddModal = (formType: typeof modalType) => {
    setModalType(formType);
    setShowAddModal(true);
  };

  const [viewingReceiptId, setViewingReceiptId] = useState<number | null>(null);
  const [uploadingReceiptId, setUploadingReceiptId] = useState<number | null>(null);
  const [deletingReceiptId, setDeletingReceiptId] = useState<number | null>(null);
  const [togglingGstId, setTogglingGstId] = useState<number | null>(null);
  const [detailsEntry, setDetailsEntry] = useState<FinancialLedgerEntry | null>(null);
  const [invoiceReceipt, setInvoiceReceipt] = useState<ReceiptData | null>(null);
  const [generatingInvoiceId, setGeneratingInvoiceId] = useState<number | null>(null);
  const employeeNameById = useMemo(
    () => new Map(employees.map((e) => [e.id, e.name])),
    [employees],
  );

  const handleViewReceipt = async (entryId: number, path: string, isPayslip: boolean) => {
    setViewingReceiptId(entryId);
    try {
      const { url } = await (isPayslip ? getPayslipUrlAction(path) : getReceiptUrlAction(path));
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error(`Could not open ${isPayslip ? 'payslip' : 'receipt'} — it may have been removed.`);
      }
    } finally {
      setViewingReceiptId(null);
    }
  };

  // Fires from the hidden file input the "Upload" button (shown in place of
  // "View" when an entry has no receipt_path) sits behind. Picking a file
  // uploads it immediately — no separate confirm step, matching how little
  // friction the rest of this table's row actions already have.
  // `isReplace` only changes the toast wording — the write path is identical
  // either way (uploadLedgerReceiptAction handles "already has a receipt"
  // itself). Also fires from the details modal's Replace/Upload controls, so
  // it re-syncs `detailsEntry` when that's the entry being touched:
  // `detailsEntry` is a snapshot captured on open, not derived from
  // `initialEntries`, so router.refresh() alone would leave the OPEN modal
  // showing stale receipt state until it was closed and reopened.
  const handleUploadReceipt = async (entryId: number, file: File, isReplace = false) => {
    setUploadingReceiptId(entryId);
    try {
      const formData = new FormData();
      formData.set('receipt', file);
      const result = await uploadLedgerReceiptAction(entryId, formData);
      if (result.success) {
        toast.success(isReplace ? 'Receipt replaced' : 'Receipt uploaded');
        if (result.entry && detailsEntry?.id === entryId) setDetailsEntry(result.entry);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to upload receipt');
      }
    } finally {
      setUploadingReceiptId(null);
    }
  };

  const handleDeleteReceipt = async (entry: FinancialLedgerEntry) => {
    setDeletingReceiptId(entry.id);
    try {
      const result = await deleteLedgerReceiptAction(entry.id);
      if (result.success) {
        toast.success('Receipt deleted');
        if (result.entry && detailsEntry?.id === entry.id) setDetailsEntry(result.entry);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to delete receipt');
      }
    } finally {
      setDeletingReceiptId(null);
    }
  };

  const handleToggleGstClaim = async (entry: FinancialLedgerEntry) => {
    setTogglingGstId(entry.id);
    try {
      const result = await toggleGstClaimAction(entry.id, !entry.gst_claim);
      if (result.success) {
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to update GST claim status');
      }
    } finally {
      setTogglingGstId(null);
    }
  };

  // Generates a proper tax invoice for a Client Income entry, or reprints
  // the one already generated for it (see getOrCreateInvoiceForTransactionAction).
  // An invoice is generated only once per entry: later clicks reprint it with
  // its original number and date.
  const handleGenerateInvoice = async (entryId: number) => {
    setGeneratingInvoiceId(entryId);
    try {
      const result = await getOrCreateInvoiceForTransactionAction(entryId);
      if (result.success && result.receipt) {
        setInvoiceReceipt(result.receipt);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to generate invoice');
      }
    } finally {
      setGeneratingInvoiceId(null);
    }
  };

  // For Overview/Analytics in month mode, `initialEntries` arrives already
  // scoped to every filter except month (see app/erp/finances/page.tsx — a
  // trend chart needs more than one month of data); month is applied here
  // instead, client-side, so KPIs/breakdowns respect it while the trend
  // chart can still show the full range it was fetched for. Year mode is
  // already bounded to the selected year server-side, for every tab, so
  // this is a no-op subset there. Both branches just prefix-match on
  // transaction_date since 'YYYY' is itself a prefix of 'YYYY-MM-DD'.
  const periodFilteredEntries = useMemo(() => {
    if (periodType === 'all') return initialEntries;
    const prefix = periodType === 'year' ? filterYear : filterMonth;
    if (!prefix) return initialEntries;
    return initialEntries.filter((e) => e.transaction_date.startsWith(prefix));
  }, [initialEntries, periodType, filterMonth, filterYear]);

  const stats = useMemo(() => {
    let totalInflow = 0;
    let totalOutflow = 0;
    let clientIncome = 0;
    let investments = 0;
    let payrollOutflow = 0;
    let pendingReimbursements = 0;
    let pendingApprovalCount = 0;
    let pendingApprovalAmount = 0;

    const categoryExpense: Record<string, number> = {};
    const categoryIncome: Record<string, number> = {};
    const modeBreakdown: Record<string, number> = {};
    const typeBreakdown: Record<string, number> = {};
    const statusBreakdown: Record<string, number> = {};
    const vendorTotals: Record<string, number> = {};
    const clientTotals: Record<string, number> = {};

    for (const e of periodFilteredEntries) {
      const amt = Number(e.amount || 0);
      // Invoice income sits pending until an admin approves it, so it
      // shouldn't inflate totals before that review clears.
      const isUnapprovedInvoice = e.transaction_type === 'income' && e.approval_status === 'pending';
      const completed = e.payment_status === 'completed' && !isUnapprovedInvoice;

      if (e.direction === 'inflow' && completed) totalInflow += amt;
      if (e.direction === 'outflow' && (completed || e.payment_status === 'pending')) totalOutflow += amt;

      if (e.transaction_type === 'income' && completed) clientIncome += amt;
      if (e.transaction_type === 'investment' && completed) investments += amt;
      if (e.transaction_type === 'payroll' && completed) payrollOutflow += amt;
      if (e.transaction_type === 'reimbursement' && e.approval_status === 'pending') pendingReimbursements += amt;

      if (e.approval_status === 'pending') {
        pendingApprovalCount += 1;
        pendingApprovalAmount += amt;
      }

      if (e.direction === 'outflow' && completed) {
        categoryExpense[e.category] = (categoryExpense[e.category] || 0) + amt;
        const vendorKey = e.vendor_name || e.payee_name;
        if (vendorKey) vendorTotals[vendorKey] = (vendorTotals[vendorKey] || 0) + amt;
      }
      if (e.direction === 'inflow' && completed) {
        categoryIncome[e.category] = (categoryIncome[e.category] || 0) + amt;
        if (e.client_name) clientTotals[e.client_name] = (clientTotals[e.client_name] || 0) + amt;
      }

      if (e.payment_mode) modeBreakdown[e.payment_mode] = (modeBreakdown[e.payment_mode] || 0) + amt;
      typeBreakdown[e.transaction_type] = (typeBreakdown[e.transaction_type] || 0) + amt;

      const status = e.approval_status || e.payment_status || 'completed';
      statusBreakdown[status] = (statusBreakdown[status] || 0) + amt;
    }

    return {
      totalInflow,
      totalOutflow,
      netBalance: totalInflow - totalOutflow,
      transactionCount: periodFilteredEntries.length,
      avgTransactionValue: periodFilteredEntries.length
        ? (totalInflow + totalOutflow) / periodFilteredEntries.length
        : 0,
      clientIncome,
      investments,
      payrollOutflow,
      pendingReimbursements,
      pendingApprovalCount,
      pendingApprovalAmount,
      categoryExpense,
      categoryIncome,
      modeBreakdown,
      typeBreakdown,
      statusBreakdown,
      vendorTotals,
      clientTotals,
    };
  }, [periodFilteredEntries]);

  const toBarItems = (record: Record<string, number>): BarBreakdownItem[] =>
    Object.entries(record).map(([key, value]) => ({ key, label: key, value }));

  // Cash-flow trend granularity steps down with how narrow the period is:
  // a whole year selected -> monthly bars (Jan-Dec, zero-filled); a specific
  // month selected -> daily bars within it; no period pinned -> monthly
  // across the last 12 months present in the full (unbounded) slice.
  const trendData = useMemo(() => {
    if (periodType === 'year' && filterYear) {
      const byMonth: Record<string, { inflow: number; outflow: number }> = {};
      for (let m = 1; m <= 12; m++) byMonth[String(m).padStart(2, '0')] = { inflow: 0, outflow: 0 };
      for (const e of periodFilteredEntries) {
        if (e.payment_status !== 'completed') continue;
        if (e.transaction_type === 'income' && e.approval_status === 'pending') continue;
        const m = e.transaction_date.slice(5, 7);
        if (!byMonth[m]) continue;
        const amt = Number(e.amount || 0);
        if (e.direction === 'inflow') byMonth[m].inflow += amt;
        else byMonth[m].outflow += amt;
      }
      return Object.entries(byMonth).map(([m, v]) => {
        const label = new Date(Number(filterYear), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
        return { label, ...v };
      });
    }

    if (periodType !== 'all' && filterMonth) {
      const byDay: Record<string, { inflow: number; outflow: number }> = {};
      for (const e of periodFilteredEntries) {
        if (e.payment_status !== 'completed') continue;
        if (e.transaction_type === 'income' && e.approval_status === 'pending') continue;
        const day = e.transaction_date.slice(8, 10);
        if (!byDay[day]) byDay[day] = { inflow: 0, outflow: 0 };
        const amt = Number(e.amount || 0);
        if (e.direction === 'inflow') byDay[day].inflow += amt;
        else byDay[day].outflow += amt;
      }
      return Object.entries(byDay)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([day, v]) => ({ label: day, ...v }));
    }

    // "All time" gets every month present, unlike the last-12 fallback
    // below — the whole point is to see the complete history.
    const byMonth: Record<string, { inflow: number; outflow: number }> = {};
    for (const e of initialEntries) {
      if (e.payment_status !== 'completed') continue;
      const month = e.transaction_date.slice(0, 7);
      if (!byMonth[month]) byMonth[month] = { inflow: 0, outflow: 0 };
      const amt = Number(e.amount || 0);
      if (e.direction === 'inflow') byMonth[month].inflow += amt;
      else byMonth[month].outflow += amt;
    }
    const months = Object.keys(byMonth).sort();
    return (periodType === 'all' ? months : months.slice(-12)).map((m) => {
      const [y, mo] = m.split('-').map(Number);
      const label = new Date(y, mo - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      return { label, ...byMonth[m] };
    });
  }, [initialEntries, periodFilteredEntries, periodType, filterMonth, filterYear]);

  // Define tab navigation elements
  const tabs = [
    { id: 'overview', name: 'Overview' },
    { id: 'ledger', name: 'General Ledger' },
    { id: 'income', name: 'Client Income' },
    { id: 'expenses', name: 'Expenses' },
    { id: 'investments', name: 'Capital Inflow' },
    ...(SHOW_COMPANY_ACCOUNTS_TAB ? [{ id: 'accounts', name: 'Company Accounts' }] : []),
    { id: 'reports', name: 'Analytics' },
  ];

  // ── Ledger entry renderers ──────────────────────────────────────────────
  // Shared by the wide-screen table and the narrow-screen card list, so the
  // two layouts can never drift apart on what a row shows or allows.

  // Money in vs money out is the one thing every ledger row must say at a
  // glance, so it's carried twice: a green/red edge on the row and a +/−
  // sign on the amount. The sign sits outside SensitiveValue, so direction
  // stays readable while the figures themselves are masked.
  const directionEdge = (entry: FinancialLedgerEntry) =>
    entry.direction === 'inflow' ? 'shadow-[inset_3px_0_0_#22c55ebf]' : 'shadow-[inset_3px_0_0_#f87171bf]';

  const renderAmount = (entry: FinancialLedgerEntry) => {
    const inflow = entry.direction === 'inflow';
    return (
      <span className='inline-flex items-baseline gap-1 font-bold tabular-nums whitespace-nowrap'>
        <span aria-hidden='true' className={inflow ? 'text-green-400' : 'text-red-400'}>
          {inflow ? '+' : '−'}
        </span>
        <span className='sr-only'>{inflow ? 'Inflow' : 'Outflow'}</span>
        <span className='text-white'>
          <SensitiveValue>{formatCurrency(entry.amount)}</SensitiveValue>
        </span>
      </span>
    );
  };

  const renderTypeBadge = (entry: FinancialLedgerEntry) => (
    <span className='inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-dark-800 text-cyan border border-cyan/15 whitespace-nowrap'>
      {entry.transaction_type}
    </span>
  );

  const renderStatusBadge = (entry: FinancialLedgerEntry) => (
    <span
      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap ${entry.approval_status === 'pending'
          ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
          : entry.approval_status === 'rejected'
            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
            : 'bg-green-500/20 text-green-400 border border-green-500/30'
        }`}
    >
      {entry.approval_status || entry.payment_status || 'completed'}
    </span>
  );

  const renderParty = (entry: FinancialLedgerEntry) => {
    // vendor_name has a column in the DB and a field in the create/edit
    // form, but was never rendered in the ledger table — an expense entered
    // with only a vendor name (no payee_name) showed a blank cell.
    const lines = [
      entry.client_name && { label: 'Client', value: entry.client_name, className: 'text-purple font-semibold' },
      entry.project_name && { label: 'Project', value: entry.project_name, className: 'text-gray-500 text-[11px]' },
      entry.payee_name && { label: 'Payee', value: entry.payee_name, className: 'text-gray-300' },
      entry.vendor_name && { label: 'Vendor', value: entry.vendor_name, className: 'text-gray-300' },
      entry.payer_name && { label: 'Source', value: entry.payer_name, className: 'text-gray-300' },
    ].filter(Boolean) as { label: string; value: string; className: string }[];

    if (lines.length === 0) return <span className='text-xs text-gray-600'>—</span>;
    return (
      <div className='space-y-0.5 min-w-0'>
        {lines.map((line) => (
          <p key={line.label} className={`text-xs [overflow-wrap:anywhere] ${line.className}`}>
            <span className='text-gray-600 font-normal'>{line.label} </span>
            {line.value}
          </p>
        ))}
      </div>
    );
  };

  /** `empty` is what to show when there's no receipt action at all — a dash
   * in the table (keeps the column aligned), nothing in a card. */
  const renderReceipt = (entry: FinancialLedgerEntry, empty: React.ReactNode) => {
    // Payslips carry per-employee salary detail beyond the ledger row, so
    // getPayslipUrlAction stays admin/hr — an accountant gets the plain dash
    // instead of a button that would only fail. Expense receipts are fine
    // for them to open.
    if (entry.receipt_path && !(isAccountant && entry.transaction_type === 'payroll')) {
      return (
        <button
          type='button'
          onClick={() => handleViewReceipt(entry.id, entry.receipt_path!, entry.transaction_type === 'payroll')}
          disabled={viewingReceiptId === entry.id}
          className='px-2 py-1 rounded text-[10px] font-bold uppercase whitespace-nowrap bg-cyan/10 text-cyan border border-cyan/30 hover:bg-cyan/20 transition-colors disabled:opacity-50'
        >
          {viewingReceiptId === entry.id
            ? 'Opening…'
            : entry.transaction_type === 'payroll'
            ? '📄 Payslip'
            : '📎 Receipt'}
        </button>
      );
    }
    // Payslips are generated by the payroll run itself (getPayslipSignedUrl),
    // not attached by hand — a missing one means payroll hasn't produced it
    // yet, not that someone forgot to upload a file.
    // Uploading a receipt for an existing entry is admin/hr only (see
    // uploadLedgerReceiptAction), so an employee viewing their own
    // reimbursement row, or the read-only accountant, gets `empty` rather
    // than a button that would fail server-side.
    if (entry.transaction_type === 'payroll' || !canManage) return empty;
    return (
      <label
        className={`inline-flex px-2 py-1 rounded text-[10px] font-bold uppercase whitespace-nowrap bg-dark-800 text-gray-300 border border-gray-700 hover:border-cyan hover:text-cyan transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-[var(--cyan)] ${
          uploadingReceiptId === entry.id ? 'opacity-50 pointer-events-none' : ''
        }`}
      >
        {uploadingReceiptId === entry.id ? 'Uploading…' : '📤 Upload'}
        <input
          type='file'
          className='sr-only'
          accept='image/jpeg,image/png,image/webp,image/heic,application/pdf'
          disabled={uploadingReceiptId === entry.id}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Reset so picking the same filename again after a failed
            // upload still fires onChange.
            e.target.value = '';
            if (file) handleUploadReceipt(entry.id, file);
          }}
        />
      </label>
    );
  };

  /** Outflows only — there's no GST input tax credit to claim on money
   * coming IN. `withLabel` adds visible text for the card layout, where
   * there's no column header to explain a bare checkbox. */
  const renderGstClaim = (entry: FinancialLedgerEntry, withLabel = false) => {
    const checkbox = (
      <input
        type='checkbox'
        checked={entry.gst_claim}
        disabled={togglingGstId === entry.id || !canManage}
        onChange={() => handleToggleGstClaim(entry)}
        aria-label={withLabel ? undefined : 'GST claimed'}
        title={
          !canManage
            ? 'Read-only — only admin/hr can change this'
            : entry.gst_claim
            ? 'Claimed as GST input tax credit'
            : 'Mark as claimed for GST input tax credit'
        }
        className='w-4 h-4 rounded border-gray-700 bg-dark-800 text-cyan accent-cyan cursor-pointer disabled:cursor-not-allowed disabled:opacity-50'
      />
    );
    if (!withLabel) return checkbox;
    return (
      <label className='inline-flex items-center gap-1.5 px-2 py-1 rounded border border-gray-800 text-[10px] font-bold uppercase text-gray-400 whitespace-nowrap'>
        {checkbox}
        GST claimed
      </label>
    );
  };

  /** The Add Expense form's "Is GST applicable?" answer, for expense rows —
   * a small tag beside the claimed checkbox, so what's eligible to claim is
   * visible at a glance. */
  const renderGstApplicable = (entry: FinancialLedgerEntry) =>
    entry.transaction_type === 'expense' && (
      <span
        className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap border ${
          entry.gst_applicable
            ? 'bg-cyan/10 text-cyan border-cyan/30'
            : 'bg-dark-800 text-gray-500 border-gray-800'
        }`}
        title={entry.gst_applicable ? 'GST applicable on this expense' : 'No GST on this expense'}
      >
        {entry.gst_applicable ? 'GST' : 'No GST'}
      </span>
    );

  const renderRowActions = (entry: FinancialLedgerEntry) => (
    <>
      {entry.approval_status === 'pending' &&
        !isAccountant &&
        (entry.transaction_type !== 'income' || userRole === 'admin') && (
          <>
            <button
              type='button'
              onClick={() => handleApproval(entry.id, 'approved')}
              title='Approve'
              className='px-2 py-1 rounded text-[10px] font-bold uppercase bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20 transition-colors'
            >
              Approve
            </button>
            <button
              type='button'
              onClick={() => handleApproval(entry.id, 'rejected')}
              title='Reject'
              className='px-2 py-1 rounded text-[10px] font-bold uppercase bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 transition-colors'
            >
              Reject
            </button>
          </>
        )}
      {entry.transaction_type === 'income' && canManage && (
        <button
          type='button'
          onClick={() => handleGenerateInvoice(entry.id)}
          disabled={generatingInvoiceId === entry.id}
          title={
            invoicedTransactions[entry.id]
              ? `View invoice ${invoicedTransactions[entry.id]}`
              : 'Generate tax invoice for this income'
          }
          className='px-2 py-1 rounded text-[10px] font-bold uppercase whitespace-nowrap bg-[var(--purple)]/10 text-purple border border-[var(--purple)]/30 hover:bg-[var(--purple)]/20 transition-colors disabled:opacity-50'
        >
          {generatingInvoiceId === entry.id
            ? invoicedTransactions[entry.id] ? 'Loading…' : 'Generating…'
            : invoicedTransactions[entry.id] ? '🧾 View Invoice' : '🧾 Invoice'}
        </button>
      )}
      {userRole === 'admin' && (
        <DeleteConfirmButton
          onConfirm={() => handleDelete(entry.id)}
          message='Are you sure you want to permanently delete this financial ledger entry?'
          title='Delete'
          ariaLabel='Delete'
          className='p-1 text-red-400 hover:text-red-300 transition-colors'
        >
          <DeleteIcon />
        </DeleteConfirmButton>
      )}
    </>
  );

  // Shared filter row — one row above everything it scopes, reused by the
  // Overview/Analytics tabs (which now filter too) and the table tabs.
  // Columns come from the container's width, not the viewport's: auto-fill
  // packs as many 11rem fields per row as fit, so a field never shrinks
  // below a usable width and nothing overlaps whatever the sidebar state.
  const periodOptions = [
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
    { value: 'all', label: 'All', title: 'Entire history since the beginning' },
  ] as const;

  const filterPanel = (
    <div className='glass p-4 rounded-lg'>
      <div className={FILTER_GRID_CLASS}>
        <FilterField
          label='Period'
          aside={
            <span role='group' aria-label='Period type' className='flex shrink-0 rounded-md overflow-hidden border border-gray-700 text-[10px]'>
              {periodOptions.map((opt) => (
                <button
                  key={opt.value}
                  type='button'
                  onClick={() => handlePeriodTypeChange(opt.value)}
                  title={'title' in opt ? opt.title : undefined}
                  aria-pressed={periodType === opt.value}
                  className={`px-2 py-0.5 font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--cyan)] ${
                    periodType === opt.value ? 'bg-[var(--cyan)] text-black' : 'bg-dark-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </span>
          }
        >
          {periodType === 'month' ? (
            <MonthPicker
              compact
              value={filterMonth}
              onChange={(next) => {
                setFilterMonth(next);
                applyFilters({ periodType: 'month', month: next });
              }}
            />
          ) : periodType === 'year' ? (
            <select
              value={filterYear}
              aria-label='Year'
              onChange={(e) => {
                setFilterYear(e.target.value);
                applyFilters({ periodType: 'year', year: e.target.value });
              }}
              className={FIELD_CLASS}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          ) : (
            <div className='px-3 py-1.5 text-sm rounded-lg bg-dark-800 border border-gray-700 text-gray-400 truncate'>
              Since the beginning
            </div>
          )}
        </FilterField>

        {/* Narrow containers only — wide ones always show every field. */}
        <button
          type='button'
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          className={`${SECONDARY_ACTION_CLASS} w-full gap-2 @3xl:hidden`}
        >
          {filtersOpen ? 'Hide filters' : 'More filters'}
          {activeFilterCount > 0 && (
            <span className='rounded-full bg-[var(--cyan)] text-black text-[10px] font-bold px-1.5 leading-4'>
              {activeFilterCount}
            </span>
          )}
        </button>

        {(currentTab === 'ledger' || currentTab === 'overview' || currentTab === 'reports') && (
          <FilterField label='Type' className={collapsibleField}>
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                applyFilters({ type: e.target.value });
              }}
              className={FIELD_CLASS}
            >
              <option value=''>All Types</option>
              <option value='income'>Income</option>
              <option value='expense'>Expense</option>
              <option value='investment'>Investment</option>
              <option value='payroll'>Payroll</option>
              <option value='reimbursement'>Reimbursement</option>
            </select>
          </FilterField>
        )}
        <FilterField label='Category' className={collapsibleField}>
          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              applyFilters({ category: e.target.value });
            }}
            className={FIELD_CLASS}
          >
            <option value=''>All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField label='Mode' className={collapsibleField}>
          <select
            value={filterMode}
            onChange={(e) => {
              setFilterMode(e.target.value);
              applyFilters({ mode: e.target.value });
            }}
            className={FIELD_CLASS}
          >
            <option value=''>All Modes</option>
            <option value='Bank Transfer'>Bank Transfer</option>
            <option value='UPI'>UPI</option>
            <option value='Credit Card'>Credit Card</option>
            <option value='Debit Card'>Debit Card</option>
            <option value='Cash'>Cash</option>
            <option value='Cheque'>Cheque</option>
            <option value='PayPal'>PayPal</option>
            <option value='Stripe'>Stripe</option>
            <option value='Other'>Other</option>
          </select>
        </FilterField>
        {currentTab !== 'income' && (
          <FilterField label='Status' className={collapsibleField}>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                applyFilters({ status: e.target.value });
              }}
              className={FIELD_CLASS}
            >
              <option value=''>All Statuses</option>
              <option value='pending'>Pending</option>
              <option value='approved'>Approved</option>
              <option value='rejected'>Rejected</option>
              <option value='paid'>Paid</option>
            </select>
          </FilterField>
        )}
        {/* GST claim is an outflow concept (input tax credit on a purchase) —
            same condition as Status above, which is hidden on the Income
            tab for the same reason. */}
        {currentTab !== 'income' && (
          <FilterField label='GST Claim' className={collapsibleField}>
            <select
              value={filterGst}
              onChange={(e) => {
                setFilterGst(e.target.value);
                applyFilters({ gst: e.target.value });
              }}
              className={FIELD_CLASS}
            >
              <option value=''>All</option>
              <option value='claimed'>Claimed</option>
              <option value='unclaimed'>Not Claimed</option>
            </select>
          </FilterField>
        )}
        {/* "Is GST applicable?" is asked of expenses only, so either answer
            narrows to expenses (see getLedgerEntries) — pointless on the
            Income and Investments tabs, where it could only ever be empty. */}
        {currentTab !== 'income' && currentTab !== 'investments' && (
          <FilterField label='GST Applicable' className={collapsibleField}>
            <select
              value={filterGstApplicable}
              onChange={(e) => {
                setFilterGstApplicable(e.target.value);
                applyFilters({ gstApplicable: e.target.value });
              }}
              className={FIELD_CLASS}
            >
              <option value=''>All</option>
              <option value='yes'>GST applicable</option>
              <option value='no'>No GST</option>
            </select>
          </FilterField>
        )}
        <FilterField label='Payee / Vendor' className={collapsibleField}>
          <input
            type='search'
            placeholder='Search payee…'
            value={filterPayee}
            onChange={(e) => setFilterPayee(e.target.value)}
            className={FIELD_CLASS}
          />
        </FilterField>
        <div className={collapsibleField}>
          <button type='button' onClick={handleClearFilters} className={`${SECONDARY_ACTION_CLASS} w-full`}>
            Reset filters
          </button>
        </div>
      </div>
    </div>
  );

  // Ledger sort. Amount is signed (money in above money out of the same
  // size); Party uses the first name the Party cell shows.
  const APPROVAL_ORDER: Record<string, number> = { pending: 0, approved: 1, paid: 2, completed: 3, rejected: 4 };
  const { rows: sortedEntries, sort, setSort, sortProps } = useTableSort(initialEntries, {
    date: { value: (e) => dateSortValue(e.transaction_date), firstDirection: 'desc' },
    entry: (e) => `${e.transaction_type} ${e.category ?? ''}`,
    party: (e) => e.client_name || e.project_name || e.payee_name || e.vendor_name || e.payer_name,
    description: (e) => e.description,
    status: (e) => APPROVAL_ORDER[e.approval_status || e.payment_status || 'completed'] ?? 99,
    amount: { value: (e) => (e.direction === 'inflow' ? 1 : -1) * Number(e.amount), firstDirection: 'desc' },
  });

  return (
    // @container: every responsive rule below sizes against this column's
    // own width. pb-20 keeps the last row/card clear of the fixed
    // QuickActionFAB (bottom-6 right-6) instead of sitting underneath it.
    <div className='@container pb-20'>
      <PageHeader
        title='Financial Center'
        description='Every rupee in and out of the company — ledger, client income, expenses and capital.'
        actions={
          canManage && (
            <>
              <button type='button' onClick={() => handleOpenAddModal('income')} className={PRIMARY_ACTION_CLASS}>
                {/* "Client" only once there's room — three full labels overrun a phone-width row. */}
                <span className='@md:hidden'>+ Income</span>
                <span className='hidden @md:inline'>+ Client Income</span>
              </button>
              <button type='button' onClick={() => handleOpenAddModal('investment')} className={PRIMARY_ACTION_CLASS}>
                + Investment
              </button>
              <button type='button' onClick={() => handleOpenAddModal('expense')} className={PRIMARY_ACTION_CLASS}>
                + Expense
              </button>
            </>
          )
        }
      />

      <PageTabs
        label='Finance sections'
        active={currentTab}
        tabs={tabs.map((tab) => ({ id: tab.id, label: tab.name, href: `/erp/finances?tab=${tab.id}` }))}
      />

      {/* Overview Dashboard Tab */}
      {currentTab === 'overview' && userRole !== 'employee' && (
        <div className='space-y-6'>
          {filterPanel}

          {/* Primary KPIs — respect every active filter */}
          <div className='grid grid-cols-2 @5xl:grid-cols-4 gap-3 @xl:gap-4'>
            <StatTile
              label='Total Inflow'
              value={<SensitiveValue>{formatCurrency(stats.totalInflow)}</SensitiveValue>}
              accentClassName='border-green-500'
            />
            <StatTile
              label='Total Outflow'
              value={<span className='text-red-400'><SensitiveValue>{formatCurrency(stats.totalOutflow)}</SensitiveValue></span>}
              accentClassName='border-red-400'
            />
            <StatTile
              label='Net Balance'
              value={
                <span className={trueNetBalance >= 0 ? 'text-cyan' : 'text-orange-400'}>
                  <SensitiveValue>{formatCurrency(trueNetBalance)}</SensitiveValue>
                </span>
              }
              sublabel='Actual balance, all-time'
              accentClassName='border-cyan'
            />
            <StatTile
              label='Transactions'
              value={stats.transactionCount.toLocaleString('en-IN')}
              sublabel={`Avg ${formatCurrency(stats.avgTransactionValue)} / entry`}
              accentClassName='border-purple'
            />
          </div>

          {/* Secondary KPIs */}
          <div className='grid grid-cols-2 @5xl:grid-cols-4 gap-3 @xl:gap-4'>
            <StatTile
              label='Client Income'
              value={<SensitiveValue>{formatCurrency(stats.clientIncome)}</SensitiveValue>}
              sublabel='From project milestones'
            />
            <StatTile
              label='Investments'
              value={<SensitiveValue>{formatCurrency(stats.investments)}</SensitiveValue>}
              sublabel='Capital injected'
            />
            <StatTile
              label='Payroll Outflow'
              value={<SensitiveValue>{formatCurrency(stats.payrollOutflow)}</SensitiveValue>}
              sublabel='Salary disbursed'
            />
            <StatTile
              label='Pending Approvals'
              value={<span className='text-yellow-400'>{stats.pendingApprovalCount}</span>}
              sublabel={`Worth ${formatCurrency(stats.pendingApprovalAmount)}`}
            />
          </div>

          {/* Cash-flow trend */}
          <div className='glass p-4 @xl:p-6 rounded-lg min-w-0'>
            <h3 className='text-sm font-semibold text-white mb-1'>
              {periodType === 'all'
                ? 'Monthly Cash Flow — Entire History'
                : periodType === 'year'
                  ? `Monthly Cash Flow — ${filterYear}`
                  : filterMonth
                    ? 'Daily Cash Flow'
                    : 'Cash Flow Trend'}
            </h3>
            <p className='text-xs text-gray-500 mb-4'>
              {periodType === 'all'
                ? `Inflow vs outflow by month, since the beginning (${trendData.length} month${trendData.length === 1 ? '' : 's'})`
                : periodType === 'year'
                  ? `Inflow vs outflow by month, within ${filterYear}`
                  : filterMonth
                    ? `Inflow vs outflow by day, within the selected month`
                    : `Inflow vs outflow across the last ${trendData.length} month${trendData.length === 1 ? '' : 's'} of activity`}
            </p>
            <TrendChart data={trendData} formatValue={formatCurrency} />
          </div>
        </div>
      )}

      {/* Ledger Table & Lists Tab */}
      {(currentTab === 'ledger' || currentTab === 'income' || currentTab === 'expenses' || currentTab === 'investments') && (
        <div className='space-y-6'>
          {filterPanel}

          <div className='glass rounded-lg overflow-hidden'>
            {initialEntries.length === 0 ? (
              <div className='text-center py-14 px-4'>
                <p className='text-gray-300 font-medium'>No transactions match these filters</p>
                <p className='text-sm text-gray-500 mt-1'>Pick another period or reset the filters.</p>
                <div className='mt-5 flex flex-wrap justify-center gap-2'>
                  <button type='button' onClick={handleClearFilters} className={SECONDARY_ACTION_CLASS}>
                    Reset filters
                  </button>
                  {canManage && (
                    <button type='button' onClick={() => handleOpenAddModal('expense')} className={PRIMARY_ACTION_CLASS}>
                      + Expense
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Wide containers: the full table. Direction is folded into
                    the amount's sign and the row's edge, and Mode sits under
                    the date, which keeps it to nine columns. 68rem is
                    measured, not a preset step: the table's natural width is
                    ~1080px, so it shows at 1440 with the sidebar open (and
                    1280 with it collapsed) and hands over to cards below
                    that rather than scrolling sideways inside its card. */}
                <div className='hidden @min-[68rem]:block'>
                  <Table
                    compact
                    {...sortProps}
                    headers={[
                      { label: 'Date', sortKey: 'date' },
                      { label: 'Entry', sortKey: 'entry' },
                      { label: 'Party', sortKey: 'party' },
                      { label: 'Description', sortKey: 'description' },
                      { label: 'Status', sortKey: 'status' },
                      { label: 'Amount', sortKey: 'amount' },
                      'Receipt',
                      'GST',
                      'Actions',
                    ]}
                  >
                    {sortedEntries.map((entry) => (
                      <TableRow key={entry.id} onDoubleClick={() => setDetailsEntry(entry)}>
                        <TableCell className={`whitespace-nowrap ${directionEdge(entry)}`}>
                          {formatDisplayDate(entry.transaction_date)}
                          {/* Mode rides under the date — both are row metadata,
                              and a column of its own pushed Actions off-screen. */}
                          <p className='text-[11px] text-gray-500 mt-0.5'>{entry.payment_mode || 'No mode'}</p>
                        </TableCell>
                        <TableCell className='min-w-32'>
                          {renderTypeBadge(entry)}
                          <p className='mt-1 font-semibold text-gray-300'>{entry.category}</p>
                        </TableCell>
                        <TableCell className='min-w-36 max-w-52'>{renderParty(entry)}</TableCell>
                        <TableCell className='max-w-52 text-xs text-gray-400'>
                          <div className='truncate' title={entry.description || ''}>
                            {entry.description || 'N/A'}
                          </div>
                        </TableCell>
                        <TableCell>{renderStatusBadge(entry)}</TableCell>
                        <TableCell>{renderAmount(entry)}</TableCell>
                        <TableCell>{renderReceipt(entry, <span className='text-xs text-gray-600'>—</span>)}</TableCell>
                        <TableCell>
                          {entry.direction === 'outflow' ? (
                            <div className='flex items-center gap-2'>
                              {renderGstApplicable(entry)}
                              {renderGstClaim(entry)}
                            </div>
                          ) : (
                            <span className='text-xs text-gray-600'>—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className='flex items-center gap-2'>
                            {renderRowActions(entry)}
                            <button
                              type='button'
                              onClick={() => setDetailsEntry(entry)}
                              title='View Details'
                              aria-label='View Details'
                              className='text-gray-400 hover:text-white transition-colors px-1'
                            >
                              <svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
                                <path d='M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z' />
                              </svg>
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </Table>
                </div>

                {/* Narrow containers: one card per entry — what, how much,
                    and its state on top; party and description below; every
                    action the table row offers in a wrapping footer. Two
                    columns once there's room, so a tablet/laptop-width
                    column isn't one long list of very wide cards. -mb-px
                    tucks the last row's bottom border under the card edge. */}
                <div className='@min-[68rem]:hidden border-b border-gray-800/70 p-3'>
                  <SortSelect
                    sort={sort}
                    onChange={setSort}
                    columns={[
                      { key: 'date', label: 'Date' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'party', label: 'Party' },
                      { key: 'status', label: 'Status' },
                    ]}
                  />
                </div>
                <ul className='@min-[68rem]:hidden grid grid-cols-1 @3xl:grid-cols-2 -mb-px'>
                  {sortedEntries.map((entry) => (
                    <li key={entry.id} className={`p-4 min-w-0 border-b border-gray-800/70 @3xl:odd:border-r ${directionEdge(entry)}`}>
                      <div className='flex items-start justify-between gap-3'>
                        <div className='min-w-0'>
                          <p className='text-sm font-semibold text-gray-200 [overflow-wrap:anywhere]'>{entry.category}</p>
                          <p className='text-xs text-gray-500 mt-0.5'>
                            {formatDisplayDate(entry.transaction_date)}
                            {entry.payment_mode && <> · {entry.payment_mode}</>}
                          </p>
                        </div>
                        <div className='text-right shrink-0'>
                          <div className='text-sm'>{renderAmount(entry)}</div>
                          <div className='mt-1'>{renderStatusBadge(entry)}</div>
                        </div>
                      </div>

                      <div className='mt-3 flex items-start gap-2'>
                        <div className='shrink-0'>{renderTypeBadge(entry)}</div>
                        <div className='min-w-0'>{renderParty(entry)}</div>
                      </div>

                      {entry.description && (
                        <p className='mt-2 text-xs text-gray-400 line-clamp-2 [overflow-wrap:anywhere]'>{entry.description}</p>
                      )}

                      <div className='mt-3 flex flex-wrap items-center gap-2'>
                        {renderReceipt(entry, null)}
                        {renderGstApplicable(entry)}
                        {entry.direction === 'outflow' && renderGstClaim(entry, true)}
                        {renderRowActions(entry)}
                        <button
                          type='button'
                          onClick={() => setDetailsEntry(entry)}
                          className='ml-auto px-2 py-1 rounded text-[10px] font-bold uppercase text-gray-300 border border-gray-700 hover:text-white hover:border-gray-500 transition-colors'
                        >
                          Details
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}

      {/* Company Accounts Tab */}
      {/* Hidden for everyone; flip SHOW_COMPANY_ACCOUNTS_TAB to restore */}
      {SHOW_COMPANY_ACCOUNTS_TAB && currentTab === 'accounts' && userRole !== 'employee' && (
        <CompanyAccountManager
          accounts={accounts}
          transactions={accountTransactions}
          employees={employees}
          clients={clients}
          userRole={userRole}
        />
      )}

      {/* Analytics/Reports Tab */}
      {currentTab === 'reports' && userRole !== 'employee' && (
        <div className='space-y-6'>
          {filterPanel}

          {/* Approval pipeline — quick pulse on what needs attention */}
          <div className='grid grid-cols-2 @5xl:grid-cols-4 gap-3 @xl:gap-4'>
            {(['pending', 'approved', 'rejected', 'paid'] as const).map((status) => (
              <StatTile
                key={status}
                label={status[0].toUpperCase() + status.slice(1)}
                value={<SensitiveValue>{formatCurrency(stats.statusBreakdown[status] || 0)}</SensitiveValue>}
                accentClassName={
                  status === 'pending'
                    ? 'border-yellow-500'
                    : status === 'rejected'
                      ? 'border-red-500'
                      : 'border-green-500'
                }
              />
            ))}
          </div>

          {/* Category breakdowns — expense vs income, side by side */}
          <div className='grid grid-cols-1 @4xl:grid-cols-2 gap-4'>
            <div className='glass p-4 @xl:p-6 rounded-lg min-w-0'>
              <h3 className='text-sm font-semibold text-white mb-1'>Expenses by Category</h3>
              <p className='text-xs text-gray-500 mb-4'>Completed outflows, current filter</p>
              <BarBreakdown items={toBarItems(stats.categoryExpense)} formatValue={formatCurrency} />
            </div>
            <div className='glass p-4 @xl:p-6 rounded-lg min-w-0'>
              <h3 className='text-sm font-semibold text-white mb-1'>Income by Category</h3>
              <p className='text-xs text-gray-500 mb-4'>Completed inflows, current filter</p>
              <BarBreakdown items={toBarItems(stats.categoryIncome)} formatValue={formatCurrency} />
            </div>
          </div>

          {/* Payment mode + transaction type breakdowns */}
          <div className='grid grid-cols-1 @4xl:grid-cols-2 gap-4'>
            <div className='glass p-4 @xl:p-6 rounded-lg min-w-0'>
              <h3 className='text-sm font-semibold text-white mb-1'>By Payment Mode</h3>
              <p className='text-xs text-gray-500 mb-4'>All transaction amounts, current filter</p>
              <BarBreakdown items={toBarItems(stats.modeBreakdown)} formatValue={formatCurrency} emptyLabel='No payment mode recorded' />
            </div>
            <div className='glass p-4 @xl:p-6 rounded-lg min-w-0'>
              <h3 className='text-sm font-semibold text-white mb-1'>By Transaction Type</h3>
              <p className='text-xs text-gray-500 mb-4'>Income, expense, payroll, investment, reimbursement</p>
              <BarBreakdown items={toBarItems(stats.typeBreakdown)} formatValue={formatCurrency} />
            </div>
          </div>

          {/* Top vendors / clients */}
          <div className='grid grid-cols-1 @4xl:grid-cols-2 gap-4'>
            <div className='glass rounded-lg overflow-hidden min-w-0'>
              <h3 className='text-sm font-semibold text-white px-4 pt-4 @xl:px-6 @xl:pt-6 mb-4'>Top Vendors / Payees</h3>
              {Object.keys(stats.vendorTotals).length === 0 ? (
                <p className='text-sm text-gray-500 text-center py-8'>No vendor spend recorded for this filter</p>
              ) : (
                <TopTotalsTable totals={stats.vendorTotals} nameLabel='Vendor / Payee' amountLabel='Total Spent' />
              )}
            </div>
            <div className='glass rounded-lg overflow-hidden min-w-0'>
              <h3 className='text-sm font-semibold text-white px-4 pt-4 @xl:px-6 @xl:pt-6 mb-4'>Top Clients</h3>
              {Object.keys(stats.clientTotals).length === 0 ? (
                <p className='text-sm text-gray-500 text-center py-8'>No client income recorded for this filter</p>
              ) : (
                <TopTotalsTable totals={stats.clientTotals} nameLabel='Client' amountLabel='Total Income' />
              )}
            </div>
          </div>
        </div>
      )}

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title={`Add ${modalType}`}>
        <FinanceForm
          type={modalType}
          employees={employees}
          accounts={accounts}
          clients={clients}
          userRole={userRole}
          onSuccess={() => {
            setShowAddModal(false);
            router.refresh();
          }}
        />
      </Modal>

      {/* Transaction Details Modal — opened via row double-click or the ⋮ button */}
      <Modal
        isOpen={!!detailsEntry}
        onClose={() => setDetailsEntry(null)}
        title='Transaction Details'
      >
        {detailsEntry && (
          <div className='space-y-4'>
            <div className='flex items-center justify-between'>
              <span className='px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-dark-800 text-cyan border border-cyan/15'>
                {detailsEntry.transaction_type}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${detailsEntry.direction === 'inflow' ? 'text-green-400' : 'text-red-400'
                  }`}
              >
                {detailsEntry.direction === 'inflow' ? '↓ Inflow' : '↑ Outflow'}
              </span>
            </div>

            <div className='text-center py-2 border-b border-gray-800'>
              <p className='text-2xl sm:text-3xl font-bold text-white tabular-nums [overflow-wrap:anywhere]'>
                <SensitiveValue>{formatCurrency(detailsEntry.amount)}</SensitiveValue>
              </p>
              <p className='text-xs text-gray-500 mt-1'>{formatDisplayDate(detailsEntry.transaction_date)}</p>
            </div>

            <div className='grid grid-cols-2 gap-x-4 gap-y-3'>
              <DetailField label='Category' value={detailsEntry.category} />
              <DetailField
                label='Status'
                value={detailsEntry.approval_status || detailsEntry.payment_status || 'completed'}
              />
              <DetailField label='Payment Mode' value={detailsEntry.payment_mode} />
              <DetailField label='Reference ID' value={detailsEntry.reference_number} mono />
              <DetailField
                label='Invoice Number'
                value={detailsEntry.invoice_number || invoicedTransactions[detailsEntry.id]}
                mono
              />
              <DetailField
                label='GST Applicable'
                value={detailsEntry.transaction_type === 'expense' ? (detailsEntry.gst_applicable ? 'Yes' : 'No') : undefined}
              />
              <DetailField label='Client' value={detailsEntry.client_name} />
              <DetailField label='Project' value={detailsEntry.project_name} />
              <DetailField label='Payee' value={detailsEntry.payee_name} />
              <DetailField label='Payer / Source' value={detailsEntry.payer_name} />
              <DetailField label='Vendor' value={detailsEntry.vendor_name} />
              <DetailField
                label='Employee'
                value={
                  detailsEntry.employee_id
                    ? employeeNameById.get(detailsEntry.employee_id) || `#${detailsEntry.employee_id}`
                    : undefined
                }
              />
            </div>

            {detailsEntry.description && (
              <div>
                <p className='text-[11px] text-gray-500 uppercase tracking-wide mb-1'>Description</p>
                <p className='text-sm text-gray-300 whitespace-pre-wrap'>{detailsEntry.description}</p>
              </div>
            )}

            {detailsEntry.notes && (
              <div>
                <p className='text-[11px] text-gray-500 uppercase tracking-wide mb-1'>Notes</p>
                <p className='text-sm text-gray-300 whitespace-pre-wrap'>{detailsEntry.notes}</p>
              </div>
            )}

            {detailsEntry.transaction_type === 'income' && canManage && (
              <Button
                type='button'
                variant='secondary'
                className='w-full'
                onClick={() => handleGenerateInvoice(detailsEntry.id)}
                disabled={generatingInvoiceId === detailsEntry.id}
              >
                {generatingInvoiceId === detailsEntry.id
                  ? invoicedTransactions[detailsEntry.id] ? 'Loading…' : 'Generating…'
                  : invoicedTransactions[detailsEntry.id] ? '🧾 View Invoice' : '🧾 Generate Invoice'}
              </Button>
            )}

            {detailsEntry.transaction_type === 'payroll' ? (
              // Payslips are generated by the payroll run itself
              // (getPayslipSignedUrl) — view-only here, same reasoning as the
              // listing table excluding payroll rows from the Upload button.
              detailsEntry.receipt_path && !isAccountant && (
                <Button
                  type='button'
                  variant='secondary'
                  className='w-full'
                  onClick={() => handleViewReceipt(detailsEntry.id, detailsEntry.receipt_path!, true)}
                  disabled={viewingReceiptId === detailsEntry.id}
                >
                  {viewingReceiptId === detailsEntry.id ? 'Opening…' : '📄 View Payslip'}
                </Button>
              )
            ) : (
              <div>
                <p className='text-[11px] text-gray-500 uppercase tracking-wide mb-2'>Receipt</p>
                <div className='flex flex-wrap items-center gap-2'>
                  {detailsEntry.receipt_path ? (
                    <>
                      <button
                        type='button'
                        onClick={() => handleViewReceipt(detailsEntry.id, detailsEntry.receipt_path!, false)}
                        disabled={viewingReceiptId === detailsEntry.id}
                        className='px-3 py-1.5 rounded text-xs font-bold uppercase bg-cyan/10 text-cyan border border-cyan/30 hover:bg-cyan/20 transition-colors disabled:opacity-50'
                      >
                        {viewingReceiptId === detailsEntry.id ? 'Opening…' : '📎 View'}
                      </button>
                      {/* Replace and Delete are admin/hr-only server-side
                          (see uploadLedgerReceiptAction / deleteLedgerReceiptAction)
                          — hidden rather than disabled for the employee role
                          (own reimbursement rows) and the read-only accountant,
                          who can both open this modal but would only see a
                          control that fails. */}
                      {canManage && (
                        <>
                          <label
                            className={`px-3 py-1.5 rounded text-xs font-bold uppercase bg-dark-800 text-gray-300 border border-gray-700 hover:border-cyan hover:text-cyan transition-colors cursor-pointer ${
                              uploadingReceiptId === detailsEntry.id ? 'opacity-50 pointer-events-none' : ''
                            }`}
                          >
                            {uploadingReceiptId === detailsEntry.id ? 'Uploading…' : '🔄 Replace'}
                            <input
                              type='file'
                              className='sr-only'
                              accept='image/jpeg,image/png,image/webp,image/heic,application/pdf'
                              disabled={uploadingReceiptId === detailsEntry.id}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) handleUploadReceipt(detailsEntry.id, file, true);
                              }}
                            />
                          </label>
                          <DeleteConfirmButton
                            onConfirm={() => handleDeleteReceipt(detailsEntry)}
                            message='Delete this receipt? This cannot be undone.'
                            disabled={deletingReceiptId === detailsEntry.id}
                            className='px-3 py-1.5 rounded text-xs font-bold uppercase bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 transition-colors disabled:opacity-50'
                          >
                            {deletingReceiptId === detailsEntry.id ? 'Deleting…' : '🗑️ Delete'}
                          </DeleteConfirmButton>
                        </>
                      )}
                    </>
                  ) : canManage ? (
                    <label
                      className={`px-3 py-1.5 rounded text-xs font-bold uppercase bg-dark-800 text-gray-300 border border-gray-700 hover:border-cyan hover:text-cyan transition-colors cursor-pointer ${
                        uploadingReceiptId === detailsEntry.id ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingReceiptId === detailsEntry.id ? 'Uploading…' : '📤 Upload Receipt'}
                      <input
                        type='file'
                        className='sr-only'
                        accept='image/jpeg,image/png,image/webp,image/heic,application/pdf'
                        disabled={uploadingReceiptId === detailsEntry.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) handleUploadReceipt(detailsEntry.id, file);
                        }}
                      />
                    </label>
                  ) : (
                    <span className='text-xs text-gray-600'>No receipt attached</span>
                  )}
                </div>
              </div>
            )}

            <div className='pt-3 border-t border-gray-800 text-[11px] text-gray-600 space-y-1'>
              {detailsEntry.approved_at && (
                <p>Approved: {formatDisplayDate(detailsEntry.approved_at)}</p>
              )}
              {detailsEntry.created_at && (
                <p>Logged: {formatDisplayDate(detailsEntry.created_at)}</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <InvoiceReceiptModal
        receipt={invoiceReceipt}
        onClose={() => setInvoiceReceipt(null)}
      />
    </div>
  );
}

/**
 * Top 8 by amount (which 8 is always decided by amount); the 8 rows can then
 * be re-sorted by name or amount.
 */
function TopTotalsTable({ totals, nameLabel, amountLabel }: { totals: Record<string, number>; nameLabel: string; amountLabel: string }) {
  const top = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const { rows, sortProps } = useTableSort(top, {
    name: ([name]) => name,
    amount: { value: ([, amount]) => amount, firstDirection: 'desc' },
  });
  return (
    <Table
      {...sortProps}
      headers={[
        { label: nameLabel, sortKey: 'name' },
        { label: amountLabel, sortKey: 'amount' },
      ]}
    >
      {rows.map(([name, amount]) => (
        <TableRow key={name}>
          <TableCell className='text-gray-300 font-medium'>{name}</TableCell>
          <TableCell className='font-bold text-white'><SensitiveValue>{formatCurrency(amount)}</SensitiveValue></TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
