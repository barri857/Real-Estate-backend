'use strict';
require('dotenv').config({quiet:true});
const app=require('./app');
const pool=require('./db/pool');
const PORT=Number(process.env.PORT)||3000;
const server=app.listen(PORT,()=>console.log('Real Estate Listings A3 running at http://localhost:'+PORT));
let closing=false;
async function shutdown(){
  if(closing)return;closing=true;
  server.close(async()=>{try{await pool.end();}catch(e){console.error(e);process.exitCode=1;}});
}
process.on('SIGINT',shutdown);
process.on('SIGTERM',shutdown);
