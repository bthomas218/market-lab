export type Usage={calls:number;tokens:number; evaluation?:boolean; retries?:number};
export class ProviderError extends Error {
  stage:string;
  status?:number;
  constructor(category:string,stage:string,status?:number){
    super(category);
    this.stage=stage;
    this.status=status;
  }
}

export function client(key:string,model:string,usage:Usage){
  const deadline=AbortSignal.timeout(45000);
  return async (name:string,instructions:string,input:object,schema:object):Promise<unknown>=>{
    for(let attempt=0;;attempt++){
      const signal=usage.evaluation?AbortSignal.timeout(45000):deadline;
      usage.calls++;
      try{
        const response=await fetch("https://api.openai.com/v1/responses",{
          method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},signal,
          body:JSON.stringify({model,store:false,max_output_tokens:1800,instructions,
            input:JSON.stringify(input),text:{format:{type:"json_schema",name,strict:true,schema}}})
        });
        if(!response.ok) throw new ProviderError("http",name,response.status);
        const data=await response.json() as {usage?:{total_tokens:number};status:string;output:{type:string;content?:{type:string;text:string}[]}[]};
        usage.tokens+=data?.usage?.total_tokens??0;
        const part=data?.output?.find(item=>item.type==="message")?.content?.[0];
        if(data?.status!=="completed"||part?.type!=="output_text") throw new ProviderError("incomplete",name);
        return JSON.parse(part.text);
      }catch(error){
        const failure=error instanceof ProviderError?error:new ProviderError(
          signal.aborted?"timeout":error instanceof SyntaxError?"invalid response":"network",name);
        const transient=["network","timeout"].includes(failure.message) ||
          failure.status===429 || (failure.status??0)>=500;
        if(!usage.evaluation || !transient || attempt>=2)throw failure;
        usage.retries=(usage.retries??0)+1;
        await new Promise(resolve=>setTimeout(resolve,250*2**attempt));
      }
    }
  };
}
