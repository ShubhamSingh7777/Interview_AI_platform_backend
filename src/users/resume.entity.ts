// backend/src/users/resume.entity.ts
// NEW FILE — TypeORM entity for multi-resume feature

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./user.entity";

@Entity("resumes")
export class Resume {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.resumes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  originalName: string; // user ko dikhne wala naam

  @Column()
  fileName: string; // disk pe saved naam

  @Column()
  resumePath: string; // full path

  @Column({ nullable: true })
  size: number;

  @Column({ default: false })
  isDefault: boolean; // apply karte waqt pre-selected

  @CreateDateColumn()
  uploadedAt: Date;
}
