'use strict';
// Public Nominatim usage policy: identify app, no autocomplete/bulk, cache and <=1 request/sec.
const TTL=10*60*1000;
const cache=new Map();
const inFlight=new Map();
let lastNominatim=0;
let geocodeQueue=Promise.resolve();
function error(code,message){return Object.assign(new Error(message),{code});}
function normalize(q){
  if(typeof q!=='string' || q.trim().length<3 || q.trim().length>200)
    throw error('BAD_REQUEST','q must be a location of 3–200 characters.');
  return q.trim().replace(/\s+/g,' ');
}
async function fetchJson(url,headers={}){
  try{
    const response=await fetch(url,{headers,signal:AbortSignal.timeout(5000)});
    if(response.status===404) throw error('NOT_FOUND','Location or air-quality data was not found.');
    if(!response.ok) throw error('BAD_GATEWAY','External service returned an error.');
    try{return await response.json();}
    catch(e){if(e.name==='TimeoutError'||e.name==='AbortError') throw e;throw error('BAD_GATEWAY','External service returned invalid JSON.');}
  }catch(e){
    if(e.name==='TimeoutError'||e.name==='AbortError')throw error('GATEWAY_TIMEOUT','External service timed out.');
    if(['NOT_FOUND','BAD_GATEWAY','GATEWAY_TIMEOUT'].includes(e.code))throw e;
    throw error('BAD_GATEWAY','External service is unavailable.');
  }
}
function endpoint(base,route,params){
  try{
    const url=new URL(route,base);
    for(const [key,value] of Object.entries(params))url.searchParams.set(key,String(value));
    return url;
  }catch{throw error('BAD_GATEWAY','External service configuration is invalid.');}
}
async function geocode(query){
  const work=geocodeQueue.then(async()=>{
    const wait=Math.max(0,1100-(Date.now()-lastNominatim));
    if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
    lastNominatim=Date.now();
    const url=endpoint(process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org','/search',{q:query,format:'jsonv2',limit:1});
    return fetchJson(url,{'User-Agent': process.env.NOMINATIM_USER_AGENT || 'RealEstateA3StudentProject/1.0','Accept':'application/json'});
  });
  geocodeQueue=work.catch(()=>{});
  const rows=await work;
  if(!Array.isArray(rows))throw error('BAD_GATEWAY','External geocoding response has an invalid shape.');
  if(!rows.length)throw error('NOT_FOUND','No matching location was found.');
  const lat=Number(rows[0].lat),lon=Number(rows[0].lon);
  if(rows[0].lat==null||rows[0].lon==null||!Number.isFinite(lat)||!Number.isFinite(lon)||typeof rows[0].display_name!=='string')
    throw error('BAD_GATEWAY','External geocoding response has invalid coordinates.');
  return {lat,lon,displayName:rows[0].display_name};
}
async function getAir({lat,lon}){
  const params={latitude:lat,longitude:lon,current:'us_aqi,pm2_5,pm10',timezone:'UTC'};
  if(process.env.OPEN_METEO_API_KEY)params.apikey=process.env.OPEN_METEO_API_KEY;
  const json=await fetchJson(endpoint(process.env.AIR_QUALITY_BASE_URL || 'https://air-quality-api.open-meteo.com','/v1/air-quality',params));
  const c=json?.current;
  if(!c||typeof c!=='object')throw error('BAD_GATEWAY','Invalid air quality response.');
  if(c.us_aqi===null || c.pm2_5===null || c.pm10===null)throw error('NOT_FOUND','Air quality data not available for this location.');
  if(typeof c.time!=='string'||![c.us_aqi,c.pm2_5,c.pm10].every(Number.isFinite))
    throw error('BAD_GATEWAY','Invalid air quality data.');
  return c;
}
async function lookup(q){
  const query=normalize(q), key=query.toLowerCase();
  const entry=cache.get(key);
  if(entry&&Date.now()-entry.at<TTL)return {data:entry.data,cacheHit:true};
  if(inFlight.has(key))return {data:await inFlight.get(key),cacheHit:true};
  const work=(async()=>{
    const geo=await geocode(query);
    const air=await getAir(geo);
    const round=n=>Math.round(n*1000)/1000;
    const data={location:geo.displayName,latitude:round(geo.lat),longitude:round(geo.lon),
      airQualityIndex:Math.round(air.us_aqi),pm25UgM3:air.pm2_5,pm10UgM3:air.pm10,
      measuredAtUtc:air.time,source:'© OpenStreetMap contributors; Open-Meteo / CAMS (model estimate)'};
    cache.set(key,{data,at:Date.now()});
    if(cache.size>1000)cache.delete(cache.keys().next().value);
    return data;
  })();
  inFlight.set(key,work);
  try{return {data:await work,cacheHit:false};}
  finally{inFlight.delete(key);}
}
module.exports={lookup,cache};
