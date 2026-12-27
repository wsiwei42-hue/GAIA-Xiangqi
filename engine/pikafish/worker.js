/* GAIA Pikafish Web Worker bridge. Compatible with V0.4 engine-controller.js. */
let sendCommand = null;
let initialized = false;
async function fetchNet(url) {
  const response = await fetch(url, {cache:"force-cache"});
  if (!response.ok) throw new Error(`NNUE 下载失败：HTTP ${response.status}`);
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    self.postMessage({type:"net-progress",loaded:bytes.byteLength,total:total||bytes.byteLength});
    return bytes;
  }
  const reader=response.body.getReader(), chunks=[];
  let loaded=0;
  for (;;) {
    const {done,value}=await reader.read();
    if(done) break;
    chunks.push(value); loaded+=value.byteLength;
    self.postMessage({type:"net-progress",loaded,total});
  }
  const bytes=new Uint8Array(loaded); let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return bytes;
}
self.addEventListener("message",async({data})=>{
  if(data?.type==="init"){
    if(initialized)return;
    try{
      if(!data.jsUrl||!data.wasmUrl||!data.netUrl)throw new Error("引擎初始化参数不完整：缺少 JS、WASM 或 NNUE 地址。");
      if(!self.crossOriginIsolated||typeof SharedArrayBuffer==="undefined")throw new Error("当前页面未启用跨源隔离（COOP/COEP），无法启动多线程 WASM。");
      const netPromise=fetchNet(data.netUrl);
      importScripts(data.jsUrl);
      if(typeof self.Pikafish!=="function")throw new Error("找不到 Pikafish 模块工厂，请检查 pikafish.js。");
      const module=await self.Pikafish({
        locateFile:file=>file.endsWith(".wasm")?data.wasmUrl:file,
        mainScriptUrlOrBlob:data.jsUrl,
        print:line=>self.postMessage({type:"line",line:String(line)}),
        printErr:line=>self.postMessage({type:"stderr",line:String(line)})
      });
      const net=await netPromise;
      module.FS.writeFile("/pikafish.nnue",net);
      self.postMessage({type:"net-written",bytes:net.byteLength});
      const initialize=module.cwrap("pikafish_initialize",null,[]);
      sendCommand=module.cwrap("pikafish_command",null,["string"]);
      initialize(); initialized=true;
      self.postMessage({type:"ready"});
    }catch(error){self.postMessage({type:"error",error:error instanceof Error?error.message:String(error)});}
    return;
  }
  if(data?.type==="command"&&typeof data.command==="string"){
    if(!initialized||!sendCommand){self.postMessage({type:"error",error:"引擎尚未就绪"});return;}
    sendCommand(data.command);
  }
});
