import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApplicationsService } from "./applications.service";
import { ApplicationsController } from "./applications.controller";
import { Application } from "./application.entity";
import { Job } from "../jobs/job.entity";
import { User } from "../users/user.entity";
import { UsersModule } from "../users/users.module";
import { NotificationsModule } from "../Notification/notifications.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([Application, Job, User]),
    UsersModule,
    NotificationsModule, // ← NotificationsService inject karne ke liye
  ],
  controllers: [ApplicationsController],
  providers: [ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
