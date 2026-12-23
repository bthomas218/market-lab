import {fields,type Command} from "../../../shared/copilot.ts";

export const intents=["simulate","simulate_and_explain","explain_graph","answer_economics","clarify","refuse"] as const;
export type Plan={
  intent:typeof intents[number];
  simulation:{required:boolean;apply_to_graph:boolean;command:null|Omit<Command,"tariff">&{tariff:null|{type:"specific";amount:number}}};
  questions:string[];
  requires_clarification:boolean;
};
export const object=(properties:object)=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const nullable=(schema:object)=>({anyOf:[{type:"null"},schema]});
const boolean={type:"boolean"};
export const planSchema=object({
  intent:{type:"string",enum:intents},
  simulation:object({required:boolean,apply_to_graph:boolean,command:nullable(object({
    ...fields,tariff:nullable(object({type:{type:"string",enum:["specific"]},amount:{type:"number"}}))
  }))}),
  questions:{type:"array",items:{type:"string"}},requires_clarification:boolean
});
