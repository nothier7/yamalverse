export const database = 'yamalverse-public';
const databaseId = '52bab647-37ab-4360-8cf3-79d2598e3ca4';
const binding = 'YV_PUBLIC_DB';

// Wrangler accepts a binding or a database name. Reject conflicting aliases
// and prove the signed-in account has exactly the reviewed database.
export function verifyTarget(bindings, databases) {
  const bound = bindings.filter(d => d.database_name === database || d.binding === database || d.binding === binding);
  const listed = databases.filter(d => d.name === database);
  if (bound.length !== 1 || bound[0].database_name !== database || bound[0].database_id !== databaseId ||
      bound[0].binding !== binding || listed.length !== 1 || listed[0].uuid !== databaseId) {
    throw Error('Unexpected D1 target');
  }
}
