let generator=null,loading=false,running=false;
const MODEL='onnx-community/Qwen2.5-0.5B-Instruct';
const REV='516c8d04add8a80c5228f32102b57953b8d421a9';
self.onmessage=async({data})=>{
 if(data.type==='load'&&!generator&&!loading){loading=true;try{
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
 env.allowLocalModels=false;env.useBrowserCache=true;if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
 generator=await pipeline('text-generation',MODEL,{revision:REV,dtype:'q8',device:'wasm',progress_callback:p=>{if(p.status==='progress'){self.postMessage({type:'progress',percent:Number(p.progress)||0,file:p.file||''})}else if(p.status==='initiate'){self.postMessage({type:'progress',percent:0,file:p.file||''})}}});
 self.postMessage({type:'ready'});}catch(e){self.postMessage({type:'loadError',message:String(e?.message||e).slice(0,200)});}finally{loading=false;}return;}
 if(data.type==='generate'&&generator&&!running){running=true;try{
 const messages=data.messages.slice(-8).map(x=>({role:x.role,content:String(x.content).slice(0,1200)}));
 const output=await generator(messages,{max_new_tokens:100,do_sample:true,temperature:0.7,top_p:0.9,repetition_penalty:1.1});
 const raw=output?.[0]?.generated_text;
 const answer=Array.isArray(raw)?raw.at(-1)?.content:raw;
 if(typeof answer!=='string'||!answer.trim())throw Error('Geen antwoord ontvangen');
 self.postMessage({type:'reply',id:data.id,text:answer.trim()});
 }catch(e){self.postMessage({type:'generateError',id:data.id,message:String(e?.message||e).slice(0,180)});}finally{running=false;}}
};
