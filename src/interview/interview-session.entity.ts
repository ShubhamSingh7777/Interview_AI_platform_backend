import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Application } from "../applications/application.entity";
import { User } from "../users/user.entity";
import { Job } from "../jobs/job.entity";

export enum InterviewStatus {
  STARTED = "started",
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
  FAILED = "failed",
}

@Entity("interview_sessions")
export class InterviewSession {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  // ── Links ──────────────────────────────────────────────────
  @Column({ name: "application_id" })
  applicationId: string;

  @Column({ name: "user_id" })
  userId: string;

  @Column({ name: "job_id" })
  jobId: string;

  // ── Python session ID (in-memory key on Python side) ──────
  @Column({ name: "python_session_id", nullable: true })
  pythonSessionId: string;

  // ── Status ─────────────────────────────────────────────────
  @Column({
    type: "enum",
    enum: InterviewStatus,
    default: InterviewStatus.STARTED,
  })
  status: InterviewStatus;

  // ── Conversation (full Q&A transcript) ────────────────────
  // Stored as JSONB array: [{ role, text, category, turnNo, score, feedback }]
  @Column({ type: "jsonb", default: [] })
  messages: InterviewMessage[];

  // ── Final Results ──────────────────────────────────────────
  @Column({ name: "final_score", type: "float", nullable: true })
  finalScore: number;

  @Column({ nullable: true })
  recommendation: string; // selected | on_hold | rejected

  @Column({ type: "text", nullable: true })
  report: string;

  @Column({ name: "strong_areas", type: "jsonb", default: [] })
  strongAreas: string[];

  @Column({ name: "weak_areas", type: "jsonb", default: [] })
  weakAreas: string[];

  @Column({ name: "category_scores", type: "jsonb", default: {} })
  categoryScores: Record<string, number>;

  // ── Meta ───────────────────────────────────────────────────
  @Column({ name: "total_turns", default: 0 })
  totalTurns: number;

  @Column({ name: "total_follow_ups", default: 0 })
  totalFollowUps: number;

  @CreateDateColumn({ name: "started_at" })
  startedAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "completed_at", nullable: true })
  completedAt: Date;

  // ── Relations ──────────────────────────────────────────────
  @ManyToOne(() => Application)
  @JoinColumn({ name: "application_id" })
  application: Application;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => Job)
  @JoinColumn({ name: "job_id" })
  job: Job;
}

// ── Message shape stored in JSONB ──────────────────────────────
export interface InterviewMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  category?: string;
  turnNo?: number;
  // Admin-only fields (not shown to candidate)
  score?: number;
  feedback?: string;
  strengths?: string[];
  gaps?: string[];
  decision?: string;
  timestamp: string; // ISO string
}
