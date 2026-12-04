import { Calendar, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { Select } from '../ui/Select';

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

  const prevMonthNum = now.getMonth() === 0 ? 12 : now.getMonth();
  const prevMonthYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const isCurrentMonth =
    reportMode === 'monthly' && month === now.getMonth() + 1 && year === now.getFullYear();
  const isPreviousMonth =
    reportMode === 'monthly' && month === prevMonthNum && year === prevMonthYear;

  return (
    <div className="space-y-4">
      <div className="sw-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={selectCurrentMonth}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              isCurrentMonth
                ? 'bg-sw-primary text-white shadow-sm'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={selectPreviousMonth}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              isPreviousMonth
                ? 'bg-sw-primary text-white shadow-sm'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Last Month
          </button>
          <button
            type="button"
            onClick={() => setReportMode('yearly')}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              reportMode === 'yearly'
                ? 'bg-sw-primary text-white shadow-sm'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Yearly
          </button>
          <button
            type="button"
            onClick={() => setReportMode('custom')}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              reportMode === 'custom'
                ? 'bg-sw-primary text-white shadow-sm'
                : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
            }`}
          >
            Custom
          </button>
        </div>

        <div className="w-full sm:w-auto">
          {reportMode === 'monthly' && (
            <div className="grid grid-cols-2 gap-2">
              <Select
                ariaLabel="Select month"
                value={month}
                onChange={(val) => setMonth(Number(val))}
                buttonClassName="py-2 text-xs"
                options={MONTHS.map((name, idx) => ({ value: idx + 1, label: name }))}
              />
              <Select
                ariaLabel="Select year"
                value={year}
                onChange={(val) => setYear(Number(val))}
                buttonClassName="py-2 text-xs"
                options={[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(
                  (y) => ({ value: y, label: String(y) }),
                )}
              />
            </div>
          )}

          {reportMode === 'yearly' && (
            <Select
              ariaLabel="Select year"
              value={year}
              onChange={(val) => setYear(Number(val))}
              className="sm:w-28"
              buttonClassName="py-2 text-xs"
              options={[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(
                (y) => ({ value: y, label: String(y) }),
              )}
            />
          )}

          {reportMode === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="sw-input min-w-0 w-full py-2 text-xs"
                aria-label="Report start date"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="sw-input min-w-0 w-full py-2 text-xs"
                aria-label="Report end date"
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
