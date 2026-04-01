import Papa from 'papaparse';

const RISK_FREE_RATE = 0.05;

function parsePercent(val) {
  if (!val || val === 'N/A') return null;
  const cleaned = String(val).replace('%', '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

function parseDollar(val) {
  if (!val || val === 'N/A') return null;
  const cleaned = String(val).replace(/[$,]/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

function parseNumber(val) {
  if (!val || val === 'N/A') return null;
  const num = parseFloat(String(val).trim());
  return isNaN(num) ? null : num;
}

function formatAUM(val) {
  if (val == null) return 'N/A';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(1)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${val.toFixed(0)}`;
}

function cleanETF(row) {
  const returnYear1 = parsePercent(row['1 Year Returns']);
  const stdDev = parsePercent(row['Standard Deviation']);
  let sharpeRatio = null;
  if (returnYear1 != null && stdDev != null && stdDev !== 0) {
    sharpeRatio = Math.round(((returnYear1 / 100 - RISK_FREE_RATE) / (stdDev / 100)) * 100) / 100;
  }

  return {
    ticker: row['Ticker'] || '',
    name: row['Name'] || '',
    assetClass: row['Asset Class'] || '',
    category: row['ETF Database Category'] || '',
    price: parseDollar(row['Price']),
    priceRaw: row['Price'] || 'N/A',
    assets: parseDollar(row['Assets']),
    assetsFormatted: formatAUM(parseDollar(row['Assets'])),
    returnYear1,
    returnYear3: parsePercent(row['3 Year Returns']),
    returnYear5: parsePercent(row['5 Year Returns']),
    beta: parseNumber(row['Beta']),
    er: parsePercent(row['ER']),
    stdDev,
    sharpeRatio,
    dividendYield: parsePercent(row['Annual Dividend Yield %']),
    inception: row['Inception'] || '',
  };
}

export async function loadETFData() {
  const response = await fetch('/ETF list.csv');
  const text = await response.text();

  const lines = text.split('\n');
  let dataAsOf = '';
  const metaLine = lines[0];
  const match = metaLine.match(/Data as of (\d{4}-\d{2}-\d{2})/);
  if (match) {
    dataAsOf = match[1];
  }

  const csvText = lines.slice(1).join('\n');

  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const etfs = results.data
          .map(cleanETF)
          .filter(etf => etf.ticker && etf.ticker.length > 0);
        resolve({ etfs, dataAsOf });
      },
      error(err) {
        reject(err);
      },
    });
  });
}
