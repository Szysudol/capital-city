// Everything about how the city looks lives here (plus styles.css for the 2D
// parts), so a later design pass only needs to change these two files.

// The two "streets" of the city, and which buildings stand on each.
export const STREETS = [
  {
    id: 'income',
    title: 'Where revenue goes',
    metrics: ['revenue', 'costOfRevenue', 'rnd', 'sga', 'otherOperating', 'operatingIncome', 'netIncome'],
  },
  {
    id: 'cash',
    title: 'Where cash goes',
    metrics: ['operatingCashFlow', 'capex', 'buybacks', 'dividends', 'acquisitions'],
  },
]

export const METRIC_INFO = {
  revenue:          { name: 'Revenue',           color: '#e8e4da', about: 'Total money coming in from customers.' },
  costOfRevenue:    { name: 'Cost of revenue',   color: '#d9a066', about: 'Direct cost of making and delivering what was sold: parts, data centers, content, shipping.' },
  rnd:              { name: 'R&D',               color: '#7fa7f5', about: 'Research and development: engineers, labs and new products.' },
  sga:              { name: 'Sales & admin',     color: '#e3c26b', about: 'Selling, marketing and running the company (sales, general & administrative).' },
  otherOperating:   { name: 'Other costs',       color: '#9a8f80', about: 'Everything else between revenue and operating profit, e.g. restructuring or legal charges. Calculated: revenue minus the costs above minus operating profit.' },
  operatingIncome:  { name: 'Operating profit',  color: '#6fd3a0', about: 'What is left from revenue after all operating costs.' },
  netIncome:        { name: 'Net income',        color: '#4fbf8a', about: 'The bottom line: profit after interest, taxes and everything else.' },
  operatingCashFlow:{ name: 'Operating cash',    color: '#e8e4da', about: 'Cash the business actually generated from its operations during the year.' },
  capex:            { name: 'Capex',             color: '#5fd0e0', about: 'Capital expenditures: cash spent on buildings, data centers, factories and equipment.' },
  buybacks:         { name: 'Buybacks',          color: '#b18cf0', about: 'Cash spent buying back the company’s own shares.' },
  dividends:        { name: 'Dividends',         color: '#f08cc0', about: 'Cash paid out to shareholders as dividends.' },
  acquisitions:     { name: 'Acquisitions',      color: '#f0a35f', about: 'Cash spent buying other companies (net of the cash those companies held).' },
}

export const SCENE = {
  background: '#0b0c10',
  ground: '#15171d',
  street: '#1d2029',
  loss: '#ef5a5a',        // buildings for negative values (losses)
  windowGlow: '#ffd98a',
  missing: '#5a5f6b',
}
