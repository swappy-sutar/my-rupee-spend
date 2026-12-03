import mongoose from 'mongoose';

export async function runInTransaction(workFn) {
  if (mongoose.connection.readyState !== 1) {
    return workFn(null);
  }

  let session = null;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (err) {
    // Standalone MongoDB without replica set throws code 20 / IllegalOperation on transactions
    if (
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      /Transaction numbers are only allowed on a replica set/i.test(err?.message || '')
    ) {
      return workFn(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
