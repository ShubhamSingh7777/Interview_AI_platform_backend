import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from "typeorm";
import { Application } from "../applications/application.entity";

@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  userId: string;

  @Column()
  title: string;

  @Column()
  message: string;

  @Column({ default: "info" })
  type: string;

  // FIX: FK with CASCADE — application delete hone pe notification auto-delete
  @Column({ nullable: true })
  applicationId: string;

  @ManyToOne(() => Application, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "applicationId" })
  application: Application;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
