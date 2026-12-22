export const defaults = {
  demandShift: 0,
  supplyShift: 0,
  demandElasticity: 2 / 3,
  supplyElasticity: 2 / 3,
};
export type Scenario = typeof defaults;
export const reference = { price: 20, quantity: 60 };

export function solve(s: Scenario) {
  const { price: p, quantity: q } = reference;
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

export type Surplus = { consumer: number; producer: number };

export function calculateSurplus(m: Market, outcome: Outcome | null = null): Surplus {
  const p = outcome?.price ?? m.price;
  const q = outcome?.traded ?? m.quantity;
  if (!q) return { consumer: 0, producer: 0 };
  // Efficient rationing selects the highest valuations and lowest costs first.
  return {
    consumer: (q / 2) * (m.demandPrice(0) + m.demandPrice(q) - 2 * p),
    producer: (q / 2) * (2 * p - m.supplyPrice(0) - m.supplyPrice(q)),
  };
}
