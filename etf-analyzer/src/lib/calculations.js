export function computeWeightedMetrics(holdings, etfMap) {
  let weightedBeta = 0;
  let weightedER = 0;
  let weightedSharpe = 0;
  let weightedReturn1Y = 0;
  let weightedReturn3Y = 0;
  let totalAssets = 0;
  let validBetaWeight = 0;
  let validERWeight = 0;
  let validSharpeWeight = 0;
  let validReturn1YWeight = 0;
  let validReturn3YWeight = 0;

  for (const { ticker, weight } of holdings) {
    const etf = etfMap[ticker];
    if (!etf) continue;
    const w = weight / 100;

    if (etf.beta != null) {
      weightedBeta += etf.beta * w;
      validBetaWeight += w;
    }
    if (etf.er != null) {
      weightedER += etf.er * w;
      validERWeight += w;
    }
    if (etf.sharpeRatio != null) {
      weightedSharpe += etf.sharpeRatio * w;
      validSharpeWeight += w;
    }
    if (etf.returnYear1 != null) {
      weightedReturn1Y += etf.returnYear1 * w;
      validReturn1YWeight += w;
    }
    if (etf.returnYear3 != null) {
      weightedReturn3Y += etf.returnYear3 * w;
      validReturn3YWeight += w;
    }
    if (etf.assets != null) {
      totalAssets += etf.assets * w;
    }
  }

  return {
    beta: validBetaWeight > 0 ? Math.round((weightedBeta / validBetaWeight) * 100) / 100 : null,
    er: validERWeight > 0 ? Math.round((weightedER / validERWeight) * 100) / 100 : null,
    sharpe: validSharpeWeight > 0 ? Math.round((weightedSharpe / validSharpeWeight) * 100) / 100 : null,
    returnYear1: validReturn1YWeight > 0 ? Math.round((weightedReturn1Y / validReturn1YWeight) * 100) / 100 : null,
    returnYear3: validReturn3YWeight > 0 ? Math.round((weightedReturn3Y / validReturn3YWeight) * 100) / 100 : null,
    totalAssets,
  };
}

export function computeSectorBreakdown(holdings, etfMap) {
  const sectors = {};
  for (const { ticker, weight } of holdings) {
    const etf = etfMap[ticker];
    if (!etf) continue;
    const category = etf.category || etf.assetClass || 'Unknown';
    sectors[category] = (sectors[category] || 0) + weight;
  }

  return Object.entries(sectors)
    .map(([name, weight]) => ({ name, weight }))
    .sort((a, b) => b.weight - a.weight);
}
