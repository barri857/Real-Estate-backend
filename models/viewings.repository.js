'use strict';
const pool = require('../db/pool');
const FIELDS = 'id,property_id AS "propertyId",agent_id AS "agentId",client_email AS "clientEmail",scheduled_at AS "scheduledAt",created_at AS "createdAt"';
async function findByPropertyId(id) {
  return (await pool.query('SELECT '+FIELDS+' FROM viewings WHERE property_id=$1 ORDER BY scheduled_at',[id])).rows;
}
async function create(propertyId, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query('SELECT id,agent_id FROM properties WHERE id=$1 FOR UPDATE',[propertyId]);
    if (!result.rowCount) { const err = new Error('Property was not found.'); err.code='NOT_FOUND'; throw err; }
    const host = data.agentId || result.rows[0].agent_id;
    // First write increments the denormalized counter. A failed INSERT rolls this back.
    await client.query('UPDATE properties SET viewing_count=viewing_count+1,updated_at=now() WHERE id=$1',[propertyId]);
    const inserted = await client.query(`INSERT INTO viewings(property_id,agent_id,client_email,scheduled_at)
      VALUES($1,$2,$3,$4) RETURNING `+FIELDS,[propertyId,host,data.clientEmail.toLowerCase(),data.scheduledAt]);
    await client.query('COMMIT');
    return inserted.rows[0];
  } catch(err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
module.exports = {findByPropertyId,create};
