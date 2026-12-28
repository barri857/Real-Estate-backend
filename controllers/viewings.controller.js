'use strict';
const service=require('../services/viewings.service');
async function list(req,res){res.json(await service.list(req.params.id));}
async function create(req,res){res.status(201).json(await service.create(req.params.id,req.validated));}
module.exports={list,create};
