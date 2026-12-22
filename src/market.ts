export const defaults = {
  demandShift: 0,
  supplyShift: 0,
  demandElasticity: 2 / 3,
  supplyElasticity: 2 / 3,
};
export type Scenario = typeof defaults;
export const reference = { price: 20, quantity: 60 };

export function solve(s: Scenario, anchor = reference) {
  const { price: p, quantity: q } = anchor;
  // Elasticity magnitudes at the unshifted reference point.
  const d = (s.demandElasticity * q) / p;
  const a = (s.supplyElasticity * q) / p;
  const demand = (price: number) => q + s.demandShift - d * (price - p);
  const supply = (price: number) => q + s.supplyShift + a * (price - p);
  const price = p + (s.demandShift - s.supplyShift) / (d + a);
  const quantity = demand(price);
  return {
    price,
    quantity,
    demandSlope: d,
    supplySlope: a,
    demand,
    supply,
    demandPrice: (units: number) => p + (q + s.demandShift - units) / d,
    supplyPrice: (units: number) => p + (units - q - s.supplyShift) / a,
    priceChange: ((price - p) / p) * 100,
    quantityChange: ((quantity - q) / q) * 100,
  };
}
export type Market = ReturnType<typeof solve>;
export const baseline = solve(defaults);

export function explain(s: Scenario, m: Market) {
  const notes = [];
  for (const side of ["demand", "supply"] as const) {
    const name = side === "demand" ? "Demand" : "Supply";
    const shift = s[`${side}Shift`];
    const e = s[`${side}Elasticity`];
    if (shift)
      notes.push(
        `${name} shifts ${shift > 0 ? "right" : "left"} by ${Math.abs(shift)} units at every price.`,
      );
    if (e !== defaults[`${side}Elasticity`]) {
      notes.push(
        `${name} is ${e > 2 / 3 ? "more" : "less"} responsive to price, making its curve ${e > 2 / 3 ? "flatter" : "steeper"}.`,
      );
    }
  }
  if (!notes.length)
    return "At $20.00, buyers want exactly the 60 units sellers offer. The market clears with no shortage or surplus.";
  const direction = (v: number) =>
    Math.abs(v) < 1e-8 ? "stays unchanged" : v > 0 ? "rises" : "falls";
  return [
    ...notes,
    `Compared with the original market, price ${direction(m.priceChange)} and quantity ${direction(m.quantityChange)}.`,
  ].join(" ");
}

export type PriceLimit = { kind: "Ceiling" | "Floor"; price: number };

export function applyLimit(m: Market, limit: PriceLimit) {
  const ceiling = limit.kind === "Ceiling";
  const binding = ceiling ? limit.price < m.price : limit.price > m.price;
  const price = binding ? limit.price : m.price;
  const demanded = binding ? Math.max(0, m.demand(price)) : m.quantity;
  const supplied = binding ? Math.max(0, m.supply(price)) : m.quantity;
  const traded = Math.min(demanded, supplied);
  const gap = Math.abs(demanded - supplied);
  const status = !binding ? "Nonbinding" : ceiling ? "Shortage" : "Surplus";
  const explanation = binding
    ? `The binding ${limit.kind.toLowerCase()} holds price ${ceiling ? "below" : "above"} equilibrium. At $${price.toFixed(2)}, ${ceiling ? "buyers want" : "sellers offer"} ${gap.toFixed(2)} more units than ${ceiling ? "sellers supply" : "buyers demand"}. Only ${traded.toFixed(2)} units trade.`
    : `The ${limit.kind.toLowerCase()} allows the equilibrium price of $${price.toFixed(2)}. There is no shortage or surplus.`;
  return {
    limit,
    binding,
    price,
    demanded,
    supplied,
    traded,
    gap,
    status,
    explanation,
  };
}
export type Outcome = ReturnType<typeof applyLimit>;

export type UnitPolicy = { kind: "Tax" | "Subsidy"; amount: number };

export function applyUnitPolicy(m: Market, policy: UnitPolicy) {
  const { demandSlope: d, supplySlope: a } = m;
  const wedge = policy.kind === "Tax" ? policy.amount : -policy.amount;
  const buyerPrice = m.price + (a / (a + d)) * wedge;
  const sellerPrice = m.price - (d / (a + d)) * wedge;
  const traded = m.quantity - ((a * d) / (a + d)) * wedge;
  return {
    policy, buyerPrice, sellerPrice, traded,
    governmentTotal: policy.amount * traded,
  };
}
export type UnitOutcome = ReturnType<typeof applyUnitPolicy>;

export function explainPolicy(m: Market, o: UnitOutcome) {
  if (!o.policy.amount) return "At $0 per unit the market is unchanged.";
  const tax = o.policy.kind === "Tax";
  const buyers = Math.abs(o.buyerPrice - m.price).toFixed(2);
  const sellers = Math.abs(o.sellerPrice - m.price).toFixed(2);
  const incidence = m.demandSlope === m.supplySlope
    ? "Both sides respond equally to price and split the amount evenly."
    : `${m.demandSlope < m.supplySlope ? "Buyers" : "Sellers"} are less responsive to price and ${tax ? "bear more of the tax" : "receive more of the subsidy"}.`;
  return `Buyers pay $${buyers} ${tax ? "more" : "less"} and sellers receive $${sellers} ${tax ? "less" : "more"} per unit. Trade ${tax ? "falls" : "rises"} by ${Math.abs(o.traded - m.quantity).toFixed(2)} units. ${incidence}`;
}

export type Surplus = { consumer: number; producer: number };

export function calculateSurplus(m: Market, outcome: Outcome | UnitOutcome | null = null): Surplus {
  const buyer = outcome && "buyerPrice" in outcome ? outcome.buyerPrice : outcome?.price ?? m.price;
  const seller = outcome && "sellerPrice" in outcome ? outcome.sellerPrice : buyer;
  const q = outcome?.traded ?? m.quantity;
  if (!q) return { consumer: 0, producer: 0 };
  // Efficient rationing selects the highest valuations and lowest costs first.
  return {
    consumer: (q / 2) * (m.demandPrice(0) + m.demandPrice(q) - 2 * buyer),
    producer: (q / 2) * (2 * seller - m.supplyPrice(0) - m.supplyPrice(q)),
  };
}

export function statistics(m: Market, policy: PriceLimit | UnitPolicy | null) {
  const limit = policy && "price" in policy ? applyLimit(m, policy) : null;
  const unit = policy && "amount" in policy ? applyUnitPolicy(m, policy) : null;
  const traded = unit?.traded ?? limit?.traded ?? m.quantity;
  const demanded = limit?.demanded ?? traded;
  const supplied = limit?.supplied ?? traded;
  const buyerPrice = unit?.buyerPrice ?? limit?.price ?? m.price;
  const sellerPrice = unit?.sellerPrice ?? buyerPrice;
  const revenue = unit?.policy.kind === "Tax" ? unit.governmentTotal : 0;
  const expenditure =
    unit?.policy.kind === "Subsidy" ? unit.governmentTotal : 0;
  const governmentBalance = revenue - expenditure;
  const { consumer, producer } = calculateSurplus(m, unit ?? limit);
  const privateSurplus = consumer + producer;
  const totalSurplus = privateSurplus + governmentBalance;
  const free = calculateSurplus(m);
  const loss = free.consumer + free.producer - totalSurplus;
  return {
    welfare: {
      consumer,
      producer,
      privateSurplus,
      totalSurplus,
      deadweightLoss: Math.abs(loss) < 1e-9 ? 0 : loss,
    },
    intervention: {
      kind: policy?.kind ?? "Off",
      ...policy,
      buyerPrice,
      sellerPrice,
      traded,
      demanded,
      supplied,
      shortage: Math.max(0, demanded - supplied),
      excessSupply: Math.max(0, supplied - demanded),
      revenue,
      expenditure,
      governmentBalance,
    },
    elasticity: {
      demandPoint: demanded ? (-m.demandSlope * buyerPrice) / demanded : null,
      supplyPoint: supplied ? (m.supplySlope * sellerPrice) / supplied : null,
    },
  };
}

export const tradeDefaults = {
  open: false, worldPrice: 15, tariff: 0, quotaEnabled: false, quota: 10,
};
export type TradeSettings = Pick<typeof tradeDefaults, "open" | "worldPrice" | "tariff">
  & Partial<Pick<typeof tradeDefaults, "quotaEnabled" | "quota">>;

export function applyTrade(m: Market, { worldPrice, tariff, quotaEnabled = false, quota = tradeDefaults.quota }: TradeSettings,
  policy: PriceLimit | UnitPolicy | null = null) {
  const unit = policy && "amount" in policy ? applyUnitPolicy(m, policy) : null;
  const wedge = unit ? (unit.policy.kind === "Tax" ? 1 : -1) * unit.policy.amount : 0;
  const clearing = unit?.sellerPrice ?? m.price;
  const landed = worldPrice + tariff;
  const cap = quotaEnabled ? quota : Infinity;
  const potential = m.demand(landed + wedge) - Math.max(0, m.supply(landed));
  const constrained = potential > cap + 1e-9;
  // Solve D(P + wedge) - max(0, S(P)) = cap on both linear segments.
  const unrestricted = constrained
    ? Math.min(clearing - cap / (m.demandSlope + m.supplySlope), m.demandPrice(cap) - wedge)
    : Math.max(worldPrice, Math.min(clearing, landed));
  const domesticPrice = policy && "price" in policy
    ? (policy.kind === "Floor" ? Math.max : Math.min)(policy.price, unrestricted)
    : unrestricted;
  const buyerPrice = domesticPrice + wedge;
  const demanded = Math.max(0, m.demand(buyerPrice));
  const supplied = Math.max(0, m.supply(domesticPrice));
  const gap = Math.abs(demanded - supplied) < 1e-9 ? 0 : demanded - supplied;
  const quotaBinding = constrained && domesticPrice >= landed && domesticPrice <= unrestricted;
  const imports = quotaBinding ? cap : domesticPrice === landed ? Math.max(0, gap) : 0;
  const quotaRent = imports * Math.max(0, domesticPrice - landed);
  const exports = domesticPrice === worldPrice ? Math.max(0, -gap) : 0;
  const shortage = gap - imports > 1e-9 ? gap - imports : 0;
  const excessSupply = Math.max(0, -gap - exports);
  const consumption = demanded - shortage;
  const production = supplied - excessSupply;
  const status = imports ? "Importer" : exports ? "Exporter" : "No trade";
  const tariffRevenue = imports * tariff;
  const governmentBalance = tariffRevenue + consumption * wedge;
  // Integrate each curve to its own realized quantity, including rationing.
  const consumer = consumption * ((m.demandPrice(0) + m.demandPrice(consumption)) / 2 - buyerPrice);
  const producer = production * (domesticPrice - (m.supplyPrice(0) + m.supplyPrice(production)) / 2);
  const privateSurplus = consumer + producer + quotaRent;
  const totalSurplus = privateSurplus + governmentBalance;
  const free = Math.max(0, m.demand(worldPrice)) ** 2 / (2 * m.demandSlope)
    + Math.max(0, m.supply(worldPrice)) ** 2 / (2 * m.supplySlope);
  const deadweightLoss = free - totalSurplus < 1e-9 ? 0 : free - totalSurplus;
  return {
    domesticPrice, worldPrice, tariff, buyerPrice, sellerPrice: domesticPrice,
    quotaEnabled, quota, quotaBinding, quotaRent,
    imports, exports, status, demanded, supplied, shortage, excessSupply,
    consumption, production, tariffRevenue, governmentBalance,
    welfare: { consumer, producer, privateSurplus, totalSurplus, deadweightLoss },
    elasticity: {
      demandPoint: demanded ? -m.demandSlope * buyerPrice / demanded : null,
      supplyPoint: supplied ? m.supplySlope * domesticPrice / supplied : null,
    },
  };
}
export type TradeOutcome = ReturnType<typeof applyTrade>;
