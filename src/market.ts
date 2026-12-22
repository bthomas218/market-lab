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
