// Everything about how the city looks lives here (plus styles.css for the 2D
// parts), so a later design pass only needs to change these two files.
// Each company's own building colours and shapes are in
// pipeline/config/companies.json ("style").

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

// Icons are simple line drawings on a 24x24 grid (SVG path data). The same
// drawing is used on the rooftop signs and in the side panel.
export const METRIC_INFO = {
  revenue: {
    name: 'Revenue',
    about: 'Total money coming in from customers: everything the company sold in the period.',
    icon: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M15 8.6c-.6-1-1.7-1.6-3-1.6-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.6 M12 5.5v13',
  },
  costOfRevenue: {
    name: 'Cost of revenue',
    about: 'The direct cost of making and delivering what was sold: parts and manufacturing, data-center running costs, content, shipping.',
    icon: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  },
  rnd: {
    name: 'R&D',
    about: 'Research and development: engineers, labs and building future products. A signal of how much a company invests in what comes next.',
    icon: 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3 M7.6 15h8.8',
  },
  sga: {
    name: 'Sales & admin',
    about: 'Selling, marketing and running the company: sales teams, advertising, offices, legal and management (sales, general & administrative).',
    icon: 'M3 10v4h3l8 4V6l-8 4z M18 9a4 4 0 0 1 0 6 M6 14l1.5 5h3L9 15',
  },
  otherOperating: {
    name: 'Other costs',
    about: 'Everything else between revenue and operating profit, such as restructuring, legal settlements or write-downs. Calculated: revenue minus the costs above minus operating profit.',
    icon: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M7.5 12h.5 M11.75 12h.5 M16 12h.5',
  },
  operatingIncome: {
    name: 'Operating profit',
    about: 'What the core business earned: revenue minus all operating costs, before interest and taxes.',
    icon: 'M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1 M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M14 9.9c-.4-.6-1.1-1-2-1-1.1 0-2 .6-2 1.4 0 2 4 1 4 3 0 .8-.9 1.4-2 1.4-.9 0-1.7-.4-2.1-1 M12 7.9v8.2',
  },
  netIncome: {
    name: 'Net income',
    about: 'The bottom line: profit after interest, taxes and everything else.',
    icon: 'M4 7c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3z M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7 M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  },
  operatingCashFlow: {
    name: 'Operating cash',
    about: 'Cash the business actually generated from its operations. This is the pot that pays for capex, buybacks, dividends and acquisitions.',
    icon: 'M2 6h20v12H2z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M5.5 9.5h.5 M18 14.5h.5',
  },
  capex: {
    name: 'Capex',
    about: 'Capital expenditures: cash spent on physical things like data centers, factories, offices and equipment. The clearest signal of AI infrastructure spending.',
    icon: 'M4 21h8 M7 21V4 M7 4h13 M7 4L4 8h3 M17 4v6 M15.5 10h3v3h-3z M7 8l4-4',
  },
  buybacks: {
    name: 'Buybacks',
    about: 'Cash spent buying back the company’s own shares, which returns money to shareholders.',
    icon: 'M20 12a8 8 0 0 1-14.3 4.9 M4 12a8 8 0 0 1 14.3-4.9 M18.5 3v4.2h-4.2 M5.5 21v-4.2h4.2',
  },
  dividends: {
    name: 'Dividends',
    about: 'Cash paid out directly to shareholders as dividends.',
    icon: 'M2 15h3l5 2h4a1.5 1.5 0 0 0 0-3h-3 M14 14l5-2.5a1.6 1.6 0 0 1 2 2.4L15 19H8l-3-1.5 M15 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  },
  acquisitions: {
    name: 'Acquisitions',
    about: 'Cash spent buying other companies (net of the cash those companies held).',
    icon: 'M3 4h7v7H3z M14 13h7v7h-7z M10 7.5h4a3 3 0 0 1 3 3V13',
  },
}

export const SCENE = {
  background: '#f6f6f3',
  ground: '#ebeae5',
  street: '#dedcd6',
  plaza: '#f1f0ec',
  loss: '#d8342c',
  sun: '#fff2dd',
  sky: '#dce9ff',
  bounce: '#e9e2d4',
}
