export type Usage={calls:number;tokens:number};
export function client(key:string,model:string,usage:Usage){
  const signal=AbortSignal.timeout(45000);
  return async (name:string,instructions:string,input:object,schema:object):Promise<unknown>=>{
    usage.calls++;
    const response=await fetch("https://api.openai.com/v1/responses",{
      method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},signal,
      body:JSON.stringify({model,store:false,max_output_tokens:1800,instructions,
        input:JSON.stringify(input),text:{format:{type:"json_schema",name,strict:true,schema}}})
    });
    if(!response.ok) throw Error("Provider error");
    const data=await response.json() as {usage?:{total_tokens:number};status:string;output:{type:string;content?:{type:string;text:string}[]}[]};
    usage.tokens+=data.usage?.total_tokens??0;
    const part=data.output.find(item=>item.type==="message")?.content?.[0];
    if(data.status!=="completed"||part?.type!=="output_text") throw Error("Incomplete");
    return JSON.parse(part.text);
  };
}
