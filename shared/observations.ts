const crops = {
  unit: "bushel",
  priceLabel: "USDA NASS · Price received",
  quantityLabel: "USDA NASS · Production",
  quantityUrl:
    "https://esmis.nal.usda.gov/sites/default/release-files/k3569432s/ns065v292/tm70ph00b/cropan24.pdf",
  period: "Crop year production and marketing year average price",
  study:
    "https://business.columbia.edu/sites/default/files-efs/imce-uploads/tamer_center/Schlenker.pdf",
  note: "Illustrative annual assumptions for each crop. See research on combined crop elasticities.",
};
const eia = (series: string) =>
  "https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=" +
  series +
  "&f=A";

const presets = {
  Wheat: {
    ...crops,
    demand: -0.3,
    supply: 0.4,
    prices: [7.63, 8.83, 6.96],
    volumes: [1646254, 1649713, 1811977],
  },
  Corn: {
    ...crops,
    demand: -0.25,
    supply: 0.35,
    prices: [6, 6.54, 4.55],
    volumes: [15017788, 13650531, 15341595],
  },
  Gasoline: {
    unit: "gallon",
    priceLabel: "EIA · Retail price",
    quantityLabel: "EIA · Product supplied",
    priceUrl: eia("EMM_EPM0_PTE_NUS_DPG"),
    quantityUrl: eia("MGFUPUS1"),
    period:
      "Calendar year, all grades retail price and finished gasoline supplied (consumption proxy)",
    study: "https://www.eia.gov/TodayinEnergy/detail.php?id=19191",
    note: "EIA short-run demand estimate (2014). Supply is illustrative.",
    demand: -0.02,
    supply: 0.2,
    prices: [3.1, 4.059, 3.635],
    volumes: [3217730, 3215613, 3264918].map((v) => 42 * v),
  },
  "Crude oil": {
    unit: "barrel",
    priceLabel: "EIA · First purchase price",
    quantityLabel: "EIA · Field production",
    priceUrl: eia("F000000__3"),
    quantityUrl: eia("MCRFPUS1"),
    period: "Calendar year domestic first purchase price and field production",
    study:
      "https://www.eia.gov/finance/markets/reports_presentations/2016MicheleCavallo.pdf",
    note: "Oil market meta-analysis estimates used as short-run proxies.",
    demand: -0.13,
    supply: 0.13,
    prices: [65.84, 93.97, 76.1],
    volumes: [4133116, 4389672, 4734700],
  },
  Soybeans: {
    ...crops,
    demand: -0.35,
    supply: 0.45,
    prices: [13.3, 14.2, 12.4],
    volumes: [4464492, 4270381, 4164677],
  },
};
export type Commodity = keyof typeof presets;
export const markets = Object.keys(presets) as Commodity[];
export const years = [2023, 2022, 2021];
export const observations = markets.flatMap((market) =>
  years.map((year) => {
    const { prices, volumes, ...metadata } = presets[market];
    return {
      ...metadata,
      market,
      year,
      country: "United States",
      price: prices[year - 2021],
      quantity: volumes[year - 2021] / 1000,
      priceUrl:
        "priceUrl" in metadata
          ? metadata.priceUrl
          : year === 2021
            ? "https://esmis.nal.usda.gov/sites/default/release-files/k35694332/g158d382b/cn69nq74z/cpvl0224.pdf#page=8"
            : "https://esmis.nal.usda.gov/sites/default/release-files/k35694332/4m90gs04k/gm80ks139/cpvl0225.pdf#page=8",
    };
  }),
);
export type MarketObservation = (typeof observations)[number];
export const validEstimates = (d: number, s: number) =>
  Number.isFinite(d) && Number.isFinite(s) && d < 0 && s > 0;

export function lookup(
  market: Commodity,
  year: number,
  country = "United States",
  data = observations,
) {
  const matches = data.filter(
    (o) => o.market === market && o.year === year && o.country === country,
  );
  const o = matches[0];
  if (
    matches.length !== 1 ||
    ![o.price, o.quantity].every((n) => Number.isFinite(n) && n > 0) ||
    !o.priceUrl ||
    !o.quantityUrl ||
    !o.study ||
    !o.unit ||
    !validEstimates(o.demand, o.supply)
  )
    return;
  return o;
}
