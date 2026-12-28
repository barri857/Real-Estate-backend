'use strict';
const pool = require('../db/pool');
async function findAll() { return (await pool.query('SELECT id,name,email,created_at AS "createdAt" FROM agents ORDER BY name')).rows; }
async function report(from,to) {
  return (await pool.query(`
    SELECT a.id AS "agentId",a.name, COUNT(v.id)::int AS "viewingCount",
      COUNT(DISTINCT v.property_id)::int AS "propertiesViewed"
    FROM agents a LEFT JOIN viewings v ON v.agent_id=a.id
      AND ($1::timestamptz IS NULL OR v.scheduled_at >= $1)
      AND ($2::timestamptz IS NULL OR v.scheduled_at <= $2)
    GROUP BY a.id,a.name ORDER BY "viewingCount" DESC,a.name,a.id
  `,[from,to])).rows;
}
module.exports={findAll,report};
