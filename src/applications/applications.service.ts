import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Application, ApplicationStatus } from "./application.entity";
import { Job, JobStatus } from "../jobs/job.entity";
import { User } from "../users/user.entity";
import axios from "axios";
import { ResumesService } from "src/users/resumes.service";
import { NotificationsService } from "../Notification/Notifications.service";

// Status change hone pe kaun sa notification dikhao
const NOTIF_MAP: Record<
  string,
  { title: string; message: (job: string) => string; type: string }
> = {
  shortlisted: {
    title: "Application Shortlisted! 🎉",
    message: (job) => `Your application for ${job} has been shortlisted.`,
    type: "success",
  },
  interview_scheduled: {
    title: "Interview Ready! 🎯",
    message: (job) => `Your AI interview for ${job} is ready. Click to begin.`,
    type: "info",
  },
  selected: {
    title: "Congratulations! 🎊",
    message: (job) => `You have been selected for ${job}!`,
    type: "success",
  },
  rejected: {
    title: "Application Update",
    message: (job) => `Your application for ${job} has been reviewed.`,
    type: "warning",
  },
};

@Injectable()
export class ApplicationsService {
  private PYTHON_AI_SERVICE = "http://localhost:8000";

  constructor(
    @InjectRepository(Application) private appRepo: Repository<Application>,
    @InjectRepository(Job) private jobRepo: Repository<Job>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private resumesService: ResumesService,
    private notificationsService: NotificationsService,
  ) {}

  async applyForJob(userId: string, jobId: string, resumeId: string) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job || job.status !== JobStatus.ACTIVE)
      throw new NotFoundException("Job not found or no longer active");

    const user = await this.userRepo.findOne({ where: { id: userId } });

    const existing = await this.appRepo.findOne({ where: { userId, jobId } });
    if (existing) throw new ConflictException("Already applied for this job");

    const resume = await this.resumesService.getResumeById(userId, resumeId);

    const application = this.appRepo.create({
      userId,
      jobId,
      resumePathSnapshot: resume.resumePath,
      status: ApplicationStatus.PROCESSING,
    });

    await this.appRepo.save(application);
    await this.jobRepo.increment({ id: jobId }, "totalApplications", 1);

    try {
      await axios.post(`${this.PYTHON_AI_SERVICE}/api/screen-application`, {
        applicationId: application.id,
        userId,
        jobId,
        userDetails: {
          name: user.fullName,
          email: user.email,
          phone: user.phone,
        },
        resumePath: resume.resumePath,
        jobDetails: {
          title: job.title,
          description: job.description,
          requirements: job.requirements,
        },
        gdDocumentPath: job.gdDocumentPath,
      });
    } catch (err) {
      console.log("[Python AI] Error:", err.message);
    }

    return application;
  }

  async getMyApplications(userId: string) {
    return this.appRepo.find({
      where: { userId },
      order: { appliedAt: "DESC" },
      relations: ["job"],
    });
  }

  async getById(id: string, userId: string) {
    const app = await this.appRepo.findOne({
      where: { id, userId },
      relations: ["job"],
    });
    if (!app) throw new NotFoundException("Application not found");
    return app;
  }

  async markInterviewDone(id: string) {
    const app = await this.appRepo.findOne({ where: { id } });
    if (!app) throw new NotFoundException("Application not found");

    // Already attempted → check 30 day lock
    if (app.interviewAttempted && app.interviewAttemptedAt) {
      const daysSince =
        (Date.now() - new Date(app.interviewAttemptedAt).getTime()) /
        (1000 * 60 * 60 * 24);
      if (daysSince < 30) {
        const daysLeft = Math.ceil(30 - daysSince);
        throw new BadRequestException(
          `Interview already completed. You can retake after ${daysLeft} day(s).`,
        );
      }
    }

    // Mark done with timestamp
    await this.appRepo.update(id, {
      interviewAttempted: true,
      interviewAttemptedAt: new Date(),
    });
    return { success: true };
  }

  async getApplicationsByJob(jobId: string) {
    return this.appRepo.find({
      where: { jobId },
      order: { appliedAt: "DESC" },
      relations: ["user"],
    });
  }

  async getAllApplications() {
    return this.appRepo.find({
      order: { appliedAt: "DESC" },
      relations: ["user", "job"],
    });
  }

  async updateApplicationStatus(
    appId: string,
    status: ApplicationStatus,
    notes?: string,
    aiScore?: number,
    aiEvaluationSummary?: string,
    interviewScheduledAt?: Date,
  ) {
    const app = await this.appRepo.findOne({
      where: { id: appId },
      relations: ["job"],
    });
    if (!app) throw new NotFoundException("Application not found");

    const prevStatus = app.status;

    await this.appRepo.update(appId, {
      status,
      notes,
      aiScore,
      aiEvaluationSummary,
      interviewScheduledAt,
    });

    // ── Notification: sirf jab status change ho ─────────────────
    if (status !== prevStatus && NOTIF_MAP[status]) {
      const jobTitle = app.job?.title || "the position";
      await this.notificationsService
        .create({
          userId: app.userId,
          title: NOTIF_MAP[status].title,
          message: NOTIF_MAP[status].message(jobTitle),
          type: NOTIF_MAP[status].type,
          applicationId: appId,
        })
        .catch(() => {}); // silent fail
    }

    // ── Interview scheduling ─────────────────────────────────────
    if (status === ApplicationStatus.INTERVIEW_SCHEDULED) {
      try {
        const fullApp = await this.appRepo.findOne({
          where: { id: appId },
          relations: ["user", "job"],
        });
        await axios.post(`${this.PYTHON_AI_SERVICE}/api/schedule-interview`, {
          applicationId: appId,
          userId: fullApp.userId,
          jobId: fullApp.jobId,
          scheduledAt: interviewScheduledAt,
          userEmail: fullApp.user.email,
          jobTitle: fullApp.job.title,
          resumePath: fullApp.resumePathSnapshot,
          gdDocumentPath: fullApp.job.gdDocumentPath,
        });
      } catch {
        console.log("[Python AI] Could not notify interview scheduler");
      }
    }

    return this.appRepo.findOne({ where: { id: appId } });
  }

  async aiCallback(
    appId: string,
    data: {
      status: ApplicationStatus;
      aiScore: number;
      aiEvaluationSummary: string;
      notes: string;
    },
  ) {
    return this.updateApplicationStatus(
      appId,
      data.status,
      data.notes,
      data.aiScore,
      data.aiEvaluationSummary,
    );
  }

  // ── Delete application (user) + its notifications ────────────
  async deleteApplication(appId: string, userId: string): Promise<void> {
    const app = await this.appRepo.findOne({ where: { id: appId, userId } });
    if (!app) throw new NotFoundException("Application not found");
    await this.notificationsService.deleteByApplication(appId).catch(() => {});
    await this.appRepo.delete({ id: appId, userId });
  }

  // ── Admin delete application + its notifications ──────────────
  async adminDeleteApplication(appId: string): Promise<{ success: boolean }> {
    const app = await this.appRepo.findOne({ where: { id: appId } });
    if (!app) throw new NotFoundException("Application not found");
    // Notifications cascade delete karengi (FK ON DELETE CASCADE)
    // But explicit cleanup bhi karo
    await this.notificationsService.deleteByApplication(appId).catch(() => {});
    await this.appRepo.delete({ id: appId });
    return { success: true };
  }

  async getApplicationForAI(appId: string) {
    const app = await this.appRepo.findOne({
      where: { id: appId },
      relations: ["user", "job"],
    });
    if (!app) throw new NotFoundException("Application not found");
    return {
      applicationId: app.id,
      status: app.status,
      appliedAt: app.appliedAt,
      user: {
        id: app.user.id,
        name: app.user.fullName,
        email: app.user.email,
        phone: app.user.phone,
        address: app.user.address,
        resumePath: app.resumePathSnapshot,
      },
      job: {
        id: app.job.id,
        title: app.job.title,
        department: app.job.department,
        description: app.job.description,
        requirements: app.job.requirements,
        gdDocumentPath: app.job.gdDocumentPath,
        gdDocumentName: app.job.gdDocumentName,
      },
    };
  }
}
