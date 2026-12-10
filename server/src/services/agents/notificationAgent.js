import { Notification } from '../../models/Notification.js';
import { emitToUser } from './orchestrator.js';

export async function runNotificationAgent({
  userId,
  type,
  title,
  message,
  link = '/dashboard/notifications',
  metadata = {},
}) {
  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
    metadata,
  });

  emitToUser(userId, 'notification:new', notification);

  return {
    engineSource: 'fallback-deterministic',
    summary: `Dispatched ${type} notification to user ${userId}`,
    notification,
  };
}
