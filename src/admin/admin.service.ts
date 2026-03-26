import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Job, JobStatus } from '../jobs/job.entity';
import { Application, ApplicationStatus } from '../applications/application.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Job) private jobRepo: Repository<Job>,
    @InjectRepository(Application) private appRepo: Repository<Application>,
  ) {}

  async getDashboardStats() {
    const [totalUsers, totalJobs, activeJobs, totalApplications] = await Promise.all([
      this.userRepo.count(),
      this.jobRepo.count(),
      this.jobRepo.count({ where: { status: JobStatus.ACTIVE } }),
      this.appRepo.count(),
    ]);

    const statusCounts = await this.appRepo
      .createQueryBuilder('app')
      .select('app.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('app.status')
      .getRawMany();

    return {
      totalUsers,
      totalJobs,
      activeJobs,
      totalApplications,
      applicationsByStatus: statusCounts,
    };
  }
}
