import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { InterviewSession } from "./interview-session.entity";
import { InterviewService } from "./interview.service";
import { InterviewController } from "./interview.controller";

// Entities needed by InterviewService
import { Application } from "../applications/application.entity";
import { User } from "../users/user.entity";
import { Job } from "../jobs/job.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([InterviewSession, Application, User, Job]),
  ],
  controllers: [InterviewController],
  providers: [InterviewService],
  exports: [InterviewService],
})
export class InterviewModule {}
