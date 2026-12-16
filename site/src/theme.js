// Everything about how the city looks lives here (plus styles.css for the
// panels and buttons), so a later design pass only needs to change these two files.
// Each company's own building colours and shapes are in
// pipeline/config/companies.json ("style").

// The two "streets" of the city, and which buildings stand on each.
// Each row's colour: blue for "where revenue goes", green for "where cash goes".
// Used for the row signs, the writing on the flags, and the ground under the towers.
export const ROW_COLORS = ['#1d4f8c', '#1f5c45']  // deep: signs and flag text
export const ROW_TINTS = ['#4f86cc', '#43a072']   // lighter: the foundations and the glow around them

export const STREETS = [
  {
    id: 'income',
    title: 'Where revenue goes',
    subtitle: 'Every dollar of sales, and what it pays for',
    metrics: ['revenue', 'costOfRevenue', 'rnd', 'sga', 'operatingIncome', 'netIncome'],
  },
  {
    id: 'cash',
    title: 'Where cash goes',
    subtitle: 'The cash the business made, and where it went',
    metrics: ['operatingCashFlow', 'capex', 'freeCashFlow', 'buybacks', 'stockComp', 'dividends', 'acquisitions'],
  },
]

// For each item: its finance name, a plain-English name, what it is, an
// everyday comparison ("like"), and what usually makes it go up or down
// ("why"). None of these contain numbers: numbers only ever come from the data.
// Icons are simple line drawings on a 24x24 grid (SVG path data), used on the
// floating labels and in the side panel.
export const METRIC_INFO = {
  revenue: {
    name: 'Revenue',
    plain: 'Money coming in',
    about: 'Everything **customers paid** the company in this period: every phone, ad, chip, car or subscription it sold.',
    like: 'The total ringing up at the till **before any bills are paid**.',
    why: 'Goes up when **more people buy, or pay more for,** what the company sells (a hit product, a booming market). Goes down when **demand cools, prices are cut,** or a big customer stops buying.',
    icon: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M15 8.6c-.6-1-1.7-1.6-3-1.6-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.6 M12 5.5v13',
  },
  costOfRevenue: {
    name: 'Cost of revenue',
    plain: 'Cost to make it',
    about: 'What it cost to **make and deliver** the things that were sold: parts, factories, shipping, and the data centers that run online services.',
    like: 'A bakery’s flour, butter and oven costs for the bread it sold.',
    why: 'Usually rises along with sales, because selling more means making more. If it grows slower than sales, **each sale is getting more profitable.**',
    icon: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  },
  rnd: {
    name: 'R&D',
    plain: 'Inventing the future',
    about: 'Money spent on research and development: engineers, scientists and labs working on **new products that may not earn money for years**.',
    like: 'A chef spending time and ingredients **testing new recipes**.',
    why: 'Rises when a company **bets on the next big thing** (today, mostly **AI**). Cuts can mean the company is saving money, or has stopped betting on something.',
    icon: 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3 M7.6 15h8.8',
  },
  sga: {
    name: 'Sales & admin',
    plain: 'Selling & running',
    about: 'The cost of **selling** and of **running the company**: salespeople, advertising, offices, lawyers and managers (“sales, general and administrative”).',
    like: 'A shop’s rent, signs and adverts, and the manager’s pay.',
    why: 'Rises with hiring and marketing pushes. Big cuts often follow **layoffs**, when a company decides to run leaner.',
    icon: 'M3 10v4h3l8 4V6l-8 4z M18 9a4 4 0 0 1 0 6 M6 14l1.5 5h3L9 15',
  },
  otherOperating: {
    name: 'Other costs',
    plain: 'Other costs',
    about: 'Everything else between sales and operating profit, such as **layoff costs, legal settlements or write-downs**. We calculate it: money in, minus the costs above, minus operating profit.',
    like: 'The unexpected bills: a fine, a repair, a lease you had to break.',
    why: 'Usually small. A jump tends to mean a **one-off event**, like a big restructuring or a legal settlement.',
    icon: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M7.5 12h.5 M11.75 12h.5 M16 12h.5',
  },
  operatingIncome: {
    name: 'Operating profit',
    plain: 'Profit from the business',
    about: 'What the **core business earned**: money in minus all the costs of running it, before interest and taxes.',
    like: 'What’s left in the till after paying for ingredients, staff and rent.',
    why: 'Grows when **sales rise faster than costs**. Falls when costs grow faster than sales, or when sales drop.',
    icon: 'M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1 M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M14 9.9c-.4-.6-1.1-1-2-1-1.1 0-2 .6-2 1.4 0 2 4 1 4 3 0 .8-.9 1.4-2 1.4-.9 0-1.7-.4-2.1-1 M12 7.9v8.2',
  },
  netIncome: {
    name: 'Net income',
    plain: 'Final profit',
    about: 'The **bottom line**: the profit left **after everything**, including interest, taxes and gains or losses on investments.',
    like: 'What you **actually take home** once every bill and tax is paid.',
    why: 'Follows operating profit, but **one-off items** (a tax change, an investment’s value moving) can push it far up or down in a single year.',
    icon: 'M4 7c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3z M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7 M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  },
  operatingCashFlow: {
    name: 'Operating cash',
    plain: 'Cash the business made',
    about: 'The **actual cash** the business brought in from its day-to-day work. This is **the pot that pays for the buildings, buybacks, dividends and deals on this street.**',
    like: 'The cash that really landed in your bank account this month, not just what you invoiced.',
    why: 'Mostly follows profit. It can differ because of timing, like customers paying late, or stock piling up in warehouses.',
    icon: 'M2 6h20v12H2z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M5.5 9.5h.5 M18 14.5h.5',
  },
  capex: {
    name: 'Capex',
    plain: 'Building & equipment',
    about: 'Cash spent on **physical things that last for years**: data centers, factories, chips, servers, offices. Short for “capital expenditures”.',
    like: '**Buying a bigger oven and a second shop**, instead of just paying this month’s bills.',
    why: 'Shoots up when a company is **building for growth**. Right now big tech is spending **record amounts on data centers full of AI chips**, betting that AI demand will keep growing.',
    icon: 'M4 21h8 M7 21V4 M7 4h13 M7 4L4 8h3 M17 4v6 M15.5 10h3v3h-3z M7 8l4-4',
  },
  freeCashFlow: {
    name: 'Free cash flow',
    plain: 'Cash left over',
    about: 'The cash **left after paying for buildings and equipment**: operating cash minus capex. We calculate it from those two reported numbers. It is the money a company is **truly free to hand back to shareholders, save, or spend on deals**.',
    like: 'Your pay after rent and the car loan: **what you can actually save or spend on fun**.',
    why: 'Rises when the business makes more cash than it needs to reinvest. **Shrinks when a company builds hard**, like today’s AI data-center race, even if profits are booming.',
    icon: 'M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 7l11-4 1.5 4 M16.5 13.5h.5',
  },
  buybacks: {
    name: 'Buybacks',
    plain: 'Buying its own shares',
    about: 'Cash spent buying back the company’s own shares from the stock market. **Fewer shares means each remaining share owns a bigger slice** of the company.',
    like: '**Buying out some of your business partners**, so your own share gets bigger.',
    why: 'Companies with **more cash than they can usefully invest** often do this. It tends to shrink when they need the cash for something else, like building data centers.',
    icon: 'M20 12a8 8 0 0 1-14.3 4.9 M4 12a8 8 0 0 1 14.3-4.9 M18.5 3v4.2h-4.2 M5.5 21v-4.2h4.2',
  },
  stockComp: {
    name: 'Stock-based pay',
    plain: 'Paid in stock',
    about: 'Pay handed to employees **in company shares instead of cash**. No cash leaves the business, but **new shares make every existing share a slightly smaller slice**, which is why companies often buy shares back to make up for it.',
    like: 'Paying a new partner with **a slice of the business** instead of a salary.',
    why: 'Rises with **hiring, and with the share price**, since grants are worth more when the stock is high. Compare it with the buybacks tower next door: **a big part of many buybacks just cancels out these new shares.**',
    icon: 'M9 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M3.5 20c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5 M15 8.5h6v6h-6z M18 7v9',
  },
  dividends: {
    name: 'Dividends',
    plain: 'Paid to shareholders',
    about: 'Cash **paid straight to the people who own the company’s shares**, usually every quarter.',
    like: 'The business **sharing out part of its profit** with its owners.',
    why: 'Usually steady or slowly rising: **companies hate cutting them**. Starting one is a signal the company thinks its profits are reliable.',
    icon: 'M2 15h3l5 2h4a1.5 1.5 0 0 0 0-3h-3 M14 14l5-2.5a1.6 1.6 0 0 1 2 2.4L15 19H8l-3-1.5 M15 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  },
  acquisitions: {
    name: 'Acquisitions',
    plain: 'Buying other companies',
    about: 'Cash spent **buying other companies** (minus any cash those companies already had).',
    like: '**Buying the café next door** instead of building your own from scratch.',
    why: '**Lumpy**: zero most years, then **a giant number in the year a big deal closes**.',
    icon: 'M3 4h7v7H3z M14 13h7v7h-7z M10 7.5h4a3 3 0 0 1 3 3V13',
  },
}

export const SCENE = {
  loss: '#d8342c',
  sun: '#ffc98a',      // warm late-afternoon sunlight
  sky: '#b9cfe8',      // light from the sky above
  bounce: '#d1a06d',   // warm light bouncing up off the ground
  fog: '#d6e2ec',      // light haze in the distance; also the sky's colour at the horizon
  skyTop: '#4f8fd0',   // the sky overhead
  skyMid: '#9cc2e6',
  sunGlow: '#ffd7a3',  // warm glow around the low sun
  ground: '#7f9858',   // the bare land between streets and landmarks: grass verges (asphalt here read as extra-wide roads)
  pavement: '#aaa194', // sidewalks
  plaza: '#bdb3a3',    // stone paving in the money district
  lot: '#e2d6c1',      // the stone plaza each tower stands on
  grass: '#6c8a43',
  water: '#2b6c86',
  // night
  nightTop: '#070d22',   // the sky overhead
  nightMid: '#16234a',
  nightFog: '#1a2440',   // night haze, and the sky at the horizon
  moonGlow: '#8c9cc8',   // a pale glow around the moon
  moon: '#9fb4e6',       // moonlight
  nightSky: '#3d5288',   // the faint light from the night sky
  nightBounce: '#2b2530',
}

/**
 * The city's four districts, one per kind of company. Choosing a company in
 * another district flies you there. center is where its money towers stand.
 */
export const DISTRICTS = [
  { id: 'downtown', name: 'Downtown Bay', category: 'megacaps', label: 'Tech giants', color: '#2f6fdd', center: [0, 0] },
  { id: 'foundry', name: 'Foundry Row', category: 'chips', label: 'Chip makers', color: '#c8701e', center: [78.2, 0] },
  { id: 'heights', name: 'Cloud Heights', category: 'software', label: 'Software & AI', color: '#6c4ee6', center: [0, 64.4] },
  { id: 'launch', name: 'Launch Point', category: 'consumer', label: 'Consumer & space', color: '#d9482b', center: [78.2, 64.4] },
]
export const districtOf = (category) => DISTRICTS.find((d) => d.category === category) ?? DISTRICTS[0]
