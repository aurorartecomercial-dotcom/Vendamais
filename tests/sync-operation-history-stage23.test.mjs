import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');
function makeStorage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
function setup(error){
 const localStorage=makeStorage(); const calls=[];
 const profile={id:'u1',company_id:'c1',full_name:'Admin',role:'admin',active:true};
 const client={
  auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}},error:null})},
  from(){return {select(){return {eq(){return {
   maybeSingle:async()=>({data:profile,error:null}),
   single:async()=>({data:{state:{settings:{company:'Loja'},users:[],products:[]},revision:1},error:null}),
   order:async()=>({data:[],error:null})
  }}}}}},
  rpc:async(name)=>{calls.push(name);return {data:null,error}},
  channel(){return {on(){return this},subscribe(){return this}}},
  removeChannel(){}
 };
 const window={supabase:{createClient:()=>client}};
 const context={window,localStorage,navigator:{onLine:true,userAgent:'Chrome/120'},setTimeout,clearTimeout,Date,Math,JSON,Promise,Error,RegExp,String,Number,Boolean,Array,Object};
 vm.runInNewContext(source,context); const cloud=window.VendaMaisCloud; cloud.setHooks({getData:()=>({settings:{company:'Loja'},users:[],products:[],sales:[]}),replaceData:()=>{}}); return {cloud,localStorage,calls};
}
async function prepare(e){await e.cloud.configure('https://example.supabase.co','anon-key');await e.cloud.prepare();}

test('regista a operação geral guardada e a falha sem guardar o conteúdo comercial',async()=>{
 const e=setup({message:'Failed to fetch'}); await prepare(e); e.cloud.scheduleSave(); await new Promise(r=>setTimeout(r,760));
 const history=JSON.parse(e.localStorage.getItem('vendamais_sync_operation_history_v1'));
 assert.ok(history.some(x=>x.type==='Dados gerais'&&x.status==='guardada'));
 assert.ok(history.some(x=>x.type==='Dados gerais'&&x.status==='falhou'&&x.category==='ligacao'));
 assert.equal(Object.hasOwn(history[0],'state'),false);
 assert.ok(e.cloud.syncOverview().operationHistory.length>=2);
});

test('histórico de operações tem limite de 40 eventos apresentados',async()=>{
 const e=setup({message:'Failed to fetch'}); await prepare(e);
 for(let i=0;i<45;i++) e.cloud.scheduleSave();
 await new Promise(r=>setTimeout(r,760));
 assert.ok(e.cloud.syncOverview().operationHistory.length<=40);
});
