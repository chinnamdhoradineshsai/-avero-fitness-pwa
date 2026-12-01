/**
 * AVERO — Reminder Service Facade
 * By RaynTech
 *
 * Delegates cleanly to notification.service.js to avoid duplicate scheduling code
 * while keeping existing reminderService imports backward-compatible.
 */

import { notificationService } from "./notification.service.js";

class ReminderService {
  get onInAppReminder() {
    return notificationService.onInAppReminder;
  }

  set onInAppReminder(fn) {
    notificationService.onInAppReminder = fn;
  }

  isSupported() {
    return notificationService.isSupported();
  }

  getPermissionState() {
    return notificationService.getPermissionState();
  }

  async requestPermission() {
    return await notificationService.requestPermission();
  }

  hasTriggeredToday(type, todayIso) {
    return notificationService.hasTriggeredSlot(type, todayIso);
  }

  markTriggeredToday(type, todayIso) {
    return notificationService.markTriggeredSlot(type, todayIso);
  }

  fireReminder(type, title, body) {
    return notificationService.fireNotification(type, title, body);
  }

  evaluateReminders() {
    return notificationService.evaluateReminders();
  }

  startScheduler(onInAppReminder) {
    return notificationService.startScheduler(onInAppReminder);
  }

  stopScheduler() {
    return notificationService.stopScheduler();
  }
}

export const reminderService = new ReminderService();
