import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Job, JobStatus } from "./job.entity";
import axios from "axios";

const PYTHON_URL = process.env.PYTHON_URL || "http://localhost:8000";

@Injectable()
export class JobsService {
  constructor(@InjectRepository(Job) private jobRepo: Repository<Job>) {}

  async getActiveJobs() {
    return this.jobRepo.find({
      where: { status: JobStatus.ACTIVE },
      order: { createdAt: "DESC" },
      select: [
        "id",
        "title",
        "department",
        "location",
        "salary",
        "experience",
        "jobType",
        "lastDateToApply",
        "createdAt",
        "totalApplications",
      ],
    });
  }

  async getJobById(id: string) {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) throw new NotFoundException("Job not found");
    const { gdDocumentPath, ...jobData } = job;
    return jobData;
  }

  async getAllJobsAdmin() {
    return this.jobRepo.find({ order: { createdAt: "DESC" } });
  }

  async createJob(data: Partial<Job>) {
    if (!data.lastDateToApply || data.lastDateToApply === ("" as any)) {
      data.lastDateToApply = null;
    }
    const job = this.jobRepo.create(data);
    const saved = await this.jobRepo.save(job);
    console.log("create to hua");
    // ✅ Job ko Milvus mein store karo (Python call)
    try {
      await axios.post(`${PYTHON_URL}/api/store-job`, {
        jobId: saved.id,
        title: saved.title,
        description: saved.description || "",
        requirements: saved.requirements || "",
      });
      console.log(`✅ Job stored in Milvus: ${saved.id}`);
    } catch (err) {
      console.error("⚠️ Milvus job store failed (non-critical):", err.message);
    }

    return saved;
  }

  async updateJob(id: string, data: Partial<Job>) {
    if (!data.lastDateToApply || data.lastDateToApply === ("" as any)) {
      data.lastDateToApply = null;
    }
    await this.jobRepo.update(id, data);

    // ✅ Updated job bhi Milvus mein update karo
    try {
      const job = await this.jobRepo.findOne({ where: { id } });
      await axios.post(`${PYTHON_URL}/api/store-job`, {
        jobId: id,
        title: job.title,
        description: job.description || "",
        requirements: job.requirements || "",
      });
    } catch (err) {
      console.error("⚠️ Milvus job update failed (non-critical):", err.message);
    }

    return this.getJobById(id);
  }

  async uploadGdDocument(jobId: string, filePath: string, fileName: string) {
    await this.jobRepo.update(jobId, {
      gdDocumentPath: filePath,
      gdDocumentName: fileName,
    });
    console.log(filePath, "filePathfilePathfilePath");

    // ✅ FIX: Python ko GD process karne ka call karo
    try {
      await axios.post(`${PYTHON_URL}/api/process-gd`, {
        jobId: jobId,
        gdDocumentPath: filePath,
      });
      console.log(`✅ GD sent to Python for processing: ${jobId}`);
    } catch (err) {
      console.error("⚠️ Python GD process call failed:", err.message);
    }

    return { message: "GD document uploaded and processing started", jobId };
  }

  async deleteJob(id: string) {
    console.log(id, "ididididididiididdiididiidi");
    await this.jobRepo.delete(id);
    return { message: "Job deleted" };
  }
}
