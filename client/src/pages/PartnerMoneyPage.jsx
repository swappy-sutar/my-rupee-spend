import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Gift,
  HandCoins,
  Loader2,
  Search,
  Send,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PartnerReportsView } from '../components/partnerMoney/PartnerReportsView';
import { ReceiveMoneyModal } from '../components/partnerMoney/ReceiveMoneyModal';
import { SendMoneyModal } from '../components/partnerMoney/SendMoneyModal';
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

export function PartnerMoneyPage() {
  const {
    summary,
    partners,
    transfers,
    outstanding,
    notifications,
    unreadCount,
    isLoading,
    socketConnected,
    fetchDashboard,
    fetchTransfers,
    subscribeRealtime,
    markNotificationRead,
    markAllNotificationsRead,
    connectPartner,
  } = usePartnerMoneyStore();

  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'outstanding' | 'reports'
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showSendModal, setShowSendModal] = useState(false);
  const [repayTransfer, setRepayTransfer] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [connectEmail, setConnectEmail] = useState('');
  const [showConnectBox, setShowConnectBox] = useState(false);
  const [connectError, setConnectError] = useState('');

  useEffect(() => {
    fetchDashboard().catch(() => {});
    const unsubscribe = subscribeRealtime();
    return () => unsubscribe();
  }, [fetchDashboard, subscribeRealtime]);

  const queryParams = useMemo(() => {
    const params = {};
    if (activeFilter === 'sent' || activeFilter === 'received') {
      params.direction = activeFilter;
    } else if (activeFilter === 'GIFT') {
      params.transferType = 'GIFT';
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
      fetchTransfers(queryParams).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [queryParams, fetchTransfers]);

  const handleConnectSubmit = async (e) => {
    e.preventDefault();
    setConnectError('');
    try {
      await connectPartner(connectEmail.trim());
      setConnectEmail('');
      setShowConnectBox(false);
    } catch (err) {
      setConnectError(err?.message || 'Unable to connect partner');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-sw-text sm:text-2xl">Partner Money</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                socketConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : 'border-sw-border bg-sw-surface text-sw-muted'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  socketConnected ? 'animate-pulse bg-emerald-500' : 'bg-sw-muted'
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
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications((s) => !s)}
              className="sw-btn-secondary relative inline-flex items-center gap-1.5 px-3 py-2 text-xs"
              aria-label="Partner money notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-sw-primary px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-sw-border bg-sw-surface p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-sw-text">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="text-[11px] font-medium text-sw-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-64 space-y-1.5 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-sw-muted">No notifications yet</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => !n.isRead && markNotificationRead(n.id)}
                        className={`w-full rounded-xl border p-2.5 text-left transition ${
                          n.isRead
                            ? 'border-sw-border bg-sw-bg/40 text-sw-muted'
                            : 'border-purple-500/30 bg-sw-accentSubtle/40 text-sw-text'
                        }`}
                      >
                        <p className="text-xs font-semibold">{n.title}</p>
                        <p className="mt-0.5 text-[11px] opacity-90">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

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
          <button type="submit" className="sw-btn-primary px-4 py-2 text-xs">
            Connect
          </button>
          {connectError && <p className="w-full text-xs text-rose-500">{connectError}</p>}
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sw-border pb-2">
        {[
          { key: 'transactions', label: 'Transaction History' },
          { key: 'outstanding', label: `Outstanding Balances (${outstanding.openTransfers?.length || 0})` },
          { key: 'reports', label: 'Monthly & Yearly Reports' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-sw-primary text-white shadow-sm'
                : 'text-sw-muted hover:bg-sw-surface hover:text-sw-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Transactions */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="sw-card space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sw-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search purpose, notes, or UTR..."
                  className="sw-input w-full pl-8 text-xs"
                />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="sw-input py-1.5 text-xs"
                aria-label="Start date"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="sw-input py-1.5 text-xs"
                aria-label="End date"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTER_PILLS.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setActiveFilter(pill.key)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    activeFilter === pill.key
                      ? 'bg-sw-primary text-white'
                      : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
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
            <div className="space-y-3">
              {transfers.map((t) => {
                const isSent = t.direction === 'SENT';
                const canRepay =
                  t.transferType !== 'GIFT' &&
                  (t.repaymentStatus === 'PENDING' || t.repaymentStatus === 'PARTIALLY_REPAID') &&
                  t.outstandingPaise > 0;

                return (
                  <div key={t.id} className="sw-card p-4 transition hover:border-purple-500/40">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isSent
                              ? 'bg-sw-accentSubtle text-sw-primary'
                              : 'bg-emerald-500/10 text-emerald-500'
                          }`}
                        >
                          {isSent ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : (
                            <ArrowDownLeft className="h-4 w-4" />
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-sw-text">
                              {t.purpose}
                            </span>
                            <span className="rounded-md bg-sw-bg px-2 py-0.5 text-[10px] font-semibold uppercase text-sw-muted">
                              {t.transferType}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadge(
                                t.repaymentStatus
                              )}`}
                            >
                              {t.repaymentStatus.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-sw-muted">
                            {isSent ? `To ${t.partner?.name}` : `From ${t.partner?.name}`} &bull;{' '}
                            {new Date(t.transferDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}{' '}
                            &bull; {t.paymentMethod.replace('_', ' ').toUpperCase()}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p
                          className={`text-base font-bold ${
                            isSent ? 'text-sw-primary' : 'text-emerald-500'
                          }`}
                        >
                          {isSent ? '-' : '+'}
                          {formatPaiseToINR(t.amountPaise)}
                        </p>
                        {t.transferType !== 'GIFT' && t.repaymentStatus !== 'CANCELLED' && (
                          <p className="text-[11px] text-amber-500">
                            Outstanding: {formatPaiseToINR(t.outstandingPaise)}
                          </p>
                        )}
                      </div>
                    </div>

                    {t.transferType !== 'GIFT' && t.repaymentStatus !== 'CANCELLED' && (
                      <div className="mt-3">
                        <div className="mb-1 flex justify-between text-[11px] text-sw-muted">
                          <span>Repaid: {formatPaiseToINR(t.totalRepaidPaise)}</span>
                          <span>{t.repaymentProgressPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-sw-bg">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-purple-600 to-emerald-500 transition-all"
                            style={{ width: `${t.repaymentProgressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      <Link
                        to={`/partner-money/transfers/${t.id}`}
                        className="sw-btn-secondary px-3 py-1.5 text-xs"
                      >
                        View Details
                      </Link>
                      {canRepay && (
                        <button
                          type="button"
                          onClick={() => setRepayTransfer(t)}
                          className="sw-btn-primary px-3 py-1.5 text-xs"
                        >
                          Record Repayment
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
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
                    <p className="text-[11px] text-sw-muted">{entry.partner.email}</p>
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
                      className={`font-bold ${
                        entry.netPaise >= 0 ? 'text-emerald-500' : 'text-rose-500'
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

      <SendMoneyModal isOpen={showSendModal} onClose={() => setShowSendModal(false)} />
      <ReceiveMoneyModal
        isOpen={Boolean(repayTransfer)}
        transfer={repayTransfer}
        onClose={() => setRepayTransfer(null)}
      />
    </div>
  );
}
