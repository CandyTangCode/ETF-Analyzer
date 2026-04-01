import { useState } from 'react';

export default function PortfolioBuilder({ portfolio, onUpdateWeight, onRemove, onClearAll, totalWeight, onSave, saveStatus, user, onSignIn }) {
  const [portfolioName, setPortfolioName] = useState('My Portfolio');

  if (portfolio.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-12 shadow-sm text-center">
        <div className="text-4xl mb-4">&#x1F4CA;</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No ETFs Selected</h3>
        <p className="text-gray-500">
          Go to the Screener tab and click the <span className="font-semibold text-indigo-600">+</span> button
          to add ETFs to your portfolio.
        </p>
      </div>
    );
  }

  const isValid = Math.abs(totalWeight - 100) < 0.01;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-gray-900">Portfolio Builder</h2>
            <input
              type="text"
              value={portfolioName}
              onChange={e => setPortfolioName(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="Portfolio name"
            />
          </div>
          <button
            onClick={onClearAll}
            className="text-sm text-red-600 hover:text-red-800 font-medium cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* Weight Status */}
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm font-medium ${
          isValid
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
        }`}>
          Total Allocation: <span className="font-bold">{totalWeight.toFixed(1)}%</span>
          {!isValid && <span className="ml-2">(Must equal 100%)</span>}
          {isValid && <span className="ml-2">&#x2714; Ready to evaluate</span>}
        </div>

        {/* Holdings Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticker</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">1Y Return</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Beta</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">ER</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Weight (%)
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase w-16">
                  Remove
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {portfolio.map(holding => (
                <tr key={holding.ticker} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-semibold text-gray-900">{holding.ticker}</td>
                  <td className="px-4 py-3 text-gray-700 max-w-[200px] truncate">{holding.name}</td>
                  <td className={`px-4 py-3 text-right ${
                    holding.returnYear1 != null
                      ? holding.returnYear1 > 0 ? 'text-emerald-600' : 'text-red-500'
                      : 'text-gray-400'
                  }`}>
                    {holding.returnYear1 != null ? `${holding.returnYear1.toFixed(2)}%` : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">
                    {holding.beta != null ? holding.beta.toFixed(2) : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">
                    {holding.er != null ? `${holding.er.toFixed(2)}%` : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={holding.weight}
                      onChange={e => onUpdateWeight(holding.ticker, parseFloat(e.target.value) || 0)}
                      className="w-20 px-2 py-1.5 text-sm text-center border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => onRemove(holding.ticker)}
                      className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
                      title="Remove"
                    >
                      &#x2715;
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Equal Weight & Save Buttons */}
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => {
              const equalWeight = Math.round((100 / portfolio.length) * 100) / 100;
              portfolio.forEach(h => onUpdateWeight(h.ticker, equalWeight));
            }}
            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium cursor-pointer"
          >
            Equal Weight
          </button>
          {user ? (
            <button
              onClick={() => onSave(portfolioName)}
              disabled={!isValid || saveStatus === 'saving'}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : 'Save to InsForge'}
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium cursor-pointer transition-colors"
            >
              Sign In to Save
            </button>
          )}
          {saveStatus === 'saved' && (
            <span className="text-sm text-emerald-600 font-medium">Portfolio saved to InsForge!</span>
          )}
          {saveStatus === 'error' && (
            <span className="text-sm text-red-600 font-medium">Failed to save. Try again.</span>
          )}
        </div>
      </div>
    </div>
  );
}
