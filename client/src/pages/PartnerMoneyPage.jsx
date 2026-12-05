import {
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  HandCoins,
  Loader2,
  PiggyBank,
  RotateCcw,
  Send,
  SlidersHorizontal,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PartnerReportsView } from '../components/partnerMoney/PartnerReportsView';
import { PartnerTransferDetailDrawer } from '../components/partnerMoney/PartnerTransferDetailDrawer';
import { ReceiveMoneyModal } from '../components/partnerMoney/ReceiveMoneyModal';
import { SendMoneyModal } from '../components/partnerMoney/SendMoneyModal';
import { SearchBar } from '../components/ui/SearchBar';
import { Tabs } from '../components/ui/Tabs';
import { isNonRepayableTransferType } from '../constants/partnerMoneyConstants';
import { usePartnerMoneyStore } from '../store/usePartnerMoneyStore';
import { formatPaiseToINR } from '../utils/formatCurrency';

const FILTER_PILLS = [
  { key: 'all', label: 'All' },
  { key: 'sent', label: 'Sent' },
  { key: 'received', label: 'Received' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'PARTIALLY_REPAID', label: 'Partially Repaid' },
  { key: 'REPAID', label: 'Repaid' },
  { key: 'GIFT', label: 'Gifts' },
  { key: 'SAVING', label: 'Savings' },
];

function getStatusBadge(status) {
  switch (status) {
    case 'REPAID':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500';
    case 'PARTIALLY_REPAID':
    case 'PENDING':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-500';
    case 'CANCELLED':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-500';
    default:
      return 'border-purple-500/30 bg-purple-500/10 text-sw-primary';
  }
}

function getTransferMonthGroup(dateValue) {
  const d = new Date(dateValue || Date.now());
  if (Number.isNaN(d.getTime())) {
    return { key: 'unknown', label: 'Other' };
  }
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  return { key, label };
}

export function PartnerMoneyPage() {
  const {
    summary,
    partners,
    transfers,
    outstanding,
    isLoading,
    socketConnected,
    fetchDashboard,
    fetchTransfers,
    subscribeRealtime,
    connectPartner,
  } = usePartnerMoneyStore();

  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'outstanding' | 'reports'
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (activeFilter !== 'all' ? 1 : 0) + (startDate ? 1 : 0) + (endDate ? 1 : 0);

  const groupedTransfers = useMemo(() => {
    const groups = new Map();
    for (const t of transfers) {
      const { key, label } = getTransferMonthGroup(t.transferDate);
      if (!groups.has(key)) {
        groups.set(key, { key, label, items: [], totalPaise: 0, savingsPaise: 0 });
      }
      const group = groups.get(key);
      group.items.push(t);
      if (t.repaymentStatus !== 'CANCELLED') {
        if (t.transferType === 'SAVING') {
          group.savingsPaise += t.amountPaise || 0;
        } else {
          group.totalPaise += t.amountPaise || 0;
        }
      }
    }
    return Array.from(groups.values());
  }, [transfers]);

  const [showSendModal, setShowSendModal] = useState(false);
  const [editTransfer, setEditTransfer] = useState(null);
  const [selectedTransferId, setSelectedTransferId] = useState(null);
  const [repayTransfer, setRepayTransfer] = useState(null);
  const [connectEmail, setConnectEmail] = useState('');
  const [showConnectBox, setShowConnectBox] = useState(false);
  const [connectError, setConnectError] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    fetchDashboard().catch(() => { });
    const unsubscribe = subscribeRealtime();
    return () => unsubscribe();
  }, [fetchDashboard, subscribeRealtime]);

  const queryParams = useMemo(() => {
    const params = {};
    if (activeFilter === 'sent' || activeFilter === 'received') {
      params.direction = activeFilter;
    } else if (activeFilter === 'GIFT' || activeFilter === 'SAVING') {
      params.transferType = activeFilter;
    } else if (activeFilter !== 'all') {
      params.status = activeFilter;
    }
    if (search.trim()) params.search = search.trim();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  }, [activeFilter, search, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransfers(queryParams).catch(() => { });
    }, 180);
    return () => clearTimeout(timer);
  }, [queryParams, fetchTransfers]);

  const handleConnectSubmit = async (e) => {
    e.preventDefault();
    setConnectError('');
    setIsConnecting(true);
    try {
      await connectPartner(connectEmail.trim());
      setConnectEmail('');
      setShowConnectBox(false);
    } catch (err) {
      setConnectError(err?.message || 'Unable to connect partner');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-sw-text sm:text-2xl">Partner Money</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${socketConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : 'border-sw-border bg-sw-surface text-sw-muted'
                }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${socketConnected ? 'animate-pulse bg-emerald-500' : 'bg-sw-muted'
                  }`}
              />
              {socketConnected ? 'Live' : 'Connecting'}
            </span>
          </div>
          <p className="text-xs text-sw-muted">
            Track loans, repayments, gifts, and advances with your partner
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowConnectBox((s) => !s)}
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Connect Partner</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSendModal(true)}
            className="sw-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Money</span>
          </button>
        </div>
      </div>

      {showConnectBox && (
        <form
          onSubmit={handleConnectSubmit}
          className="sw-card flex flex-wrap items-center gap-2 border-purple-500/30 p-4"
        >
          <input
            type="email"
            value={connectEmail}
            onChange={(e) => setConnectEmail(e.target.value)}
            placeholder="Enter partner's registered my₹spend email"
            className="sw-input min-w-[220px] flex-1 text-xs"
            required
          />
          <button
            type="submit"
            disabled={isConnecting}
            className="sw-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs disabled:opacity-60"
          >
            {isConnecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isConnecting ? 'Connecting...' : 'Connect'}</span>
          </button>
          {connectError && <p className="w-full text-xs text-rose-500">{connectError}</p>}
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="sw-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Total Sent</span>
            <ArrowUpRight className="h-4 w-4 text-sw-primary" />
          </div>
          <p className="mt-2 text-xl font-bold text-sw-primary">
            {formatPaiseToINR(summary.totalSentPaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            Repaid back: {formatPaiseToINR(summary.totalRepaidToMePaise)}
          </p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Total Received</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-500">
            {formatPaiseToINR(summary.totalReceivedPaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            Repaid by me: {formatPaiseToINR(summary.totalRepaidByMePaise)}
          </p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Outstanding</span>
            <Wallet className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-amber-500">
            {formatPaiseToINR(summary.outstandingReceivablePaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            I owe: {formatPaiseToINR(summary.outstandingPayablePaise)}
          </p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Total Gifts</span>
            <Gift className="h-4 w-4 text-sw-primary" />
          </div>
          <p className="mt-2 text-xl font-bold text-sw-text">
            {formatPaiseToINR(summary.totalGiftsGivenPaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            Received: {formatPaiseToINR(summary.totalGiftsReceivedPaise)}
          </p>
        </div>

        <div className="sw-card col-span-2 p-4 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Savings</span>
            <PiggyBank className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-400">
            {formatPaiseToINR(
              (summary.totalSavingsGivenPaise || 0) + (summary.totalSavingsReceivedPaise || 0)
            )}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            Received: {formatPaiseToINR(summary.totalSavingsReceivedPaise || 0)} &bull; Sent:{' '}
            {formatPaiseToINR(summary.totalSavingsGivenPaise || 0)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { value: 'transactions', label: 'Transactions' },
          { value: 'outstanding', label: `Outstanding (${outstanding.openTransfers?.length || 0})` },
          { value: 'reports', label: 'Reports' },
        ]}
      />

      {/* Tab 1: Transactions */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search purpose, notes, or UTR..."
                className="flex-1"
              />

              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-label="Toggle filters"
                aria-expanded={showFilters}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                  showFilters || activeFilterCount > 0
                    ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                    : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sw-primary px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {showFilters && (
              <div className="sw-card space-y-3 p-3.5 sm:p-4">
                <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {FILTER_PILLS.map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setActiveFilter(pill.key)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        activeFilter === pill.key
                          ? 'bg-sw-primary text-white shadow-sm'
                          : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="grid flex-1 grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium text-sw-muted">
                        From
                      </span>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="sw-input min-w-0 w-full py-2 text-xs"
                        aria-label="Start date"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium text-sw-muted">
                        To
                      </span>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="sw-input min-w-0 w-full py-2 text-xs"
                        aria-label="End date"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setStartDate('');
                      setEndDate('');
                      setActiveFilter('all');
                    }}
                    className="sw-btn-secondary inline-flex shrink-0 items-center justify-center gap-1.5 px-3 py-2 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="sw-card flex items-center justify-center p-10">
              <Loader2 className="h-5 w-5 animate-spin text-sw-primary" />
            </div>
          ) : transfers.length === 0 ? (
            <div className="sw-card p-8 text-center">
              <HandCoins className="mx-auto h-8 w-8 text-sw-primary opacity-75" />
              <h3 className="mt-2 text-sm font-semibold text-sw-text">
                No partner money transfers yet
              </h3>
              <p className="mt-1 text-xs text-sw-muted">
                {partners.length === 0
                  ? 'Connect your partner by email or via Shared Trips, then send your first transfer.'
                  : 'Click Send Money to record a loan, gift, support, or advance.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedTransfers.map((group) => (
                <div key={group.key} className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-sw-muted">
                      {group.label}
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      {group.savingsPaise > 0 && (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                          Saved {formatPaiseToINR(group.savingsPaise)}
                        </span>
                      )}
                      {group.totalPaise > 0 && (
                        <span className="font-medium text-sw-muted">
                          {formatPaiseToINR(group.totalPaise)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {group.items.map((t) => {
                const isSent = t.direction === 'SENT';
                const canRepay =
                  !isSent &&
                  !isNonRepayableTransferType(t.transferType) &&
                  (t.repaymentStatus === 'PENDING' || t.repaymentStatus === 'PARTIALLY_REPAID') &&
                  t.outstandingPaise > 0;

                return (
                  <div
                    key={t.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedTransferId(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTransferId(t.id);
                      }
                    }}
                    className="sw-card block cursor-pointer p-3.5 transition hover:border-purple-500/40 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isSent
                              ? 'bg-sw-accentSubtle text-sw-primary'
                              : 'bg-emerald-500/10 text-emerald-500'
                            }`}
                        >
                          {isSent ? (
                            <ArrowUpRight className="h-4.5 w-4.5" />
                          ) : (
                            <ArrowDownLeft className="h-4.5 w-4.5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-sw-text first-letter:uppercase">
                              {t.purpose}
                            </span>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadge(
                                t.repaymentStatus
                              )}`}
                            >
                              {t.repaymentStatus === 'NOT_APPLICABLE'
                                ? t.transferType
                                : t.repaymentStatus.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-sw-muted">
                            {isSent ? `To ${t.partner?.name}` : `From ${t.partner?.name}`} &bull;{' '}
                            {new Date(t.transferDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                            })}{' '}
                            &bull; {t.transferType}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`text-sm font-bold sm:text-base ${isSent ? 'text-sw-primary' : 'text-emerald-500'
                            }`}
                        >
                          {isSent ? '-' : '+'}
                          {formatPaiseToINR(t.amountPaise)}
                        </p>
                        {!isNonRepayableTransferType(t.transferType) && t.repaymentStatus !== 'CANCELLED' && (
                          <p className="text-[11px] font-medium text-amber-500">
                            {t.repaymentStatus === 'REPAID'
                              ? 'Settled'
                              : `Due ${formatPaiseToINR(t.outstandingPaise)}`}
                          </p>
                        )}
                      </div>
                    </div>

                    {!isNonRepayableTransferType(t.transferType) && t.repaymentStatus !== 'CANCELLED' && (
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sw-bg">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-purple-600 to-emerald-500 transition-all"
                            style={{ width: `${t.repaymentProgressPct}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-[11px] font-medium text-sw-muted">
                          {t.repaymentProgressPct}%
                        </span>
                        {canRepay && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRepayTransfer(t);
                            }}
                            className="sw-btn-primary shrink-0 px-3 py-1 text-[11px]"
                          >
                            Repay
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Outstanding Balances */}
      {activeTab === 'outstanding' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(outstanding.byPartner || []).map((entry) => (
              <div key={entry.partner.id} className="sw-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-sw-text">{entry.partner.name}</h4>
                  </div>
                  <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                    {entry.transfersCount} open
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <p className="text-[10px] text-sw-muted">They Owe Me</p>
                    <p className="font-semibold text-sw-primary">
                      {formatPaiseToINR(entry.receivablePaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-sw-muted">I Owe Them</p>
                    <p className="font-semibold text-amber-500">
                      {formatPaiseToINR(entry.payablePaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-sw-muted">Net Balance</p>
                    <p
                      className={`font-bold ${entry.netPaise >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                    >
                      {formatPaiseToINR(entry.netPaise)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {(outstanding.openTransfers || []).length === 0 && (
            <div className="sw-card p-8 text-center text-xs text-sw-muted">
              All partner loans and advances are settled!
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Monthly & Yearly Reports */}
      {activeTab === 'reports' && <PartnerReportsView />}

      <SendMoneyModal
        isOpen={showSendModal || Boolean(editTransfer)}
        initialTransfer={editTransfer}
        onClose={() => {
          setShowSendModal(false);
          setEditTransfer(null);
        }}
      />
      <PartnerTransferDetailDrawer
        transferId={selectedTransferId}
        onClose={() => setSelectedTransferId(null)}
        onRecordRepayment={(t) => setRepayTransfer(t)}
        onEdit={(t) => {
          setSelectedTransferId(null);
          setEditTransfer(t);
        }}
      />
      <ReceiveMoneyModal
        isOpen={Boolean(repayTransfer)}
        transfer={repayTransfer}
        onClose={() => setRepayTransfer(null)}
      />
    </div>
  );
}
