import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  UseGuards,
  Request,
} from "@nestjs/common";
import { NotificationsService } from "./Notifications.service";
import { JwtAuthGuard } from "src/common/guards";

@Controller("api/notifications")
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private svc: NotificationsService) {}

  // GET /api/notifications
  @Get()
  getAll(@Request() req) {
    console.log("Fetching notifications for user:", req.user.id);
    return this.svc.getForUser(req.user.id);
  }

  // GET /api/notifications/unread-count
  @Get("unread-count")
  async unreadCount(@Request() req) {
    const count = await this.svc.unreadCount(req.user.id);
    return { count };
  }

  // PATCH /api/notifications/:id/read
  @Patch(":id/read")
  markRead(@Param("id") id: string, @Request() req) {
    return this.svc.markRead(id, req.user.id);
  }

  // PATCH /api/notifications/read-all
  @Patch("read-all")
  markAllRead(@Request() req) {
    return this.svc.markAllRead(req.user.id);
  }

  // DELETE /api/notifications/:id
  @Delete(":id")
  delete(@Param("id") id: string, @Request() req) {
    return this.svc.delete(id, req.user.id);
  }
}
