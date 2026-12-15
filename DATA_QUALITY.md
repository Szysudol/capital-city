# Data quality report

Generated 2026-12-15 23:19 UTC by `pipeline/build.py`. Do not edit by hand.

- **Tag used**: the XBRL tag each number came from, and for which calendar years.
- **Missing**: the company reports this item in other years, but no full-year value was found for these years. Left blank on the site.
- **Not reported**: the company never reports this item (e.g. it pays no dividends). Left blank on the site.
- Values marked *derived* are simple arithmetic on reported numbers (e.g. sales & marketing + G&A).
- **Quarters found**: single-quarter values found or derived (Q2/Q3 from year-to-date differences, Q4 = full year minus nine months). A quarter is left blank if any piece is missing, or if a worked-out quarter comes out negative for an amount that can't be (the filings were restated and don't fit together).

## Apple (AAPL)

Years: 2015–2026. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`Revenues` (2016)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2017–2026) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsAndServicesSold` (2015–2026) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2026) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2026) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2026) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2026) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2026) | — | — | 47 of 47 |
| Dividends | `PaymentsOfDividends` (2015–2026) | — | — | 47 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2026) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2022) | 2023, 2024, 2025, 2026 | — | 29 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2026) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2026) | — | — | 47 of 47 |

## Microsoft (MSFT)

Years: 2015–2026. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2026) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2017)<br>`CostOfGoodsAndServicesSold` (2018–2026) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2026) | — | — | 47 of 47 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2026) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivitiesContinuingOperations` (2015)<br>`NetCashProvidedByUsedInOperatingActivities` (2016–2026) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2026) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2026) | — | — | 47 of 47 |
| Dividends | `PaymentsOfDividendsCommonStock` (2015–2026) | — | — | 47 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2026) | — | — | 47 of 47 |
| Acquisitions | `manual` (2015–2026) | — | — | 0 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2026) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2026) | — | — | 47 of 47 |

## Alphabet (GOOGL)

Years: 2015–2025. Quarters: 2015-Q3 to 2026-Q3 (45).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015, 2025)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2024) | — | — | 45 of 45 |
| Cost of revenue | `CostOfRevenue` (2015–2025) | — | — | 45 of 45 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 45 of 45 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2025) | — | — | 45 of 45 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 45 of 45 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 45 of 45 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 44 of 45 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 45 of 45 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2025) | — | — | 44 of 45 |
| Dividends | `PaymentsOfDividends` (2015–2017, 2022–2025) | 2018, 2019, 2020, 2021 | — | 14 of 45 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 45 of 45 |
| Acquisitions | — | — | all years | 0 of 45 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 45 of 45 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 44 of 45 |

## Amazon (AMZN)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsAndServicesSold` (2015–2025) | — | — | 47 of 47 |
| R&D | — | — | all years | 0 of 47 |
| Sales, general & admin | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025 | — | 0 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2016)<br>`PaymentsToAcquireProductiveAssets` (2017–2025) | — | — | 46 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2020–2024) | 2015, 2016, 2017, 2018, 2019, 2025 | — | 13 of 47 |
| Dividends | — | — | all years | 0 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2016–2019) | 2015, 2020, 2021, 2022, 2023, 2024, 2025 | — | 39 of 47 |
| Other operating costs (derived) | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025 | — | 0 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 46 of 47 |

## Meta (META)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2025) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2025) | — | — | 43 of 47 |
| Dividends | `PaymentsOfDividends` (2022–2025) | 2015, 2016, 2017, 2018, 2019, 2020, 2021 | — | 15 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `manual` (2015–2025) | — | — | 0 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Nvidia (NVDA)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015, 2022–2025)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2021) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2017, 2019–2025)<br>`CostOfGoodsAndServicesSold` (2018) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `manual` (2015–2020)<br>`PaymentsToAcquireProductiveAssets` (2021–2025) | — | — | 38 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2025) | — | — | 43 of 47 |
| Dividends | `PaymentsOfDividends` (2015–2025) | — | — | 47 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015, 2018–2025) | 2016, 2017 | — | 31 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 38 of 47 |

## Broadcom (AVGO)

Years: 2018–2025. Quarters: 2018-Q1 to 2026-Q2 (34).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `RevenueFromContractWithCustomerExcludingAssessedTax` (2018–2025) | — | — | 34 of 34 |
| Cost of revenue | `CostOfRevenue` (2018–2025) | — | — | 34 of 34 |
| R&D | `ResearchAndDevelopmentExpense` (2018–2025) | — | — | 34 of 34 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2018–2025) | — | — | 34 of 34 |
| Operating profit | `OperatingIncomeLoss` (2018–2025) | — | — | 34 of 34 |
| Net income | `NetIncomeLoss` (2018, 2022–2024)<br>`ProfitLoss` (2019–2021, 2025) | — | — | 34 of 34 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2018–2025) | — | — | 33 of 34 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2018–2025) | — | — | 33 of 34 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2018–2025) | — | — | 34 of 34 |
| Dividends | `PaymentsOfDividends` (2018–2025) | — | — | 34 of 34 |
| Stock-based pay | `ShareBasedCompensation` (2018–2025) | — | — | 34 of 34 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2018–2025) | — | — | 28 of 34 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2018–2025) | — | — | 34 of 34 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2018–2025) | — | — | 33 of 34 |

## AMD (AMD)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsSold` (2015)<br>`CostOfGoodsAndServicesSold` (2016–2025) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2019–2025) | 2015, 2016, 2017, 2018 | — | 25 of 47 |
| Dividends | — | — | all years | 0 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025 | — | 4 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Intel (INTC)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsAndServicesSold` (2015–2025) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivitiesContinuingOperations` (2015–2016)<br>`NetCashProvidedByUsedInOperatingActivities` (2017–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2023) | 2024, 2025 | — | 32 of 47 |
| Dividends | `PaymentsOfDividendsCommonStock` (2015–2025) | — | — | 44 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2024) | 2025 | — | 19 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Micron (MU)

Years: 2015–2026. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `SalesRevenueNet` (2015)<br>`Revenues` (2016)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2017–2026) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsAndServicesSold` (2015–2026) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2026) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2026) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2026) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2026) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2026) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2026) | — | — | 46 of 47 |
| Dividends | `PaymentsOfDividendsCommonStock` (2020–2026) | 2015, 2016, 2017, 2018, 2019 | — | 24 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2026) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2019) | 2020, 2021, 2022, 2023, 2024, 2025, 2026 | — | 6 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2026) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2026) | — | — | 47 of 47 |

## Oracle (ORCL)

Years: 2015–2026. Quarters: 2015-Q1 to 2026-Q4 (48).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015–2016)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2017–2026) | — | — | 48 of 48 |
| Cost of revenue | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026 | — | 0 of 48 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2026) | — | — | 48 of 48 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2026) | — | — | 48 of 48 |
| Operating profit | `OperatingIncomeLoss` (2015–2026) | — | — | 48 of 48 |
| Net income | `NetIncomeLoss` (2015–2026) | — | — | 48 of 48 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivitiesContinuingOperations` (2015)<br>`NetCashProvidedByUsedInOperatingActivities` (2016–2026) | — | — | 48 of 48 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2026) | — | — | 48 of 48 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2026) | — | — | 46 of 48 |
| Dividends | `PaymentsOfDividendsCommonStock` (2015–2026) | — | — | 48 of 48 |
| Stock-based pay | `ShareBasedCompensation` (2015–2026) | — | — | 48 of 48 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2025) | 2026 | — | 39 of 48 |
| Other operating costs (derived) | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026 | — | 0 of 48 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2026) | — | — | 48 of 48 |

## Salesforce (CRM)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2016–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfGoodsAndServicesSold` (2016–2025) | 2015 | — | 38 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2020–2025) | 2015, 2016, 2017, 2018, 2019 | — | 21 of 47 |
| Dividends | `PaymentsOfDividends` (2022–2025) | 2015, 2016, 2017, 2018, 2019, 2020, 2021 | — | 15 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2025) | — | — | 47 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2016–2025) | 2015 | — | 38 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Adobe (ADBE)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2025) | — | — | 47 of 47 |
| R&D | — | — | all years | 0 of 47 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2015–2025) | — | — | 47 of 47 |
| Dividends | — | — | all years | 0 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2025) | — | — | 40 of 47 |
| Other operating costs (derived) | — | 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025 | — | 0 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Palantir (PLTR)

Years: 2020–2025. Quarters: 2020-Q3 to 2026-Q3 (25).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `RevenueFromContractWithCustomerExcludingAssessedTax` (2020–2025) | — | — | 25 of 25 |
| Cost of revenue | `CostOfRevenue` (2020–2025) | — | — | 25 of 25 |
| R&D | `ResearchAndDevelopmentExpense` (2020–2025) | — | — | 25 of 25 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2020–2025) | — | — | 25 of 25 |
| Operating profit | `OperatingIncomeLoss` (2020–2025) | — | — | 25 of 25 |
| Net income | `NetIncomeLoss` (2020–2025) | — | — | 25 of 25 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2020–2025) | — | — | 24 of 25 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2020–2025) | — | — | 24 of 25 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2020–2025) | — | — | 15 of 25 |
| Dividends | — | — | all years | 0 of 25 |
| Stock-based pay | `ShareBasedCompensation` (2020–2025) | — | — | 25 of 25 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2021–2023) | 2020, 2024, 2025 | — | 0 of 25 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2020–2025) | — | — | 25 of 25 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2020–2025) | — | — | 24 of 25 |

## Anthropic (ANT)

Years: 2023–2025. Quarters: — to — (0).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `manual` (2023–2025) | — | — | 0 of 0 |
| Cost of revenue | — | — | all years | 0 of 0 |
| R&D | — | — | all years | 0 of 0 |
| Sales, general & admin | — | — | all years | 0 of 0 |
| Operating profit | `manual` (2023–2025) | — | — | 0 of 0 |
| Net income | `manual` (2023–2025) | — | — | 0 of 0 |
| Operating cash flow | `manual` (2023–2025) | — | — | 0 of 0 |
| Capital expenditures | `manual` (2023–2025) | — | — | 0 of 0 |
| Stock buybacks | `manual` (2023–2025) | — | — | 0 of 0 |
| Dividends | — | — | all years | 0 of 0 |
| Stock-based pay | `manual` (2023–2025) | — | — | 0 of 0 |
| Acquisitions | — | — | all years | 0 of 0 |
| Other operating costs (derived) | — | 2023, 2024, 2025 | — | 0 of 0 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2023–2025) | — | — | 0 of 0 |

## Netflix (NFLX)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2025) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2022–2025) | 2015, 2016, 2017, 2018, 2019, 2020, 2021 | — | 11 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2015–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2019–2025) | 2015, 2016, 2017, 2018 | — | 25 of 47 |
| Dividends | — | — | all years | 0 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2019–2025) | 2015, 2016, 2017, 2018 | — | 19 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2022–2025) | 2015, 2016, 2017, 2018, 2019, 2020, 2021 | — | 11 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## Uber (UBER)

Years: 2019–2025. Quarters: 2019-Q1 to 2026-Q3 (31).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2019–2025) | — | — | 31 of 31 |
| Cost of revenue | `CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization` (2019–2025) | — | — | 31 of 31 |
| R&D | `ResearchAndDevelopmentExpense` (2019–2025) | — | — | 31 of 31 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2019–2025) | — | — | 31 of 31 |
| Operating profit | `OperatingIncomeLoss` (2019–2025) | — | — | 31 of 31 |
| Net income | `NetIncomeLoss` (2019–2025) | — | — | 31 of 31 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2019–2025) | — | — | 31 of 31 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2019–2025) | — | — | 31 of 31 |
| Stock buybacks | `PaymentsForRepurchaseOfEquity` (2019)<br>`PaymentsForRepurchaseOfCommonStock` (2022–2025) | 2020, 2021 | — | 17 of 31 |
| Dividends | — | — | all years | 0 of 31 |
| Stock-based pay | `ShareBasedCompensation` (2019–2025) | — | — | 31 of 31 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2019–2025) | — | — | 28 of 31 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2019–2025) | — | — | 31 of 31 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2019–2025) | — | — | 31 of 31 |

## Airbnb (ABNB)

Years: 2021–2025. Quarters: 2021-Q1 to 2026-Q3 (23).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `RevenueFromContractWithCustomerExcludingAssessedTax` (2021–2025) | — | — | 23 of 23 |
| Cost of revenue | `CostOfRevenue` (2021–2025) | — | — | 23 of 23 |
| R&D | `ResearchAndDevelopmentExpense` (2021–2025) | — | — | 23 of 23 |
| Sales, general & admin | `SellingAndMarketingExpense + GeneralAndAdministrativeExpense` (2021–2025) | — | — | 23 of 23 |
| Operating profit | `OperatingIncomeLoss` (2021–2025) | — | — | 23 of 23 |
| Net income | `NetIncomeLoss` (2021–2025) | — | — | 23 of 23 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivities` (2021–2025) | — | — | 23 of 23 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2021–2022) | 2023, 2024, 2025 | — | 11 of 23 |
| Stock buybacks | `PaymentsForRepurchaseOfCommonStock` (2021–2025) | — | — | 20 of 23 |
| Dividends | — | — | all years | 0 of 23 |
| Stock-based pay | `ShareBasedCompensation` (2021–2025) | — | — | 23 of 23 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2021) | 2022, 2023, 2024, 2025 | — | 0 of 23 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2021–2025) | — | — | 23 of 23 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2021–2022) | 2023, 2024, 2025 | — | 11 of 23 |

## Tesla (TSLA)

Years: 2015–2025. Quarters: 2015-Q1 to 2026-Q3 (47).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `Revenues` (2015–2017, 2019–2020)<br>`RevenueFromContractWithCustomerExcludingAssessedTax` (2018, 2021–2025) | — | — | 47 of 47 |
| Cost of revenue | `CostOfRevenue` (2015–2025) | — | — | 47 of 47 |
| R&D | `ResearchAndDevelopmentExpense` (2015–2025) | — | — | 47 of 47 |
| Sales, general & admin | `SellingGeneralAndAdministrativeExpense` (2015–2025) | — | — | 47 of 47 |
| Operating profit | `OperatingIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Net income | `NetIncomeLoss` (2015–2025) | — | — | 47 of 47 |
| Operating cash flow | `NetCashProvidedByUsedInOperatingActivitiesContinuingOperations` (2015)<br>`NetCashProvidedByUsedInOperatingActivities` (2016–2025) | — | — | 47 of 47 |
| Capital expenditures | `PaymentsToAcquirePropertyPlantAndEquipment` (2015–2025) | — | — | 47 of 47 |
| Stock buybacks | — | — | all years | 0 of 47 |
| Dividends | — | — | all years | 0 of 47 |
| Stock-based pay | `ShareBasedCompensation` (2015–2025) | — | — | 47 of 47 |
| Acquisitions | `PaymentsToAcquireBusinessesNetOfCashAcquired` (2015–2025) | — | — | 18 of 47 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2015–2025) | — | — | 47 of 47 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2015–2025) | — | — | 47 of 47 |

## SpaceX (SPCX)

Years: 2023–2025. Quarters: 2025-Q2 to 2026-Q3 (4).

| Metric | Tag used (years) | Missing years | Not reported | Quarters found |
|---|---|---|---|---|
| Revenue | `manual` (2023–2025) | — | — | 4 of 4 |
| Cost of revenue | `manual` (2023–2025) | — | — | 4 of 4 |
| R&D | `manual` (2023–2025) | — | — | 4 of 4 |
| Sales, general & admin | `manual` (2023–2025) | — | — | 4 of 4 |
| Operating profit | `manual` (2023–2025) | — | — | 4 of 4 |
| Net income | `manual` (2023–2025) | — | — | 4 of 4 |
| Operating cash flow | `manual` (2023–2025) | — | — | 2 of 4 |
| Capital expenditures | `manual` (2023–2025) | — | — | 2 of 4 |
| Stock buybacks | `manual` (2023–2025) | — | — | 2 of 4 |
| Dividends | — | — | all years | 0 of 4 |
| Stock-based pay | `manual` (2023–2025) | — | — | 4 of 4 |
| Acquisitions | — | — | all years | 0 of 4 |
| Other operating costs (derived) | `revenue - costOfRevenue - rnd - sga - operatingIncome` (2023–2025) | — | — | 4 of 4 |
| Free cash flow (derived) | `operatingCashFlow - capex` (2023–2025) | — | — | 2 of 4 |
