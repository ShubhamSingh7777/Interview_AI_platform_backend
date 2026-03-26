// backend/src/users/user.entity.ts
// CHANGE: resumes relation add karo

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { Application } from "../applications/application.entity";
import { Resume } from "./resume.entity"; // ← NEW IMPORT

export enum UserRole {
  USER = "user",
  ADMIN = "admin",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ default: "" })
  password: string;

  @Column({ nullable: true, default: "" })
  fullName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @Column({ type: "enum", enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Column({ nullable: true })
  resumePath: string; // legacy — keep for backward compat

  @OneToMany(() => Application, (app) => app.user)
  applications: Application[];

  @OneToMany(() => Resume, (resume) => resume.user) // ← NEW
  resumes: Resume[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
