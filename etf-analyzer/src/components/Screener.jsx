import { useState, useCallback } from 'react';

const FILTERS = [
  { key: 'returnYear1', label: '1Y Return', unit: '%', step: 1 },
  { key: 'returnYear3', label: '3Y Return', unit: '%', step: 1 },
  { key: 'returnYear5', label: '5Y Return', unit: '%', step: 1 },
  { key: 'beta', label: 'Beta', unit: '', step: 0.01 },
  { key: 'er', label: 'Expense Ratio', unit: '%', step: 0.01 },
  { key: 'assets', label: 'Fund Size', unit: '$M', step: 100, isMillions: true },
  { key: 'sharpeRatio', label: 'Sharpe Ratio', unit: '', step: 0.1 },
];

const COLUMNS = [
  { key: 'ticker', label: 'Ticker', align: 'left' },
  { key: 'name', label: 'Name', align: 'left' },
  { key: 'beta', label: 'Beta', align: 'right', fixed: 2 },
  { key: 'returnYear1', label: '1Y Return', align: 'right', pct: true, color: true },
  { key: 'returnYear3', label: '3Y Return', align: 'right', pct: true, color: true },
  { key: 'returnYear5', label: '5Y Return', align: 'right', pct: true, color: true },
  { key: 'er', label: 'ER', align: 'right', pct: true },
  { key: 'sharpeRatio', label: 'Sharpe', align: 'right', fixed: 2, color: true },
  { key: 'assetClass', label: 'Asset Class', align: 'left' },
  { key: 'priceRaw', label: 'Price', align: 'right' },
  { key: 'assetsFormatted', label: 'Fund Size', align: 'right' },
];

function formatCell(etf, col) {
  const val = etf[col.key];
  if (val == null) return 'N/A';
  if (col.pct) return `${val.toFixed(2)}%`;
  if (col.fixed != null) return val.toFixed(col.fixed);
  return val;
}

function cellColor(etf, col) {
  if (!col.color) return '';
  const val = etf[col.key];
  if (val == null) return 'text-gray-400 italic';
  if (val > 0) return 'text-emerald-600';
  if (val < 0) return 'text-red-500';
  return '';
}

export default function Screener({ etfs, portfolio, onAddToPortfolio, onRemoveFromPortfolio }) {
  const [filters, setFilters] = useState({});
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('desc');

  const updateFilter = useCallback((key, side, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [side]: value === '' ? undefined : parseFloat(value),
      },
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    document.querySelectorAll('.filter-input').forEach(el => { el.value = ''; });
  }, []);

  const handleSort = useCallback((key) => {
    setSortKey(prev => {
      if (prev === key) {
        setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        return key;
      }
      setSortDir('desc');
      return key;
    });
  }, []);

  const filtered = etfs.filter(etf => {
    for (const f of FILTERS) {
      const range = filters[f.key];
      if (!range) continue;
      let val = etf[f.key];
      if (f.isMillions && val != null) val = val / 1e6;
      if (range.min != null) {
        if (val == null || val < range.min) return false;
      }
      if (range.max != null) {
        if (val == null || val > range.max) return false;
      }
    }
    return true;
  });

  const sorted = sortKey
    ? [...filtered].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return sortDir === 'asc' ? av - bv : bv - av;
      })
    : filtered;

  const portfolioTickers = new Set(portfolio.map(h => h.ticker));

  return (
    <div className="space-y-6">
      {/* Filter Panel */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Screener Filters</h2>
          <button
            onClick={clearFilters}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
          >
            Clear All
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {FILTERS.map(f => (
            <div key={f.key} className="space-y-1">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {f.label} {f.unit && <span className="text-gray-400">({f.unit})</span>}
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  placeholder="Min"
                  step={f.step}
                  className="filter-input w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  onChange={e => updateFilter(f.key, 'min', e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Max"
                  step={f.step}
                  className="filter-input w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  onChange={e => updateFilter(f.key, 'max', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-gray-600">
          Showing <span className="font-semibold text-gray-900">{sorted.length}</span> of{' '}
          <span className="font-semibold text-gray-900">{etfs.length}</span> ETFs
        </p>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[calc(100vh-120px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0 z-10 shadow-[0_1px_0_0_#e5e7eb]">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide w-10">
                  Add
                </th>
                {COLUMNS.map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className={`px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-900 select-none whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.label}
                    {sortKey === col.key && (
                      <span className="ml-1">{sortDir === 'asc' ? '\u25B2' : '\u25BC'}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-6 py-12 text-center text-gray-500">
                    No ETFs match your filters. Try adjusting the criteria.
                  </td>
                </tr>
              ) : (
                sorted.map(etf => {
                  const inPortfolio = portfolioTickers.has(etf.ticker);
                  return (
                    <tr key={etf.ticker} className={`hover:bg-gray-50 ${inPortfolio ? 'bg-indigo-50' : ''}`}>
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => inPortfolio ? onRemoveFromPortfolio(etf.ticker) : onAddToPortfolio(etf)}
                          className={`w-7 h-7 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                            inPortfolio
                              ? 'bg-red-100 text-red-600 hover:bg-red-200'
                              : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'
                          }`}
                          title={inPortfolio ? 'Remove from portfolio' : 'Add to portfolio'}
                        >
                          {inPortfolio ? '\u2212' : '+'}
                        </button>
                      </td>
                      {COLUMNS.map(col => (
                        <td
                          key={col.key}
                          className={`px-3 py-2 whitespace-nowrap ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          } ${col.key === 'ticker' ? 'font-semibold text-gray-900' : 'text-gray-700'} ${
                            col.key === 'name' ? 'max-w-[200px] truncate' : ''
                          } ${cellColor(etf, col)}`}
                        >
                          {formatCell(etf, col)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
