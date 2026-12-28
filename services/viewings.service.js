'use strict';
const viewings = require('../models/viewings.repository');
const props = require('./properties.service');
const viewingSchema = {
  clientEmail:{type:'string',required:true,min:3,max:254,label:'Client email'},
  scheduledAt:{type:'date',required:true,label:'Scheduled date/time'},
  agentId:{type:'string',required:false,max:36,label:'Viewing host agent ID'}
};
function invalid(message) { const err=new Error(message);err.code='BAD_REQUEST';return err; }
async function list(id) { await props.getPropertyById(id); return viewings.findByPropertyId(id); }
async function create(id,data) {
  props.validateId(id);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.clientEmail)) throw invalid('Invalid client email.');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(data.scheduledAt)) {
    throw invalid('Use an ISO date/time including timezone, e.g. 2027-01-20T14:00:00+05:00.');
  }
  if (data.agentId) props.validateId(data.agentId);
  return viewings.create(id,data);
}
module.exports={viewingSchema,list,create};
