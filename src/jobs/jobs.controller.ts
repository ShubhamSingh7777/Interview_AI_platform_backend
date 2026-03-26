import {
  Controller, Get, Post, Put, Delete, Param, Body,
  UseGuards, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common/guards';
import { UserRole } from '../users/user.entity';

@ApiTags('Jobs')
@Controller('api/jobs')
export class JobsController {
  constructor(private jobsService: JobsService) {}

  // PUBLIC ROUTES (No auth needed)
  @Get()
  @ApiOperation({ summary: 'Get all active job vacancies (public)' })
  getActiveJobs() {
    return this.jobsService.getActiveJobs();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job details by ID (public)' })
  getJobById(@Param('id') id: string) {
    return this.jobsService.getJobById(id);
  }

  // ADMIN ROUTES
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Get all jobs' })
  getAllJobs() {
    return this.jobsService.getAllJobsAdmin();
  }

  @Post('admin/create')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Create new job vacancy' })
  createJob(@Body() body: any) {
    return this.jobsService.createJob(body);
  }

  @Put('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Update job' })
  updateJob(@Param('id') id: string, @Body() body: any) {
    return this.jobsService.updateJob(id, body);
  }

  @Post('admin/:id/upload-gd')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('gd', {
      storage: diskStorage({
        destination: './uploads/gd-documents',
        filename: (req, file, cb) => {
          const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `gd-${req.params.id}-${unique}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        // Only allow PDF, DOC, DOCX
        const allowed = ['.pdf', '.doc', '.docx'];
        if (allowed.includes(extname(file.originalname).toLowerCase())) {
          cb(null, true);
        } else {
          cb(new Error('Only PDF and Word documents allowed'), false);
        }
      },
    }),
  )
  @ApiOperation({ summary: 'Admin: Upload GD document for job' })
  uploadGd(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.jobsService.uploadGdDocument(id, file.path, file.originalname);
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  deleteJob(@Param('id') id: string) {
    return this.jobsService.deleteJob(id);
  }
}
