import { useState, useRef } from 'react';
import { insforge } from '../insforge';

export default function AIAnalysis({ portfolio, etfMap, metrics }) {
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const totalWeight = portfolio.reduce((sum, h) => sum + h.weight, 0);
  const isValid = Math.abs(totalWeight - 100) < 0.01;

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    setAnalysis('');

    const holdingsDesc = portfolio.map(h => {
      const etf = etfMap[h.ticker];
      if (!etf) return `${h.ticker}: ${h.weight}%`;
      return `${h.ticker} (${etf.name}): ${h.weight}% allocation, Category: ${etf.category || etf.assetClass}, 1Y Return: ${etf.returnYear1 != null ? etf.returnYear1.toFixed(2) + '%' : 'N/A'}, 3Y Return: ${etf.returnYear3 != null ? etf.returnYear3.toFixed(2) + '%' : 'N/A'}, Beta: ${etf.beta != null ? etf.beta.toFixed(2) : 'N/A'}, ER: ${etf.er != null ? etf.er.toFixed(2) + '%' : 'N/A'}, Sharpe: ${etf.sharpeRatio != null ? etf.sharpeRatio.toFixed(2) : 'N/A'}`;
    }).join('\n');

    const prompt = `You are a professional ETF portfolio analyst. Analyze this portfolio and provide actionable insights.

Portfolio Holdings:
${holdingsDesc}

Weighted Portfolio Metrics:
- Beta: ${metrics.beta != null ? metrics.beta.toFixed(2) : 'N/A'}
- Sharpe Ratio: ${metrics.sharpe != null ? metrics.sharpe.toFixed(2) : 'N/A'}
- Expense Ratio: ${metrics.er != null ? metrics.er.toFixed(2) + '%' : 'N/A'}
- 1Y Return: ${metrics.returnYear1 != null ? metrics.returnYear1.toFixed(2) + '%' : 'N/A'}
- 3Y Return: ${metrics.returnYear3 != null ? metrics.returnYear3.toFixed(2) + '%' : 'N/A'}

Provide a concise analysis covering:
1. Overall portfolio assessment (risk level, diversification)
2. Sector concentration risks
3. Key strengths of this portfolio
4. Potential improvements or rebalancing suggestions
5. A brief summary sentence

Keep the tone professional but accessible. Use bullet points. Be specific about the ETFs in the portfolio.`;

    try {
      const stream = await insforge.ai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        stream: true,
        temperature: 0.7,
        max_tokens: 1000,
      });

      let fullText = '';
      for await (const chunk of stream) {
        const content = chunk.choices?.[0]?.delta?.content;
        if (content) {
          fullText += content;
          setAnalysis(fullText);
        }
      }
    } catch (err) {
      setError(err.message || 'AI analysis failed. Make sure you are signed in.');
    } finally {
      setLoading(false);
    }
  };

  if (portfolio.length === 0) {
    return null;
  }

  if (!isValid) {
    return null;
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">AI Portfolio Analysis</h2>
        <button
          onClick={runAnalysis}
          disabled={loading}
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          {loading ? 'Analyzing...' : analysis ? 'Re-analyze' : 'Analyze Portfolio'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 mb-4">
          {error}
        </div>
      )}

      {loading && !analysis && (
        <div className="flex items-center gap-3 text-gray-500 py-8 justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
          <span>InsForge AI is analyzing your portfolio...</span>
        </div>
      )}

      {analysis && (
        <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed">
          {analysis}
          {loading && <span className="inline-block w-2 h-5 bg-indigo-600 animate-pulse ml-0.5 align-text-bottom"></span>}
        </div>
      )}

      {!analysis && !loading && !error && (
        <p className="text-gray-500 text-sm text-center py-4">
          Click "Analyze Portfolio" to get AI-powered insights about your portfolio composition, risk, and diversification.
        </p>
      )}

      <p className="text-xs text-gray-400 mt-4 text-right">Powered by InsForge AI</p>
    </div>
  );
}
