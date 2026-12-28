'use strict';
const agents=require('../models/agents.repository');
function date(value, end=false) {
  if (value === undefined || value === '') return null;
  if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Object.assign(new Error('Use a date in YYYY-MM-DD format.'),{code:'BAD_REQUEST'});
  const d = new Date(value+'T00:00:00Z');
  if (!Number.isFinite(d.valueOf()) || d.toISOString().slice(0,10)!==value) throw Object.assign(new Error('Invalid date.'),{code:'BAD_REQUEST'});
  return value+(end?'T23:59:59.999+05:00':'T00:00:00+05:00');
}
async function report(query){
  const from=date(query.from), to=date(query.to,true);
  if (from && to && from>to) throw Object.assign(new Error('from cannot be later than to.'),{code:'BAD_REQUEST'});
  return agents.report(from,to);
}
module.exports={report};
