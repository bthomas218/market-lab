// Independent checks on the newest request only. Never authorize an edit from history.
export function intentHints(message:string){
  const preview=/without (?:changing|updating|modifying|applying)|(?:do not|don't|never) (?:change|adjust|update|modify|apply|touch)|leave .*unchanged|preview only|keep .*graph .*unchanged/i.test(message);
  const current=/\b(current|currently|existing|already|on (?:my|the) graph)\b/i.test(message);
  const action=/\b(show|run|apply|introduces?|imposes?|set|raise|increase|decrease|lower|add|simulate|shift|reset|remove|double|change|what if|what (?:would )?happens? if)\b/i.test(message);
  const amounts=new Map<string,number>();
  for(const m of message.matchAll(/\$(\d+(?:\.\d+)?)\s+(?:(?:import|per.unit|price)\s+)?(tariff|tax|subsidy|ceiling|floor|world price)\b|\b(tariff|tax|subsidy|ceiling|floor|world price)\s+(?:(?:of|to|at|is)\s+)?\$(\d+(?:\.\d+)?)/gi)){
    const name=(m[2]??m[3]).toLowerCase();
    amounts.set(name,Number(m[1]??m[4]));
  }
  const explicit=action && !current && (amounts.size>0 || /\b(reset|double it|remove (?:the )?(tax|tariff|quota)|(?:demand|supply) by \d+)\b/i.test(message));
  const readOnly=!explicit && !/\b(what if|what (?:would )?happens? if|apply|set|shift|introduce|simulate|add|raise|remove|reset|change|increase|decrease)\b/i.test(message)
    && (current || /^(what (is|are)|define|explain (my|the current|this)|why (do|does))\b/i.test(message.trim()));
  return {preview,readOnly,amounts,explicit};
}
