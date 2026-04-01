# Lee ETF Analyzer -- Spec

## 1. One-Liner

An AI-powered ETF screening and portfolio builder that lets investors filter 4,400+ ETFs by risk/return metrics, build a weighted portfolio, and get instant AI-driven portfolio evaluation -- powered by InsForge Auth, Database, and AI.

## 2. Live URL

**https://a39mw6p7.insforge.site**

## 3. Target User

Self-directed retail investors who want a data-driven way to screen ETFs and understand how their portfolio is balanced before investing.

## 4. Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite` plugin) |
| Charts | Chart.js 4 + react-chartjs-2 |
| CSV Parsing | PapaParse |
| Auth | InsForge SDK (`signUp`, `signInWithPassword`, `signOut`) |
| Database | InsForge Database (`from('portfolios').insert / select`) |
| AI | InsForge AI (`ai.chat.completions.create` with SSE streaming) |
| Hosting | InsForge Deployments |

## 5. Data Source

- **File:** `public/ETF list.csv` (~4,465 ETFs, 65 columns)
- **Date:** Data as of 2026-03-17
- **Parsed client-side** via PapaParse on app load (no backend API needed for data)

### Available Metrics (from CSV)

| Metric | CSV Column | Type |
|--------|-----------|------|
| 1-Year Return | `1 Year Returns` | Percentage |
| 3-Year Return | `3 Year Returns` | Percentage |
| 5-Year Return | `5 Year Returns` | Percentage |
| Beta | `Beta` | Number |
| Expense Ratio | `ER` | Percentage |
| Fund Size (AUM) | `Assets` | Dollar amount |
| Standard Deviation | `Standard Deviation` | Percentage |

### Calculated Metric

- **Sharpe Ratio** = `(1Y Return - 5%) / Standard Deviation` (using 5% as risk-free rate proxy)

### Cut from Scope

- 10-Year Return (not in CSV)
- Lifetime Return (not in CSV)
- Short Interest (not in CSV)
- Alpha (estimation too imprecise)

## 6. Architecture

```
+-----------------------------------------------------+
|                    FRONTEND                          |
|         React + Vite + Tailwind + Chart.js          |
|                                                     |
|  +----------+ +--------------+ +----------------+  |
|  | Screener |>| Portfolio    |>| Evaluation     |  |
|  | (filters)| | Builder      | | (charts + AI)  |  |
|  +----------+ +--------------+ +----------------+  |
|         |              |               |            |
+---------+--------------+---------------+------------+
          |              |               |
+---------+--------------+---------------+------------+
|         v    INSFORGE BACKEND          v            |
|                                                     |
|  +--------------+  +---------+  +--------------+   |
|  | Auth         |  | Database|  | AI API       |   |
|  | (email/pass) |  | (save   |  | (portfolio   |   |
|  |              |  | portf.) |  |  analysis)   |   |
|  +--------------+  +---------+  +--------------+   |
+-----------------------------------------------------+
```

## 7. Core Features

### Part 1: ETF Screener (`Screener.jsx`)

- **7 filters** with min/max inputs: 1Y Return, 3Y Return, 5Y Return, Beta, Expense Ratio, Fund Size ($M), Sharpe Ratio
- **Sortable columns** (click header to sort asc/desc)
- **Column order:** Ticker, Name, Beta, 1Y Return, 3Y Return, 5Y Return, ER, Sharpe, Asset Class, Price, Fund Size
- **Sticky header** remains visible while scrolling (`max-h-[calc(100vh-120px)]`)
- **Color-coded** returns: green for positive, red for negative
- **Add/remove** buttons to manage portfolio from the screener
- **Clear All** button to reset all filters
- Shows count: "Showing X of Y ETFs"

### Part 2: Portfolio Builder (`PortfolioBuilder.jsx`)

- Shows selected ETFs with editable weight % inputs
- **Equal Weight** button distributes allocation evenly
- **Portfolio name** input field
- **Allocation status bar:** green at 100%, amber otherwise
- **Save to InsForge** button (requires authentication)
- **Sign In to Save** button shown if not authenticated
- Save status feedback: Saving... / Saved! / Failed

### Part 3: Portfolio Evaluation (`Evaluation.jsx` + `AIAnalysis.jsx`)

#### Weighted Metrics (6 cards)
- Weighted Beta (highlighted)
- Sharpe Ratio (highlighted)
- Expense Ratio
- 1-Year Return (highlighted)
- 3-Year Return
- Total AUM

#### Beta Explainer Table
- Dynamic interpretation card explaining the portfolio's beta
- Color-coded rows: 1.0 (gray), >1.0 (orange), <1.0 (blue), 0 (gray), Negative (purple)
- "YOU" indicator highlights the row matching the portfolio's beta

#### Sector Breakdown Pie Chart
- Chart.js Pie chart with indigo color palette
- Legend with percentage labels
- Sectors derived from `ETF Database Category` field

#### Holdings Detail Table
- Per-ETF breakdown: Ticker, Category, Weight, 1Y Return, 3Y Return, Beta, Sharpe, ER

#### AI Portfolio Analysis (InsForge AI)
- Streams analysis via `insforge.ai.chat.completions.create()` with SSE
- Model: `openai/gpt-4o-mini`
- Covers: risk assessment, sector concentration, strengths, improvement suggestions
- Blinking cursor animation during streaming
- "Powered by InsForge AI" footer

### Authentication (`AuthModal.jsx`)

- Modal with Sign In / Sign Up toggle
- Email + Password + Name (for sign-up) fields
- Uses `insforge.auth.signUp()` and `insforge.auth.signInWithPassword()`
- Session persisted via `insforge.auth.getCurrentUser()` on load
- Sign Out in header
- Email verification disabled for demo convenience

## 8. InsForge Integration Summary

| Feature | InsForge Service | Method |
|---------|-----------------|--------|
| Sign Up | Auth | `insforge.auth.signUp({ email, password, name })` |
| Sign In | Auth | `insforge.auth.signInWithPassword({ email, password })` |
| Sign Out | Auth | `insforge.auth.signOut()` |
| Session Check | Auth | `insforge.auth.getCurrentUser()` |
| Save Portfolio | Database | `insforge.database.from('portfolios').insert([{...}])` |
| AI Analysis | AI | `insforge.ai.chat.completions.create({ model, messages, stream: true })` |
| Hosting | Deployments | `npx @insforge/cli deployments deploy ./dist` |

**InsForge Project:**
- App Key: `a39mw6p7`
- Region: `us-west`
- OSS Host: `https://a39mw6p7.us-west.insforge.app`

## 9. Database Schema

```sql
CREATE TABLE portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  holdings JSONB NOT NULL,   -- [{"ticker": "VOO", "weight": 30}, ...]
  metrics JSONB,             -- {"beta": 0.92, "sharpe": 1.4, "er": 0.08, ...}
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;

-- Users can only insert their own rows
CREATE POLICY owner_insert ON portfolios FOR INSERT WITH CHECK (user_id = auth.uid());

-- Users can only read their own rows
CREATE POLICY owner_select ON portfolios FOR SELECT USING (user_id = auth.uid());
```

## 10. File Structure

```
etf-analyzer/
  index.html
  package.json
  vite.config.js
  public/
    ETF list.csv              # ~4,465 ETFs, 65 columns
    favicon.svg
    icons.svg
  src/
    main.jsx                  # App entry point
    App.jsx                   # Main layout, tabs, auth state, portfolio state
    insforge.js               # InsForge client initialization
    index.css                 # Tailwind import (@import "tailwindcss")
    lib/
      etfData.js              # CSV fetch, parse, clean, Sharpe calculation
      calculations.js         # Weighted metrics, sector breakdown
    components/
      Screener.jsx            # Filter panel + sortable results table
      PortfolioBuilder.jsx    # ETF selection + weight allocation + save
      Evaluation.jsx          # Metric cards + beta explainer + pie chart + holdings
      AIAnalysis.jsx          # InsForge AI streaming analysis
      AuthModal.jsx           # Sign in / sign up modal
  .insforge/
    project.json              # InsForge project config
```

## 11. Key Implementation Details

### CSV Parsing (`etfData.js`)
- Row 1 of CSV is metadata (`Data as of 2026-03-17`), stripped before parsing
- `cleanETF()` converts: `parsePercent()` for %, `parseDollar()` for $, `parseNumber()` for raw numbers
- N/A values become `null`
- Sharpe Ratio: `Math.round(((returnYear1/100 - 0.05) / (stdDev/100)) * 100) / 100`

### Weighted Metrics (`calculations.js`)
- Each metric weighted by allocation percentage (`weight / 100`)
- Handles null values: only includes ETFs with valid data for each metric
- Normalizes by valid weight sum to avoid skew from missing data

### Fund Size Filter
- User inputs in millions ($M)
- Internally multiplied by `1e6` when filtering against raw `Assets` value

### Database Insert Format
- InsForge requires array format: `insert([{...}])` not `insert({...})`

## 12. Demo Script (2 Minutes)

> **[0:00-0:15] Hook:**
> "Every year, $500 billion flows into ETFs -- but most investors pick them blindly. We built Lee ETF Analyzer that screens 4,400+ ETFs, lets you build a portfolio, and uses AI to tell you if your portfolio is actually balanced."

> **[0:15-0:45] Part 1 -- Screener:**
> *Show the filter panel.* "I want ETFs with at least 10% annual return, beta under 1.2, and expense ratio under 0.5%." *Set filters. Table updates instantly.* "From 4,400 ETFs down to a focused set. These are my candidates."

> **[0:45-1:15] Part 2 -- Portfolio Builder:**
> *Click 'Add' on 4-5 ETFs.* "I'll allocate across these ETFs." *Enter percentages. Hit Equal Weight.* "I sign in with InsForge Auth, then save -- this portfolio is stored in my InsForge database so I can come back to it."

> **[1:15-1:50] Part 3 -- Evaluation:**
> *Switch to Evaluation tab.* "Here's my portfolio at a glance: weighted beta, Sharpe ratio, blended expense ratio." *Show beta explainer.* "The app tells me exactly what my beta means." *Show pie chart.* "And here's my sector breakdown."

> **[1:50-2:00] AI Analysis + Close:**
> *Click Analyze Portfolio.* "InsForge AI streams a real-time analysis -- flags concentration risks, suggests improvements. Three InsForge services in one app: Auth, Database, AI. That's Lee ETF Analyzer."

## 13. Verification Checklist

- [x] `npm run dev` -- app loads, CSV parses, table renders with 4,400+ ETFs
- [x] Set filters -- table filters instantly
- [x] Select ETFs + enter allocations -- portfolio state updates
- [x] Save portfolio -- row created in InsForge DB
- [x] Evaluation page -- pie chart renders, weighted metrics correct
- [x] Beta explainer -- dynamic highlighting matches portfolio beta
- [x] AI analysis -- streams response about portfolio composition
- [x] Auth flow -- sign up, sign in, portfolio tied to user
- [x] Deployed to InsForge hosting
- [x] No duplicate ETF entries (OILU deduplicated)
