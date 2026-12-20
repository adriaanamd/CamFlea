export function countUnreadNotifications(notifications: readonly { is_read: boolean }[]): number {
  let count = 0;
  for (const notification of notifications) {
    if (!notification.is_read) count += 1;
  }
  return count;
}
