import { useState, useEffect, useCallback, useMemo } from 'react';
import { loadETFData } from './lib/etfData';
import { computeWeightedMetrics } from './lib/calculations';
import { insforge } from './insforge';
import Screener from './components/Screener';
import PortfolioBuilder from './components/PortfolioBuilder';
import Evaluation from './components/Evaluation';
import AIAnalysis from './components/AIAnalysis';
import AuthModal from './components/AuthModal';

const TABS = [
  { id: 'screener', label: 'Screener', icon: '\uD83D\uDD0D' },
  { id: 'portfolio', label: 'Portfolio Builder', icon: '\uD83D\uDCBC' },
  { id: 'evaluation', label: 'Evaluation', icon: '\uD83D\uDCCA' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('screener');
  const [etfs, setEtfs] = useState([]);
  const [dataAsOf, setDataAsOf] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [portfolio, setPortfolio] = useState([]);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);

  useEffect(() => {
    loadETFData()
      .then(({ etfs, dataAsOf }) => {
        setEtfs(etfs);
        setDataAsOf(dataAsOf);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });

    insforge.auth.getCurrentUser().then(({ data }) => {
      if (data?.user) setUser(data.user);
    });
  }, []);

  const etfMap = useMemo(() => {
    const map = {};
    for (const etf of etfs) {
      map[etf.ticker] = etf;
    }
    return map;
  }, [etfs]);

  const metrics = useMemo(
    () => computeWeightedMetrics(portfolio, etfMap),
    [portfolio, etfMap]
  );

  const addToPortfolio = useCallback((etf) => {
    setPortfolio(prev => {
      if (prev.some(h => h.ticker === etf.ticker)) return prev;
      return [...prev, { ...etf, weight: 0 }];
    });
  }, []);

  const removeFromPortfolio = useCallback((ticker) => {
    setPortfolio(prev => prev.filter(h => h.ticker !== ticker));
  }, []);

  const updateWeight = useCallback((ticker, weight) => {
    setPortfolio(prev => prev.map(h => h.ticker === ticker ? { ...h, weight } : h));
  }, []);

  const clearPortfolio = useCallback(() => {
    setPortfolio([]);
  }, []);

  const savePortfolio = useCallback(async (portfolioName) => {
    if (!user) {
      setShowAuth(true);
      return;
    }

    setSaveStatus('saving');
    try {
      const holdings = portfolio.map(h => ({ ticker: h.ticker, weight: h.weight }));
      const { error: dbError } = await insforge.database
        .from('portfolios')
        .insert([{
          user_id: user.id,
          name: portfolioName || 'My Portfolio',
          holdings,
          metrics: {
            beta: metrics.beta,
            sharpe: metrics.sharpe,
            er: metrics.er,
            returnYear1: metrics.returnYear1,
            returnYear3: metrics.returnYear3,
            totalAssets: metrics.totalAssets,
          },
        }]);
      if (dbError) throw dbError;
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err) {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [user, portfolio, metrics]);

  const handleSignOut = useCallback(async () => {
    await insforge.auth.signOut();
    setUser(null);
  }, []);

  const totalWeight = portfolio.reduce((sum, h) => sum + h.weight, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading 4,400+ ETFs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 max-w-md text-center">
          <p className="text-red-800 font-semibold mb-2">Failed to load ETF data</p>
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuth={(u) => setUser(u)}
        />
      )}

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-900">Lee ETF Analyzer</h1>
              {dataAsOf && (
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                  Data: {dataAsOf}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {portfolio.length > 0 && (
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full font-medium">
                  {portfolio.length} ETF{portfolio.length !== 1 ? 's' : ''} in portfolio
                </span>
              )}
              {user ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">{user.email}</span>
                  <button
                    onClick={handleSignOut}
                    className="text-sm text-gray-500 hover:text-gray-700 font-medium cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuth(true)}
                  className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 cursor-pointer transition-colors"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex gap-1 -mb-px">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-1.5">{tab.icon}</span>
                {tab.label}
                {tab.id === 'portfolio' && portfolio.length > 0 && (
                  <span className="ml-1.5 bg-indigo-100 text-indigo-700 text-xs px-1.5 py-0.5 rounded-full">
                    {portfolio.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'screener' && (
          <Screener
            etfs={etfs}
            portfolio={portfolio}
            onAddToPortfolio={addToPortfolio}
            onRemoveFromPortfolio={removeFromPortfolio}
          />
        )}
        {activeTab === 'portfolio' && (
          <PortfolioBuilder
            portfolio={portfolio}
            onUpdateWeight={updateWeight}
            onRemove={removeFromPortfolio}
            onClearAll={clearPortfolio}
            totalWeight={totalWeight}
            onSave={savePortfolio}
            saveStatus={saveStatus}
            user={user}
            onSignIn={() => setShowAuth(true)}
          />
        )}
        {activeTab === 'evaluation' && (
          <div className="space-y-6">
            <Evaluation
              portfolio={portfolio}
              etfMap={etfMap}
            />
            <AIAnalysis
              portfolio={portfolio}
              etfMap={etfMap}
              metrics={metrics}
            />
          </div>
        )}
      </main>
    </div>
  );
}
