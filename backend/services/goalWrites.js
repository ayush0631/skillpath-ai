import mongoose from 'mongoose';

export async function writeGoal(operation) {
  const topology = await mongoose.connection.db.admin().command({ hello: 1 });
  if (topology.setName || topology.msg === 'isdbgrid') {
    return mongoose.connection.transaction(operation);
  }
  // Standalone MongoDB has no multi-document transactions. Callers undo partial writes.
  return operation(null);
}
