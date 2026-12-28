'use strict';
const service=require('../services/reports.service');
async function viewingsByAgent(req,res){res.json(await service.report(req.query));}
module.exports={viewingsByAgent};
