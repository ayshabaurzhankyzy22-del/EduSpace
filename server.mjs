/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
// Serves browser assets and forwards AI requests to the separate local AI server.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const root = dirname(fileURLToPath(import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.pdf':'application/pdf','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.txt':'text/plain; charset=utf-8'};

function sendJSON(response,status,data) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  response.end(JSON.stringify(data));
}
async function proxyAI(request,response,{aiPort,fetchImpl,timeoutMs},health) {
  const fail = (status,code,message) => sendJSON(response,status,{error:{code,message}});
  if (request.method !== (health ? 'GET' : 'POST')) {request.resume();fail(405,'METHOD_NOT_ALLOWED',health?'Use GET for the health check.':'Use POST to generate material.');return;}
  // Only this local website may use its proxy from a browser.
  const origin = request.headers.origin;
  if (origin && ![`http://${request.headers.host}`].includes(origin)) {request.resume();fail(403,'ORIGIN_NOT_ALLOWED','Open EduSpace from its local server and try again.');return;}
  let body;
  if (!health) {
    if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {request.resume();fail(415,'UNSUPPORTED_MEDIA_TYPE','Send a JSON request.');return;}
    const chunks=[];let bytes=0;
    for await (const chunk of request) {
      bytes+=chunk.length;
      if (bytes > 16384) {fail(413,'BODY_TOO_LARGE','The request is too large. Shorten your topic.');return;}
      chunks.push(chunk);
    }
    body=Buffer.concat(chunks);
  }
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),timeoutMs);
  const cancel=()=>{if(!response.writableEnded)controller.abort();};
  response.once('close',cancel);
  try {
    const upstream=await fetchImpl(`http://127.0.0.1:${aiPort}${health?'/health':'/api/generate'}`,{method:health?'GET':'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body,signal:controller.signal});
    const json=await upstream.json();
    sendJSON(response,upstream.status,json);
  } catch {
    fail(controller.signal.aborted?504:502,controller.signal.aborted?'AI_TIMEOUT':'AI_SERVER_UNAVAILABLE',controller.signal.aborted?'The AI server took too long. Try a shorter request.':'The AI server is unavailable. Start it with npm.cmd run start:ai, then try again.');
  } finally {clearTimeout(timeout);response.removeListener('close',cancel);}
}

export function createWebServer({aiPort=Number(process.env.AI_PORT||3001),fetchImpl=globalThis.fetch,timeoutMs=55000}={}) {
  if(!Number.isInteger(aiPort)||aiPort<1||aiPort>65535) throw new Error('AI_PORT must be a valid port number.');
  const server=createServer(async(request,response)=>{
    try {
      const pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
      if(pathname==='/api/ai/generate'||pathname==='/api/ai/health') {await proxyAI(request,response,{aiPort,fetchImpl,timeoutMs},pathname.endsWith('/health'));return;}
      if(!['GET','HEAD'].includes(request.method)) {response.writeHead(405).end('Method not allowed');return;}
      const relative=pathname==='/'?'index.html':pathname.slice(1);
      // .env, AI server source, and tests are never served to a browser.
      if(!['index.html','styles.css','app.js'].includes(relative)&&!relative.startsWith('assets/')) {response.writeHead(404).end('Not found');return;}
      const path=resolve(root,relative);
      if(relative.startsWith('assets/')&&!path.startsWith(resolve(root,'assets')+sep)) {response.writeHead(404).end('Not found');return;}
      if(!path.startsWith(root+sep)||!(await stat(path)).isFile()) {response.writeHead(404).end('Not found');return;}
      const content=await readFile(path);
      response.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      response.end(request.method==='HEAD'?undefined:content);
    } catch {
      if(!response.headersSent)response.writeHead(404);
      response.end('Not found');
    }
  });
  server.requestTimeout=65000;
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||4173);
  const lan=process.argv.includes('--lan');
  const host=lan?'0.0.0.0':'127.0.0.1';
  const server=createWebServer();
  server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use. Stop the old EduSpace server with Ctrl+C, then restart.`:'EduSpace could not start. Check the server configuration.');process.exitCode=1;});
  server.listen(port,host,()=>{
    console.log(`EduSpace: http://localhost:${port}\nAI proxy: http://127.0.0.1:${process.env.AI_PORT||3001}`);
    if(lan) {
      const addresses=[...new Set(Object.values(networkInterfaces()).flat().filter(address=>address&&address.family==='IPv4'&&!address.internal).map(address=>address.address))];
      for(const address of addresses)console.log(`Phone / local network: http://${address}:${port}`);
      console.log(addresses.length?'Connect the phone to the same Wi-Fi, or connect this computer to the phone hotspot.':'No local IPv4 address found. Connect this computer to Wi-Fi or a phone hotspot.');
    }
  });
}
