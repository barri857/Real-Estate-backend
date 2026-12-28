'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const crypto=require('node:crypto');
require('dotenv').config({quiet:true});
const parsed=new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
if(!parsed.pathname.endsWith('_test'))throw new Error('API tests require a dedicated database named *_test; never production.');
const app=require('../app');
const pool=require('../db/pool');
let server, upstream, base, upstreamCalls=0;
let id;
const suffix=crypto.randomUUID().slice(0,8);
const seedId='a1f2c3d4-1001-4b8e-9a10-000000000001';
const payload={title:'API test '+suffix,type:'apartment',city:'Astana',areaM2:54,rooms:2,price:32000000,dealType:'sale',description:'A3 test',address:'Mangilik El Avenue'};
const email='test@example.test';
const request=async(path,method='GET',data)=>{
  const r=await fetch(base+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  let body=r.status===204?null:await(r.headers.get('content-type')?.includes('json')?r.json():r.text());
  return {status:r.status,body,headers:r.headers};
};
const listen=async(server)=>await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
test.before(async()=>{
  server=http.createServer(app);await listen(server);base='http://127.0.0.1:'+server.address().port;
  upstream=http.createServer((req,res)=>{
    upstreamCalls++;
    const u=new URL(req.url,'http://mock.test');
    res.setHeader('Content-Type','application/json');
    if(u.pathname==='/search'){
      const q=u.searchParams.get('q');
      if(q==='missing location')return res.end('[]');
      if(q==='bad upstream'){res.statusCode=503;return res.end('{}');}
      if(q==='invalid upstream')return res.end('{broken');
      if(q==='slow upstream')return setTimeout(()=>res.end('[]'),5500);
      return res.end(JSON.stringify([{lat:'51.128',lon:'71.430',display_name:'Astana, Kazakhstan'}]));
    }
    res.end(JSON.stringify({current:{us_aqi:42.8,pm2_5:12.1,pm10:22.4,time:'2026-12-27T03:00'}}));
  });
  await listen(upstream);
  process.env.NOMINATIM_BASE_URL=process.env.AIR_QUALITY_BASE_URL='http://127.0.0.1:'+upstream.address().port;
});
test.after(async()=>{
  if(id){await pool.query('DELETE FROM viewings WHERE property_id=$1',[id]);await pool.query('DELETE FROM properties WHERE id=$1',[id]);}
  if(server)await new Promise(resolve=>server.close(resolve));
  if(upstream)await new Promise(resolve=>{upstream.close(resolve);upstream.closeAllConnections();});
  await pool.end();
});
test('R5 list paginated, search, filter and sort',async()=>{
  let r=await request('/api/properties?q=astana&type=apartment&sort=price&order=asc&page=1&limit=2');
  assert.equal(r.status,200);assert.ok(Array.isArray(r.body.data));assert.equal(r.body.meta.limit,2);assert.ok(r.body.meta.total>=2);
  assert.ok(r.body.data.every(p=>p.type==='apartment'));assert.ok(r.body.data[0].price<=r.body.data[1].price);
  assert.equal((await request('/api/properties?sort=evil')).status,400);
  assert.equal((await request('/api/properties?limit=51')).status,400);
  const injection=await request('/api/properties?q='+encodeURIComponent("' OR 1=1;--"));
  assert.equal(injection.status,200);assert.equal(injection.body.data.length,0);
});
test('R5 detail JOIN and invalid vs absent UUID',async()=>{
  const r=await request('/api/properties/'+seedId);assert.equal(r.status,200);assert.equal(r.body.id,seedId);assert.ok(r.body.agent.id);assert.ok(r.body.viewings.length>=2);
  assert.equal((await request('/api/properties/not-a-uuid')).status,400);
  assert.equal((await request('/api/properties/00000000-0000-4000-8000-000000000000')).status,404);
});
test('R5 create, invalid input, duplicate, foreign key, update',async()=>{
  const bad=await request('/api/properties','POST',{...payload,areaM2:5,price:-1});
  assert.equal(bad.status,400);
  assert.equal((await request('/api/properties','POST',{...payload,agentId:'00000000-0000-4000-8000-000000000000'})).status,400);
  const created=await request('/api/properties','POST',payload);assert.equal(created.status,201);
  id=created.body.id;assert.equal(created.headers.get('location'),'/api/properties/'+id);
  const duplicate=await request('/api/properties','POST',{...payload,title:payload.title.toUpperCase()});assert.equal(duplicate.status,409);assert.ok(!duplicate.body.message.includes('duplicate key'));
  const update=await request('/api/properties/'+id,'PUT',{...payload,price:33000000});assert.equal(update.status,200);assert.equal(update.body.price,33000000);
});
test('R6 transaction commit and rollback when second SQL fails',async()=>{
  const t='2027-03-20T10:00:00+05:00';
  const created=await request('/api/properties/'+id+'/viewings','POST',{clientEmail:email,scheduledAt:t});
  assert.equal(created.status,201);
  const before=(await request('/api/properties/'+id)).body;
  assert.equal(before.viewingCount,1);assert.equal(before.viewings.length,1);
  const duplicate=await request('/api/properties/'+id+'/viewings','POST',{clientEmail:email,scheduledAt:t});
  assert.equal(duplicate.status,409);
  const after=(await request('/api/properties/'+id)).body;
  assert.equal(after.viewingCount,1);assert.equal(after.viewings.length,1);
  assert.equal(after.updatedAt,before.updatedAt);
  assert.equal((await request('/api/properties/'+id+'/viewings','POST',{clientEmail:'bad',scheduledAt:t})).status,400);
  const children=await request('/api/properties/'+id+'/viewings');assert.equal(children.status,200);assert.equal(children.body.length,1);
  const banned=await request('/api/properties/'+id,'DELETE');assert.equal(banned.status,409);
});
test('R6 concurrent slot conflict leaves counter consistent',async()=>{
  const t='2027-03-21T10:00:00+05:00';
  const results=await Promise.all([request('/api/properties/'+id+'/viewings','POST',{clientEmail:email,scheduledAt:t}),request('/api/properties/'+id+'/viewings','POST',{clientEmail:'other@example.test',scheduledAt:t})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  const after=(await request('/api/properties/'+id)).body;
  assert.equal(after.viewingCount,2);assert.equal(after.viewings.length,2);
});
test('R5 delete unreferenced property returns 204',async()=>{
  const temp=await request('/api/properties','POST',{...payload,title:payload.title+' free'});
  assert.equal(temp.status,201);
  assert.equal((await request('/api/properties/'+temp.body.id,'DELETE')).status,204);
  assert.equal((await request('/api/properties/'+temp.body.id)).status,404);
});
test('R7 aggregate report with date and input constraints',async()=>{
  const r=await request('/api/reports/viewings-by-agent?from=2027-03-20&to=2027-03-21');
  assert.equal(r.status,200);assert.ok(r.body.length>=5);assert.ok(r.body.some(x=>x.viewingCount>=2));
  assert.equal((await request('/api/reports/viewings-by-agent?from=2027-02-31')).status,400);
  assert.equal((await request('/api/reports/viewings-by-agent?from=2027-02-02&to=2027-01-01')).status,400);
});
test('R8 real HTTP client against deterministic mock; cleaned shape, cache and enrichment',async()=>{
  const before=upstreamCalls;
  const r=await request('/api/external/location?q=Astana');
  assert.equal(r.status,200);assert.equal(r.headers.get('x-cache'),'MISS');assert.equal(r.body.airQualityIndex,43);
  assert.ok(Object.keys(r.body).length<=10);assert.equal(upstreamCalls-before,2);
  const again=await request('/api/external/location?q=Astana');assert.equal(again.headers.get('x-cache'),'HIT');assert.deepEqual(again.body,r.body);assert.equal(upstreamCalls-before,2);
  const enrichment=await request('/api/properties/'+seedId+'?include=external');
  assert.equal(enrichment.status,200);assert.equal(enrichment.body.external.airQualityIndex,43);
});
test('R8 invalid input before fetch, 404, 502, timeout 504',async()=>{
  const before=upstreamCalls;
  assert.equal((await request('/api/external/location?q=a')).status,400);assert.equal(upstreamCalls,before);
  for(const [q,status] of [['missing location',404],['bad upstream',502],['invalid upstream',502],['slow upstream',504]])
    assert.equal((await request('/api/external/location?q='+encodeURIComponent(q))).status,status);
});
test('A2 HTML, calculator and escaped output still work',async()=>{
  for(const route of ['/','/about','/properties','/properties/new','/properties/'+seedId,'/properties/'+seedId+'/edit','/calculator'])
    assert.equal((await request(route)).status,200);
  const r=await request('/api/calculate?price=35000000&downPaymentPercent=20&annualRate=14.5&termYears=15');
  assert.equal(r.status,200);assert.equal(r.body.loanAmount,28000000);
  const htmlCreate=await request('/api/properties','POST',{...payload,title:'<script>'+suffix+'</script>'});assert.equal(htmlCreate.status,201);
  try{const page=await request('/properties/'+htmlCreate.body.id);assert.equal(page.status,200);assert.ok(page.body.includes('&lt;script&gt;'));assert.ok(!page.body.includes('<script>'+suffix+'</script>'));}
  finally{await request('/api/properties/'+htmlCreate.body.id,'DELETE');}
  assert.equal((await request('/api/does-not-exist')).status,404);
});
