/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createWebServer} from '../server.mjs';
import {createAIServer} from '../ai-server/server.mjs';
import {request as httpRequest} from 'node:http';

async function serve(t,server) {
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return `http://127.0.0.1:${server.address().port}`;
}
const valid={prompt:'Create activities about daily routines.',type:'assignments',level:'B1',language:'English'};
const post=(url,body=valid,extra={})=>fetch(url+'/api/ai/generate',{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify(body)});

test('browser proxy reaches separate AI server and returns only generated text',async t=>{
  let upstreamRequest;
  const ai=createAIServer({apiKey:'test-only-key',fetchImpl:async(url,options)=>{upstreamRequest={url,options};return Response.json({candidates:[{content:{parts:[{text:'Daily routines\n1. Describe your morning.'}]},finishReason:'STOP'}]});}});
  await serve(t,ai);
  const origin=await serve(t,createWebServer({aiPort:ai.address().port}));
  const response=await post(origin);
  assert.equal(response.status,200);
  const text=await response.text();assert.match(text,/Daily routines/);assert.doesNotMatch(text,/test-only-key/);
  assert.equal(upstreamRequest.options.headers['x-goog-api-key'],'test-only-key');
  assert.ok(upstreamRequest.url.startsWith('https://generativelanguage.googleapis.com/'));
  assert.doesNotMatch(upstreamRequest.url,/test-only-key/);
});

test('proxy preserves server validation and missing-key feedback',async t=>{
  const ai=createAIServer();await serve(t,ai);
  const origin=await serve(t,createWebServer({aiPort:ai.address().port}));
  assert.equal((await post(origin,{...valid,prompt:'short'})).status,400);
  const missing=await post(origin);assert.equal(missing.status,503);
  assert.equal((await missing.json()).error.code,'AI_NOT_CONFIGURED');
  const health=await fetch(origin+'/api/ai/health');assert.equal((await health.json()).configured,false);
});

test('website proxy supports the OpenAI provider without a key in browser data',async t=>{
  let providerRequest;
  const ai=createAIServer({provider:'openai',apiKey:'test-openai-key',fetchImpl:async(url,options)=>{providerRequest={url,options};return Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'Present simple\n1. I teach English.'}]}]});}});
  await serve(t,ai);
  const origin=await serve(t,createWebServer({aiPort:ai.address().port}));
  const health=await fetch(origin+'/api/ai/health').then(response=>response.json());
  assert.equal(health.provider,'openai');
  const response=await post(origin);
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.provider,'openai');assert.match(result.text,/Present simple/);
  assert.equal(providerRequest.url,'https://api.openai.com/v1/responses');
  assert.equal(providerRequest.options.headers.Authorization,'Bearer test-openai-key');
  assert.doesNotMatch(JSON.stringify(result),/test-openai-key/);
  assert.doesNotMatch(JSON.stringify(health),/test-openai-key/);
});

test('proxy reports an unavailable AI process without leaking internal errors',async t=>{
  const origin=await serve(t,createWebServer({fetchImpl:async()=>{throw new Error('private internal configuration');}}));
  const response=await post(origin);assert.equal(response.status,502);
  const json=await response.json();assert.equal(json.error.code,'AI_SERVER_UNAVAILABLE');assert.doesNotMatch(JSON.stringify(json),/private internal/);
});

test('static allowlist protects secrets, AI code and encoded asset traversal',async t=>{
  const origin=await serve(t,createWebServer());
  for(const path of ['/.env','/ai-server/.env','/ai-server/.env.example','/ai-server/server.mjs','/tests/ai-server.test.mjs','/assets/..%5cai-server/server.mjs','/assets/%2e%2e%5cpackage.json'])assert.equal((await fetch(origin+path)).status,404,path);
  for(const path of ['/','/app.js','/styles.css','/assets/materials/lesson-6.pdf'])assert.equal((await fetch(origin+path)).status,200,path);
});

test('proxy rejects unrelated browser origins, wrong methods and oversized JSON',async t=>{
  let calls=0;
  const origin=await serve(t,createWebServer({fetchImpl:async()=>{calls++;return Response.json({text:'ok'});}}));
  assert.equal((await post(origin,valid,{Origin:'https://unrelated.example'})).status,403);
  assert.equal((await fetch(origin+'/api/ai/generate')).status,405);
  assert.equal((await post(origin,{...valid,prompt:'x'.repeat(17000)})).status,413);
  assert.equal(calls,0);
});

test('LAN mode accepts the phone same-origin AI request and keeps secrets private',async t=>{
  const server=createWebServer({fetchImpl:async()=>Response.json({text:'A local-network lesson.',provider:'gemini'})});
  server.listen(0,'0.0.0.0');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  assert.equal(server.address().address,'0.0.0.0');
  const port=server.address().port;
  const lanHost=`192.168.1.20:${port}`;
  const body=JSON.stringify(valid);
  const response=await new Promise((resolve,reject)=>{
    const request=httpRequest({hostname:'127.0.0.1',port,path:'/api/ai/generate',method:'POST',headers:{Host:lanHost,Origin:`http://${lanHost}`,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},response=>{
      let text='';response.setEncoding('utf8');response.on('data',chunk=>{text+=chunk;});response.on('end',()=>resolve({status:response.statusCode,body:JSON.parse(text)}));
    });
    request.on('error',reject);request.end(body);
  });
  assert.equal(response.status,200);assert.equal(response.body.text,'A local-network lesson.');
  assert.equal((await fetch(`http://127.0.0.1:${port}/ai-server/.env`)).status,404);
});
