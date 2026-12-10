import { AgentActivity } from '../../models/AgentActivity.js';

let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function getSocketIO() {
  return ioInstance;
}

export async function recordAgentActivity(payload) {
  const activity = await AgentActivity.create(payload);
  if (ioInstance) {
    ioInstance.emit('agent:activity', activity);
  }
  return activity;
}

export function emitToUser(userId, event, data) {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId.toString()}`).emit(event, data);
  }
}

export async function executeAgentStep({
  agentName,
  task,
  relatedItemId,
  relatedMatchId,
  fn,
}) {
  const start = Date.now();
  const processing = await recordAgentActivity({
    agentName,
    task,
    status: 'processing',
    progress: 35,
    relatedItemId,
    relatedMatchId,
    details: 'Executing agent step...',
  });

  try {
    const result = await fn();
    const durationMs = Math.max(45, Date.now() - start);
    processing.status = 'completed';
    processing.progress = 100;
    processing.durationMs = durationMs;
    processing.engineSource = result?.engineSource || 'fallback-deterministic';
    processing.details = result?.summary || 'Completed successfully';
    await processing.save();
    if (ioInstance) {
      ioInstance.emit('agent:activity', processing);
    }
    return result;
  } catch (err) {
    processing.status = 'retrying';
    processing.retryCount = 1;
    processing.errorMessage = err.message;
    await processing.save();
    if (ioInstance) {
      ioInstance.emit('agent:activity', processing);
    }
    // Single safe retry
    try {
      const retryResult = await fn();
      const durationMs = Math.max(60, Date.now() - start);
      processing.status = 'completed';
      processing.progress = 100;
      processing.durationMs = durationMs;
      processing.engineSource = retryResult?.engineSource || 'fallback-deterministic';
      processing.details = `Recovered on retry: ${retryResult?.summary || 'Completed'}`;
      await processing.save();
      if (ioInstance) ioInstance.emit('agent:activity', processing);
      return retryResult;
    } catch (retryErr) {
      processing.status = 'failed';
      processing.progress = 100;
      processing.errorMessage = retryErr.message;
      processing.details = 'Agent execution failed after retry.';
      await processing.save();
      if (ioInstance) ioInstance.emit('agent:activity', processing);
      throw retryErr;
    }
  }
}
