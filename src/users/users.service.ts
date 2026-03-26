import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const { password, ...rest } = user;
    return rest;
  }

  async updateProfile(userId: string, data: Partial<User>) {
    await this.userRepo.update(userId, data);
    return this.getProfile(userId);
  }

  async uploadResume(userId: string, filePath: string) {
    console.log('data is coming', userId , filePath)
    await this.userRepo.update(userId, { resumePath: filePath });
    return { message: 'Resume uploaded successfully', resumePath: filePath };

    /**
     * 🐍 PYTHON AI INTEGRATION POINT - Resume Pre-processing:
     * 
     * Optionally, trigger Python to pre-parse the resume on upload:
     * Extract: name, skills, experience, education, certifications
     * Store as structured data for faster AI screening later.
     * 
     * Call: POST http://python-service/api/parse-resume
     * Body: { userId, resumePath }
     */
  }

  // Admin: Get all users
  async getAllUsers() {
    return this.userRepo.find({
      select: ['id', 'fullName', 'email', 'phone', 'role', 'resumePath', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
  }
}
