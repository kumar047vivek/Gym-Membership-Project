const mongoose = require('mongoose');

let txSupportCache = null;

/**
 * Checks whether the current MongoDB topology supports multi-document transactions
 * (replica set or mongos). Caches result for the connection lifetime.
 */
const supportsTransactions = async () => {
  if (txSupportCache !== null) {
    return txSupportCache;
  }

  try {
    const db = mongoose.connection.db;
    if (!db) return false;
    const hello = await db.admin().command({ hello: 1 });
    txSupportCache = Boolean(hello.setName || hello.msg === 'isdbgrid');
    return txSupportCache;
  } catch {
    txSupportCache = false;
    return false;
  }
};

const resetTransactionSupportCache = () => {
  txSupportCache = null;
};

/**
 * Executes a multi-document operation inside a MongoDB transaction when supported.
 * When running against a standalone MongoDB instance without replica set support,
 * executes the callback with session=null; callers must rely on unique indexes,
 * idempotency keys, and atomic conditional updates for consistency.
 */
const runWithTransaction = async (workFn) => {
  const canUseTx = await supportsTransactions();

  if (!canUseTx) {
    return workFn(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  supportsTransactions,
  resetTransactionSupportCache,
  runWithTransaction,
};
