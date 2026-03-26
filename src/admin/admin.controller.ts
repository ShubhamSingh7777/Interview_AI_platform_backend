import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common/guards';
import { UserRole } from '../users/user.entity';

@ApiTags('Admin')
@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private adminService: AdminService) {}
  @Get('dashboard')
  @ApiOperation({ summary: 'Admin: Dashboard statistics' })
  getDashboard() {
    return this.adminService.getDashboardStats();
  }
}
