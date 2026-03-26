// backend/src/users/users.module.ts
// CHANGE: Resume entity + ResumesService + ResumesController add karo

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./user.entity";
import { Resume } from "./resume.entity"; // ← NEW
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { ResumesController } from "./resumes.controller"; // ← NEW
import { ResumesService } from "./resumes.service"; // ← NEW

@Module({
  imports: [TypeOrmModule.forFeature([User, Resume])], // ← Resume add karo
  controllers: [UsersController, ResumesController], // ← ResumesController add karo
  providers: [UsersService, ResumesService], // ← ResumesService add karo
  exports: [UsersService, ResumesService], // ← ResumesService export karo
})
export class UsersModule {}
