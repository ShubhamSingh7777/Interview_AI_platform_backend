import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Notification } from "./notification.entity";

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private repo: Repository<Notification>,
  ) {}

  // ── Create notification (called internally when status changes) ──
  async create(data: {
    userId: string;
    title: string;
    message: string;
    type?: string;
    applicationId?: string;
  }): Promise<Notification> {
    const notif = this.repo.create({
      userId: data.userId,
      title: data.title,
      message: data.message,
      type: data.type || "info",
      applicationId: data.applicationId,
      isRead: false,
    });
    return this.repo.save(notif);
  }

  // ── Get all notifications for a user ────────────────────────────
  async getForUser(userId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: "DESC" },
      take: 20,
    });
  }

  // ── Unread count ─────────────────────────────────────────────────
  async unreadCount(userId: string): Promise<number> {
    return this.repo.count({ where: { userId, isRead: false } });
  }

  // ── Mark one as read ─────────────────────────────────────────────
  async markRead(id: string, userId: string): Promise<void> {
    await this.repo.update({ id, userId }, { isRead: true });
  }

  // ── Mark all as read ─────────────────────────────────────────────
  async markAllRead(userId: string): Promise<void> {
    await this.repo.update({ userId, isRead: false }, { isRead: true });
  }

  // ── Delete a notification ────────────────────────────────────────
  async delete(id: string, userId: string): Promise<void> {
    await this.repo.delete({ id, userId });
  }

  // ── Delete all notifications for an application ───────────────
  async deleteByApplication(applicationId: string): Promise<void> {
    await this.repo.delete({ applicationId });
  }
}
