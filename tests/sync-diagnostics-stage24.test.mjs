import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');
function storage(){const values=new Map();return{getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}};
function setup(initial={}){
 const localStorage=storage(); for(const [k,v] of Object.entries(initial))localStorage.setItem(k,JSON.stringify(v));
 const session={user:{id:'u1'}};const profile={id:'u1',company_id:'c1',full_name:'Admin',role:'admin',active:true};
 const client={auth:{getSession:async()=>({data:{session},error:null})},from(){return{select(){return{eq(){return{maybeSingle:async()=>({data:profile,error:null}),single:async()=>({data:{state:{settings:{company:'Loja'},users:[],products:[]},revision:1},error:null}),order:async()=>({data:[],error:null})}}}}}},rpc:async()=>({data:null,error:null}),channel(){return{on(){return this},subscribe(){return this}}},removeChannel(){}};
 const window={supabase:{createClient:()=>client}};const context={window,localStorage,navigator:{onLine:true,userAgent:'Chrome/120 Windows'},setTimeout,clearTimeout,Date,Math,JSON,Promise,Error,RegExp,String,Number,Boolean,Array,Object};vm.runInNewContext(source,context);const cloud=window.VendaMaisCloud;cloud.setHooks({getData:()=>({settings:{company:'Loja'},users:[],products:[],sales:[]}),replaceData:()=>{}});return cloud;
}
async function prepare(cloud){await cloud.configure('https://example.supabase.co','anon-key');await cloud.prepare();}
test('diagnóstico resume operações bloqueadas, em espera e prontas sem alterar a fila',async()=>{
 const cloud=setup({vendamais_pending_state_changes_v1:[
  {id:'blocked',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:2,retryable:false,failureCategory:'permissao'},
  {id:'waiting',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:1,retryable:true,nextRetryAt:new Date(Date.now()+60000).toISOString(),failureCategory:'ligacao'},
  {id:'due',companyId:'c1',userId:'u1',queuedAt:new Date().toISOString(),attempts:0,retryable:true}
 ]});await prepare(cloud);
 const before=cloud.pendingOperations().length;const report=cloud.diagnosticReport();
 assert.equal(report.total,3);assert.equal(report.blocked,1);assert.equal(report.waiting,1);assert.equal(report.due,1);
 assert.equal(report.categories.permissao,1);assert.equal(report.categories.ligacao,1);
 assert.ok(report.actions.some(item=>item.code==='bloqueadas'));
 assert.equal(cloud.pendingOperations().length,before);
});
test('diagnóstico indica estado normal quando não existem pendências',async()=>{
 const cloud=setup();await prepare(cloud);const report=cloud.diagnosticReport();
 assert.equal(report.total,0);assert.ok(report.actions.some(item=>item.code==='normal'));
});
test('painel avançado é apresentado nas definições',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(html,/syncDiagnosticPanel/);assert.match(app,/diagnosticReport\?\./);assert.match(app,/syncDiagnosticList/);
});
