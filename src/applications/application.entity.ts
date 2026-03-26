import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "../users/user.entity";
import { Job } from "../jobs/job.entity";

export enum ApplicationStatus {
  PROCESSING = "processing",
  SHORTLISTED = "shortlisted",
  INTERVIEW_SCHEDULED = "interview_scheduled",
  REJECTED = "rejected",
  SELECTED = "selected",
}

@Entity("applications")
export class Application {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User, (user) => user.applications, { eager: true })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Job, (job) => job.applications, { eager: true })
  @JoinColumn({ name: "jobId" })
  job: Job;

  @Column()
  jobId: string;

  @Column({ default: false })
  interviewAttempted: boolean;

  // ── 30-day lock: jab interview complete hua ──────────────
  @Column({ nullable: true })
  interviewAttemptedAt: Date;

  @Column({ nullable: true })
  resumePathSnapshot: string;

  @Column({
    type: "enum",
    enum: ApplicationStatus,
    default: ApplicationStatus.PROCESSING,
  })
  status: ApplicationStatus;

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ nullable: true })
  interviewScheduledAt: Date;

  @Column({ type: "float", nullable: true })
  aiScore: number;

  @Column({ type: "text", nullable: true })
  aiEvaluationSummary: string;

  @CreateDateColumn()
  appliedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
