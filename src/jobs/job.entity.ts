import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { Application } from "../applications/application.entity";

export enum JobStatus {
  ACTIVE = "active",
  CLOSED = "closed",
  DRAFT = "draft",
}

@Entity("jobs")
export class Job {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ default: "" })
  title: string;

  @Column({ nullable: true, default: "" })
  department: string;

  @Column({ nullable: true, default: "" })
  location: string;

  @Column({ type: "text", nullable: true, default: "" })
  description: string;

  @Column({ type: "text", nullable: true, default: "" })
  requirements: string;

  @Column({ nullable: true })
  salary: string; // e.g., "5-8 LPA"

  @Column({ nullable: true })
  experience: string; // e.g., "2-4 years"

  @Column({ nullable: true })
  jobType: string; // Full-time, Part-time, Contract

  @Column({ type: "enum", enum: JobStatus, default: JobStatus.ACTIVE })
  status: JobStatus;

  // GD (Group Discussion) document uploaded by admin
  // This will be linked to applications for AI processing
  @Column({ nullable: true })
  gdDocumentPath: string; // Path to GD document

  @Column({ nullable: true })
  gdDocumentName: string;

  @Column({ nullable: true })
  lastDateToApply: Date;

  @Column({ default: 0 })
  totalApplications: number;

  @OneToMany(() => Application, (app) => app.job)
  applications: Application[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
