'use strict';
const location=require('../services/location.client');
async function locationLookup(req,res){
  const result=await location.lookup(req.query.q);
  res.set('X-Cache',result.cacheHit?'HIT':'MISS').json(result.data);
}
module.exports={locationLookup};
