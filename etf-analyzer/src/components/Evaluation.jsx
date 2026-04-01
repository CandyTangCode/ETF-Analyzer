import { useMemo } from 'react';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { computeWeightedMetrics, computeSectorBreakdown } from '../lib/calculations';

ChartJS.register(ArcElement, Tooltip, Legend);

const CHART_COLORS = [
  '#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd',
  '#818cf8', '#6d28d9', '#4f46e5', '#4338ca',
  '#7c3aed', '#5b21b6', '#3730a3', '#312e81',
  '#a5b4fc', '#c7d2fe', '#e0e7ff', '#ddd6fe',
];

function MetricCard({ label, value, unit, highlight }) {
  return (
    <div className={`bg-white border rounded-xl p-5 shadow-sm ${highlight ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-gray-200'}`}>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">
        {value != null ? value : 'N/A'}
        {value != null && unit && <span className="text-sm font-normal text-gray-500 ml-1">{unit}</span>}
      </p>
    </div>
  );
}

export default function Evaluation({ portfolio, etfMap }) {
  const metrics = useMemo(
    () => computeWeightedMetrics(portfolio, etfMap),
    [portfolio, etfMap]
  );

  const sectors = useMemo(
    () => computeSectorBreakdown(portfolio, etfMap),
    [portfolio, etfMap]
  );

  const totalWeight = portfolio.reduce((sum, h) => sum + h.weight, 0);
  const isValid = Math.abs(totalWeight - 100) < 0.01;

  if (portfolio.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-12 shadow-sm text-center">
        <div className="text-4xl mb-4">&#x1F4CB;</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Portfolio to Evaluate</h3>
        <p className="text-gray-500">Build a portfolio first, then come here to see the evaluation.</p>
      </div>
    );
  }

  if (!isValid) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center">
        <h3 className="text-lg font-semibold text-amber-800 mb-2">Portfolio Not Ready</h3>
        <p className="text-amber-700">
          Your allocations total <span className="font-bold">{totalWeight.toFixed(1)}%</span>. Adjust to exactly 100% to see the evaluation.
        </p>
      </div>
    );
  }

  const pieData = {
    labels: sectors.map(s => s.name),
    datasets: [{
      data: sectors.map(s => s.weight),
      backgroundColor: CHART_COLORS.slice(0, sectors.length),
      borderWidth: 2,
      borderColor: '#fff',
    }],
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          boxWidth: 12,
          padding: 12,
          font: { size: 12 },
          generateLabels(chart) {
            const data = chart.data;
            return data.labels.map((label, i) => ({
              text: `${label} (${data.datasets[0].data[i].toFixed(1)}%)`,
              fillStyle: data.datasets[0].backgroundColor[i],
              strokeStyle: '#fff',
              lineWidth: 2,
              index: i,
            }));
          },
        },
      },
      tooltip: {
        callbacks: {
          label(ctx) {
            return `${ctx.label}: ${ctx.parsed.toFixed(1)}%`;
          },
        },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Weighted Metrics */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Portfolio Metrics (Weighted)</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <MetricCard label="Weighted Beta" value={metrics.beta?.toFixed(2)} highlight />
          <MetricCard label="Sharpe Ratio" value={metrics.sharpe?.toFixed(2)} highlight />
          <MetricCard label="Expense Ratio" value={metrics.er?.toFixed(2)} unit="%" />
          <MetricCard
            label="1Y Return"
            value={metrics.returnYear1?.toFixed(2)}
            unit="%"
            highlight
          />
          <MetricCard
            label="3Y Return"
            value={metrics.returnYear3?.toFixed(2)}
            unit="%"
          />
          <MetricCard
            label="Total AUM"
            value={metrics.totalAssets > 0
              ? metrics.totalAssets >= 1e9
                ? `$${(metrics.totalAssets / 1e9).toFixed(1)}B`
                : `$${(metrics.totalAssets / 1e6).toFixed(0)}M`
              : null
            }
          />
        </div>
      </div>

      {/* Beta Explainer */}
      {metrics.beta != null && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">What Your Beta Means</h2>
          <p className="text-sm text-gray-500 mb-4">
            Your portfolio beta is{' '}
            <span className="font-bold text-gray-900">{metrics.beta.toFixed(2)}</span>
            {' \u2014 '}
            <span className={`font-semibold ${
              metrics.beta < 0 ? 'text-purple-600' :
              metrics.beta < 0.01 ? 'text-gray-600' :
              metrics.beta < 1 ? 'text-blue-600' :
              metrics.beta < 1.01 ? 'text-gray-600' :
              'text-orange-600'
            }`}>
              {metrics.beta < 0 ? 'your portfolio tends to move opposite the market (hedge-like)' :
               metrics.beta < 0.01 ? 'your portfolio has no correlation with the market' :
               metrics.beta < 1 ? 'your portfolio is less volatile than the market (more stable)' :
               metrics.beta < 1.01 ? 'your portfolio moves in line with the market (average risk)' :
               'your portfolio is more volatile than the market (bigger ups & downs)'}
            </span>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Beta Value</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Meaning</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">What It Feels Like</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  { range: '1.0', meaning: 'Moves exactly like the market', feel: 'Average risk', color: 'text-gray-700', highlight: metrics.beta >= 0.95 && metrics.beta <= 1.05 },
                  { range: '> 1.0', meaning: 'More volatile than market', feel: 'Bigger ups & downs', color: 'text-orange-600', highlight: metrics.beta > 1.05 },
                  { range: '< 1.0', meaning: 'Less volatile than market', feel: 'More stable', color: 'text-blue-600', highlight: metrics.beta >= 0.01 && metrics.beta < 0.95 },
                  { range: '0', meaning: 'No correlation', feel: 'Independent', color: 'text-gray-500', highlight: metrics.beta >= -0.01 && metrics.beta < 0.01 },
                  { range: 'Negative', meaning: 'Moves opposite market', feel: 'Hedge-like', color: 'text-purple-600', highlight: metrics.beta < -0.01 },
                ].map(row => (
                  <tr key={row.range} className={row.highlight ? 'bg-indigo-50 font-semibold' : ''}>
                    <td className={`px-4 py-2.5 font-mono font-semibold ${row.color}`}>{row.range}</td>
                    <td className="px-4 py-2.5 text-gray-700">{row.meaning}</td>
                    <td className="px-4 py-2.5 text-gray-500 italic">
                      {row.feel}
                      {row.highlight && <span className="ml-2 text-indigo-600 not-italic text-xs font-bold">&larr; YOU</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sector Breakdown */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Sector Breakdown</h2>
        <div className="h-80">
          <Pie data={pieData} options={pieOptions} />
        </div>
      </div>

      {/* Holdings Detail */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Holdings Detail</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticker</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Weight</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">1Y Return</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">3Y Return</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Beta</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sharpe</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {portfolio.map(h => {
                const etf = etfMap[h.ticker];
                if (!etf) return null;
                return (
                  <tr key={h.ticker} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-900">{h.ticker}</td>
                    <td className="px-4 py-3 text-gray-700">{etf.category || etf.assetClass}</td>
                    <td className="px-4 py-3 text-right font-medium text-indigo-600">{h.weight.toFixed(1)}%</td>
                    <td className={`px-4 py-3 text-right ${etf.returnYear1 > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {etf.returnYear1 != null ? `${etf.returnYear1.toFixed(2)}%` : 'N/A'}
                    </td>
                    <td className={`px-4 py-3 text-right ${etf.returnYear3 > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {etf.returnYear3 != null ? `${etf.returnYear3.toFixed(2)}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {etf.beta != null ? etf.beta.toFixed(2) : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {etf.sharpeRatio != null ? etf.sharpeRatio.toFixed(2) : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {etf.er != null ? `${etf.er.toFixed(2)}%` : 'N/A'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
