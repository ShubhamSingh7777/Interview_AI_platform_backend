import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { ApplicationsService } from "./applications.service";
import { ApplicationStatus } from "./application.entity";
import {
  JwtAuthGuard,
  RolesGuard,
  Roles,
  CurrentUser,
  Public,
} from "../common/guards";
import { UserRole } from "../users/user.entity";

@ApiTags("Applications")
@Controller("api/applications")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ApplicationsController {
  constructor(private appService: ApplicationsService) {}

  @Post("apply/:jobId")
  @ApiOperation({ summary: "User: Apply for a job vacancy" })
  apply(
    @CurrentUser() user: any,
    @Param("jobId") jobId: string,
    @Body("resumeId") resumeId: string,
  ) {
    if (!resumeId) throw new BadRequestException("resumeId is required");
    return this.appService.applyForJob(user.id, jobId, resumeId);
  }

  @Get("my")
  getMyApplications(@CurrentUser() user: any) {
    return this.appService.getMyApplications(user.id);
  }

  @Get(":id")
  getById(@Param("id") id: string, @CurrentUser() user: any) {
    return this.appService.getById(id, user.id);
  }

  @Patch(":id/interview-done")
  markInterviewDone(@Param("id") id: string) {
    return this.appService.markInterviewDone(id);
  }

  @Get("admin/all")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getAllApplications() {
    return this.appService.getAllApplications();
  }

  @Get("admin/job/:jobId")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getByJob(@Param("jobId") jobId: string) {
    return this.appService.getApplicationsByJob(jobId);
  }

  @Put("admin/:id/status")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  updateStatus(
    @Param("id") id: string,
    @Body()
    body: {
      status: ApplicationStatus;
      notes?: string;
      interviewScheduledAt?: Date;
    },
  ) {
    return this.appService.updateApplicationStatus(
      id,
      body.status,
      body.notes,
      undefined,
      undefined,
      body.interviewScheduledAt,
    );
  }

  // ADMIN: Delete application + notifications
  @Delete("admin/:id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Admin: Delete application and its notifications" })
  deleteApplication(@Param("id") id: string) {
    return this.appService.adminDeleteApplication(id);
  }

  @Public()
  @Put("ai-callback/:id")
  aiCallback(
    @Param("id") id: string,
    @Body()
    body: {
      status: ApplicationStatus;
      aiScore: number;
      aiEvaluationSummary: string;
      notes: string;
      secret: string;
    },
  ) {
    if (body.secret !== process.env.PYTHON_CALLBACK_SECRET) {
      return { error: "Unauthorized" };
    }
    return this.appService.aiCallback(id, body);
  }

  @Public()
  @Get("ai-data/:id")
  getForAI(@Param("id") id: string) {
    return this.appService.getApplicationForAI(id);
  }
}
