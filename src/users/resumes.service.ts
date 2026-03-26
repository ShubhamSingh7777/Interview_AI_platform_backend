// backend/src/users/resumes.service.ts
// NEW FILE — Multi-resume CRUD service

import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Resume } from "./resume.entity";
import * as fs from "fs";

const MAX_RESUMES = 5;

@Injectable()
export class ResumesService {
  constructor(
    @InjectRepository(Resume)
    private resumeRepo: Repository<Resume>,
  ) {}

  // GET /api/users/resumes
  async getResumes(userId: string) {
    return this.resumeRepo.find({
      where: { userId },
      order: { isDefault: "DESC", uploadedAt: "DESC" },
    });
  }

  // POST /api/users/resumes
  async uploadResume(userId: string, file: Express.Multer.File) {
    const count = await this.resumeRepo.count({ where: { userId } });

    if (count >= MAX_RESUMES) {
      // disk pe file aa gayi — delete karo
      if (file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
      throw new BadRequestException(
        `Maximum ${MAX_RESUMES} resumes allowed. Delete one first.`,
      );
    }

    // Pehla resume → auto default
    const isFirst = count === 0;

    const resume = this.resumeRepo.create({
      userId,
      originalName: file.originalname,
      fileName: file.filename,
      resumePath: file.path,
      size: file.size,
      isDefault: isFirst,
    });

    return this.resumeRepo.save(resume);
  }

  // PUT /api/users/resumes/:id/default
  async setDefault(userId: string, resumeId: string) {
    const resume = await this.resumeRepo.findOne({
      where: { id: resumeId, userId },
    });
    if (!resume) throw new NotFoundException("Resume not found");

    // Sab ka isDefault = false karo
    await this.resumeRepo.update({ userId }, { isDefault: false });
    // Selected ko true karo
    await this.resumeRepo.update({ id: resumeId }, { isDefault: true });

    return { message: "Default resume updated", resumeId };
  }

  // DELETE /api/users/resumes/:id
  async deleteResume(userId: string, resumeId: string) {
    const resume = await this.resumeRepo.findOne({
      where: { id: resumeId, userId },
    });
    if (!resume) throw new NotFoundException("Resume not found");

    // Disk se file delete karo
    try {
      if (resume.resumePath && fs.existsSync(resume.resumePath)) {
        fs.unlinkSync(resume.resumePath);
      }
    } catch (e) {
      console.warn("File delete failed:", e.message);
    }

    await this.resumeRepo.delete({ id: resumeId });

    // Agar deleted wala default tha → next wale ko default banao
    if (resume.isDefault) {
      const next = await this.resumeRepo.findOne({
        where: { userId },
        order: { uploadedAt: "DESC" },
      });
      if (next)
        await this.resumeRepo.update({ id: next.id }, { isDefault: true });
    }

    return { message: "Resume deleted" };
  }

  // ApplicationsService use karta hai — resumeId verify + path lao
  async getResumeById(userId: string, resumeId: string) {
    const resume = await this.resumeRepo.findOne({
      where: { id: resumeId, userId },
    });
    if (!resume) throw new BadRequestException("Invalid resume selected");
    return resume;
  }
}
