'use strict';
const pool = require('../db/pool');
const DEFAULT_AGENT = '11111111-1111-4111-8111-000000000001';
const FIELDS = 'p.id, p.agent_id AS "agentId", p.title, p.type, p.city, p.address, p.area_m2::float8 AS "areaM2", p.rooms, p.price::float8 AS price, p.deal_type AS "dealType", p.description, p.viewing_count AS "viewingCount", p.created_at AS "createdAt", p.updated_at AS "updatedAt"';
const SORT = {price: 'p.price', areaM2: 'p.area_m2', rooms: 'p.rooms', title: 'p.title', createdAt: 'p.created_at'};

async function findAll() {
  return (await pool.query('SELECT ' + FIELDS + ' FROM properties p')).rows;
}
async function findPage(filters, limit, offset) {
  const params = [filters.q || '', filters.type || '', filters.dealType || ''];
  const where = " WHERE ($1 = '' OR strpos(lower(concat_ws(' ',p.title,p.city,p.address,p.type,p.deal_type,p.description)),lower($1)) > 0) AND ($2 = '' OR p.type=$2) AND ($3 = '' OR p.deal_type=$3)";
  const sort = SORT[filters.sort] || SORT.createdAt;
  const order = filters.order === 'asc' ? 'ASC' : 'DESC';
  const count = await pool.query('SELECT count(*)::int AS total FROM properties p'+where,params);
  params.push(limit,offset);
  const result = await pool.query('SELECT '+FIELDS+' FROM properties p'+where+
    ' ORDER BY '+sort+' '+order+', p.id ASC LIMIT $4 OFFSET $5',params);
  return {items:result.rows,total:count.rows[0].total};
}
async function findById(id) {
  const result = await pool.query('SELECT '+FIELDS+`,
    jsonb_build_object('id',a.id,'name',a.name,'email',a.email) AS agent,
    COALESCE(jsonb_agg(jsonb_build_object('id',v.id,'propertyId',v.property_id,'agentId',v.agent_id,
      'clientEmail',v.client_email,'scheduledAt',v.scheduled_at,'createdAt',v.created_at)
      ORDER BY v.scheduled_at) FILTER (WHERE v.id IS NOT NULL),'[]'::jsonb) AS viewings
    FROM properties p JOIN agents a ON a.id=p.agent_id
    LEFT JOIN viewings v ON v.property_id=p.id WHERE p.id=$1
    GROUP BY p.id,a.id`,[id]);
  return result.rows[0] || null;
}
function values(r) {
  return [r.agentId || DEFAULT_AGENT,r.title,r.type,r.city,r.address || '',r.areaM2,r.rooms,r.price,r.dealType,r.description || ''];
}
async function insert(r) {
  const result = await pool.query(`INSERT INTO properties AS p
    (agent_id,title,type,city,address,area_m2,rooms,price,deal_type,description)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING `+FIELDS,values(r));
  return result.rows[0];
}
async function updateById(id,r) {
  const result = await pool.query(`UPDATE properties p SET agent_id=$1,title=$2,type=$3,city=$4,
    address=$5,area_m2=$6,rooms=$7,price=$8,deal_type=$9,description=$10,updated_at=now()
    WHERE p.id=$11 RETURNING `+FIELDS,[...values(r),id]);
  return result.rows[0] || null;
}
async function removeById(id) {
  try { return (await pool.query('DELETE FROM properties WHERE id=$1',[id])).rowCount > 0;}
  catch(err) {err.dbOperation='delete';throw err;}
}
module.exports = {findAll,findPage,findById,insert,updateById,removeById,DEFAULT_AGENT};
