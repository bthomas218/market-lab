import {reference} from "./market.ts";

export const model_assumptions = {
  market_structure:"perfect_competition", reference,
  trade_model:"small_open_economy", world_price:"fixed_exogenous",
  foreign_exporter_price_response:false, supply_curve:"linear", demand_curve:"linear",
  externalities:false, elasticity:"Magnitude calibrated at the reference point before shifts",
  policy:"One price limit or per unit tax/subsidy on domestic consumption",
  rationing:"Highest value buyers and lowest cost sellers trade first",
  trade:"Only when open. Imports cost world price plus tariff unless quota binds. Exports receive world price. Imports can fall to zero.",
  welfare:"Quota rent included. Open market deadweight loss compares to unrestricted free trade."
};

export const illustrativeShifts = {mild:5, moderate:10, severe:20, extreme:30} as const;
