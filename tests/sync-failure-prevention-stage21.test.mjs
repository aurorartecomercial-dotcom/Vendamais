import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');
function storage() { const values = new Map(); return { getItem:k=>values.has(k)?values.get(k):null, setItem:(k,v)=>values.set(k,String(v)), removeItem:k=>values.delete(k), dump:k=>values.get(k) }; }
function setup(error, initial = {}) {
  const localStorage=storage();
  for (const [key, value] of Object.entries(initial)) localStorage.setItem(key, JSON.stringify(value)); const calls=[]; const session={user:{id:'u1'}}; const profile={id:'u1',company_id:'c1',full_name:'Admin',role:'admin',active:true};
  const client={auth:{getSession:async()=>({data:{session},error:null})},from(){return {select(){return {eq(){return {maybeSingle:async()=>({data:profile,error:null}),single:async()=>({data:{state:{settings:{company:'Loja'},users:[],products:[]},revision:1},error:null}),order:async()=>({data:[],error:null})}}}}}},rpc:async(name)=>{calls.push(name);return name==='save_vendamais_state'?{data:null,error}:{data:null,error:null}},channel(){return {on(){return this},subscribe(){return this}}},removeChannel(){}};
  const window={supabase:{createClient:()=>client}}; const context={window,localStorage,navigator:{onLine:true,userAgent:'Chrome/120 Windows'},setTimeout,clearTimeout,Date,Math,JSON,Promise,Error,RegExp,String,Number,Boolean,Array,Object};
  vm.runInNewContext(source,context); const cloud=window.VendaMaisCloud; cloud.setHooks({getData:()=>({settings:{company:'Loja'},users:[],products:[],sales:[]}),replaceData:()=>{}}); return {cloud,localStorage,calls};
}
async function prepare(env){await env.cloud.configure('https://example.supabase.co','anon-key');await env.cloud.prepare();}

test('classifica erro de permissão como não recuperável e orienta correcção',async()=>{
 const env=setup({message:'permission denied for table business_snapshots',code:'42501'}); await prepare(env);
 env.cloud.scheduleSave(); await new Promise(r=>setTimeout(r,730));
 const op=env.cloud.pendingOperations()[0]; assert.equal(op.retryable,false); assert.equal(op.failureCategory,'permissao'); assert.match(op.guidance,/permissões/i);
});

test('não repete automaticamente nem manualmente operação bloqueada por permissão',async()=>{
 const env=setup({message:'permission denied for table business_snapshots',code:'42501'}); await prepare(env);
 env.cloud.scheduleSave(); await new Promise(r=>setTimeout(r,730));
 const before=env.calls.filter(x=>x==='save_vendamais_state').length;
 const result=await env.cloud.retryPendingOperations();
 const after=env.calls.filter(x=>x==='save_vendamais_state').length;
 assert.equal(after,before); assert.equal(result.ok,false); assert.match(result.reason,/não recuperável/i); assert.equal(env.cloud.pendingOperations().length,1);
});

test('erro de rede permanece elegível para repetição após intervalo',async()=>{
 const env=setup({message:'Failed to fetch'}); await prepare(env);
 env.cloud.scheduleSave(); await new Promise(r=>setTimeout(r,730));
 const op=env.cloud.pendingOperations()[0]; assert.equal(op.retryable,true); assert.equal(op.failureCategory,'ligacao'); assert.ok(op.nextRetryAt);
});


test('plano de recuperação separa operações bloqueadas, em espera e prontas',async()=>{
 const env=setup(null,{
  vendamais_pending_state_changes_v1:[
   {id:'wait',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:1,retryable:true,nextRetryAt:new Date(Date.now()+60000).toISOString()},
   {id:'blocked',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:1,retryable:false,nextRetryAt:null},
   {id:'due',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:1,retryable:true,nextRetryAt:new Date(Date.now()-1000).toISOString()}
  ]
 }); await prepare(env);
 const plan=env.cloud.pendingRecoveryPlan();
 assert.equal(plan.total,3); assert.equal(plan.waiting,1); assert.equal(plan.blocked,1); assert.equal(plan.due,1);
});

test('recuperação não força operações antes do fim do intervalo',async()=>{
 const env=setup(null,{
  vendamais_pending_state_changes_v1:[{id:'wait',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:1,retryable:true,nextRetryAt:new Date(Date.now()+60000).toISOString(),state:{settings:{company:'Loja'},users:[],products:[]},baseRevision:1}]
 }); await prepare(env);
 const before=env.calls.filter(x=>x==='save_vendamais_state').length;
 const result=await env.cloud.recoverPendingOperations();
 const after=env.calls.filter(x=>x==='save_vendamais_state').length;
 assert.equal(after,before); assert.equal(result.ok,false); assert.match(result.reason,/intervalo de segurança/i);
});
