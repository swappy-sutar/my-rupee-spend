import { Calendar, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function PartnerReportsView() {
  const now = new Date();
  const [reportMode, setReportMode] = useState('monthly'); // 'monthly' | 'yearly' | 'custom'
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const { monthlyReport, yearlyReport, isReportLoading, fetchMonthlyReport, fetchYearlyReport } =
    usePartnerMoneyStore();

  useEffect(() => {
    if (reportMode === 'monthly') {
      fetchMonthlyReport({ year, month }).catch(() => {});
    } else if (reportMode === 'yearly') {
      fetchYearlyReport({ year }).catch(() => {});
    } else if (reportMode === 'custom' && customStart && customEnd) {
      fetchMonthlyReport({ startDate: customStart, endDate: customEnd }).catch(() => {});
    }
  }, [reportMode, year, month, customStart, customEnd, fetchMonthlyReport, fetchYearlyReport]);

  const activeReport = reportMode === 'yearly' ? yearlyReport : monthlyReport;

  const selectPreviousMonth = () => {
    setReportMode('monthly');
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const selectCurrentMonth = () => {
    setReportMode('monthly');
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
  };

  return (
    <div className="space-y-4">
      <div className="sw-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectCurrentMonth}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              reportMode === 'monthly' &&
              month === now.getMonth() + 1 &&
              year === now.getFullYear()
                ? 'bg-sw-primary text-white'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Current Month
          </button>
          <button
            type="button"
            onClick={selectPreviousMonth}
            className="rounded-xl border border-sw-border bg-sw-bg px-3 py-1.5 text-xs font-medium text-sw-muted hover:text-sw-text"
          >
            Previous Month
          </button>
          <button
            type="button"
            onClick={() => setReportMode('yearly')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              reportMode === 'yearly'
                ? 'bg-sw-primary text-white'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Yearly Report
          </button>
          <button
            type="button"
            onClick={() => setReportMode('custom')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              reportMode === 'custom'
                ? 'bg-sw-primary text-white'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Custom Range
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reportMode === 'monthly' && (
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="sw-input py-1.5 text-xs"
            >
              {MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          )}
          {reportMode !== 'custom' && (
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="sw-input py-1.5 text-xs"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
          {reportMode === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="sw-input py-1.5 text-xs"
              />
              <span className="text-xs text-sw-muted">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="sw-input py-1.5 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {isReportLoading ? (
        <div className="sw-card flex items-center justify-center p-10">
          <Loader2 className="h-5 w-5 animate-spin text-sw-primary" />
        </div>
      ) : activeReport ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Money Sent</p>
              <p className="mt-1 text-lg font-bold text-sw-primary">
                {formatPaiseToINR(activeReport.totalMoneySentPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Money Received Back</p>
              <p className="mt-1 text-lg font-bold text-emerald-500">
                {formatPaiseToINR(activeReport.totalMoneyReceivedBackPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Outstanding (Period End)</p>
              <p className="mt-1 text-lg font-bold text-amber-500">
                {formatPaiseToINR(activeReport.totalOutstandingPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Loans Issued</p>
              <p className="mt-1 text-lg font-bold text-sw-text">
                {formatPaiseToINR(activeReport.totalLoansIssuedPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Gifts Given</p>
              <p className="mt-1 text-base font-semibold text-sw-text">
                {formatPaiseToINR(activeReport.totalGiftsGivenPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Financial Support</p>
              <p className="mt-1 text-base font-semibold text-sw-text">
                {formatPaiseToINR(activeReport.totalSupportGivenPaise)}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Transfers / Repayments</p>
              <p className="mt-1 text-base font-semibold text-sw-text">
                {activeReport.newTransfersCount} / {activeReport.repaymentsCount}
              </p>
            </div>
            <div className="sw-card p-4">
              <p className="text-[11px] text-sw-muted">Repaid / Partial / Pending</p>
              <p className="mt-1 text-base font-semibold text-sw-text">
                {activeReport.fullyRepaidCount} / {activeReport.partiallyRepaidCount} /{' '}
                {activeReport.pendingCount}
              </p>
            </div>
          </div>

          {reportMode === 'yearly' && Array.isArray(activeReport.months) && (
            <div className="sw-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-sw-border px-4 py-3">
                <Calendar className="h-4 w-4 text-sw-primary" />
                <h4 className="text-sm font-semibold text-sw-text">
                  {year} Monthly Breakdown
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sw-border bg-sw-bg/60 text-sw-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Month</th>
                      <th className="px-4 py-2.5 font-medium">Sent</th>
                      <th className="px-4 py-2.5 font-medium">Received Back</th>
                      <th className="px-4 py-2.5 font-medium">Outstanding (End)</th>
                      <th className="px-4 py-2.5 font-medium">Transfers</th>
                      <th className="px-4 py-2.5 font-medium">Repayments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sw-border">
                    {activeReport.months.map((m) => (
                      <tr key={m.month} className="hover:bg-sw-bg/40">
                        <td className="px-4 py-2.5 font-medium text-sw-text">
                          {MONTHS[m.month - 1]}
                        </td>
                        <td className="px-4 py-2.5 text-sw-primary">
                          {formatPaiseToINR(m.totalMoneySentPaise)}
                        </td>
                        <td className="px-4 py-2.5 text-emerald-500">
                          {formatPaiseToINR(m.totalMoneyReceivedBackPaise)}
                        </td>
                        <td className="px-4 py-2.5 text-amber-500">
                          {formatPaiseToINR(m.totalOutstandingPaise)}
                        </td>
                        <td className="px-4 py-2.5 text-sw-text">{m.newTransfersCount}</td>
                        <td className="px-4 py-2.5 text-sw-text">{m.repaymentsCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
