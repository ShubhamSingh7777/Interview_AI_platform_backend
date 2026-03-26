// backend/src/users/resumes.controller.ts
// NEW FILE — Resume endpoints

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { v4 as uuidv4 } from "uuid";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { JwtAuthGuard, CurrentUser } from "../common/guards";
import { ResumesService } from "./resumes.service";

@ApiTags("Resumes")
@Controller("api/users/resumes")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ResumesController {
  constructor(private resumesService: ResumesService) {}

  // GET /api/users/resumes — all saved resumes
  @Get()
  @ApiOperation({ summary: "Get all saved resumes" })
  getResumes(@CurrentUser() user: any) {
    return this.resumesService.getResumes(user.id);
  }

  // POST /api/users/resumes — upload new resume
  @Post()
  @ApiOperation({ summary: "Upload a new resume (max 5)" })
  @UseInterceptors(
    FileInterceptor("resume", {
      storage: diskStorage({
        destination: "./uploads/resumes",
        filename: (req, file, cb) => {
          cb(
            null,
            `resume-${uuidv4()}-${Date.now()}${extname(file.originalname)}`,
          );
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowed = [".pdf", ".doc", ".docx"];
        if (allowed.includes(extname(file.originalname).toLowerCase())) {
          cb(null, true);
        } else {
          cb(new BadRequestException("Only PDF, DOC, DOCX allowed"), false);
        }
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  uploadResume(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException("No file uploaded");
    return this.resumesService.uploadResume(user.id, file);
  }

  // PUT /api/users/resumes/:id/default — set as default
  @Put(":id/default")
  @ApiOperation({ summary: "Set resume as default" })
  setDefault(@CurrentUser() user: any, @Param("id") id: string) {
    return this.resumesService.setDefault(user.id, id);
  }

  // DELETE /api/users/resumes/:id — delete resume
  @Delete(":id")
  @ApiOperation({ summary: "Delete a resume" })
  deleteResume(@CurrentUser() user: any, @Param("id") id: string) {
    return this.resumesService.deleteResume(user.id, id);
  }
}
