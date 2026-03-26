import { Controller, Post, Get, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";

import { InterviewService } from "./interview.service";
import {
  StartInterviewDto,
  SubmitAnswerDto,
  InterviewCompleteCallbackDto,
} from "./interview.dto";
import {
  JwtAuthGuard,
  RolesGuard,
  Roles,
  CurrentUser,
  Public,
} from "../common/guards";
import { UserRole } from "../users/user.entity";

@ApiTags("Interview")
@Controller("api/interview")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InterviewController {
  constructor(private interviewService: InterviewService) {}

  // ── CANDIDATE ─────────────────────────────────────────────────

  /**
   * Start interview — validates application, creates DB session,
   * calls Python AI, saves first question to DB, returns sessionId
   */
  @Post("start")
  @ApiOperation({ summary: "Candidate: Start AI interview session" })
  start(@CurrentUser() user: any, @Body() dto: StartInterviewDto) {
    return this.interviewService.startInterview(user.id, dto);
  }

  /**
   * Submit answer — saves user message to DB, forwards to Python,
   * saves AI response (with scores) to DB, returns next question
   * Score/feedback NOT returned to candidate — stored in DB for admin only
   */
  @Post("answer")
  @ApiOperation({ summary: "Candidate: Submit answer to AI interview" })
  // Debug log
  answer(@CurrentUser() user: any, @Body() dto: SubmitAnswerDto) {
    console.log("Answer endpoint hit with DTO:", dto);
    console.log("User ID:", user.id);
    return this.interviewService.submitAnswer(user.id, dto);
  }

  /**
   * Get own session (messages without scores — candidate safe view)
   */
  @Get("session/:sessionId")
  @ApiOperation({ summary: "Candidate: Get own interview session (no scores)" })
  getMySession(
    @Param("sessionId") sessionId: string,
    @CurrentUser() user: any,
  ) {
    return this.interviewService.getSessionForUser(sessionId, user.id);
  }

  // ── ADMIN ──────────────────────────────────────────────────────

  /**
   * Get full session with all messages + scores (admin only)
   */
  @Get("admin/session/:sessionId")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Admin: Get full interview session with scores" })
  getSessionAdmin(@Param("sessionId") sessionId: string) {
    return this.interviewService.getSessionForAdmin(sessionId);
  }

  /**
   * Get all sessions for an application (admin only)
   */
  @Get("admin/application/:applicationId")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: "Admin: Get all interview sessions for an application",
  })
  getByApplication(@Param("applicationId") applicationId: string) {
    return this.interviewService.getSessionsByApplication(applicationId);
  }

  // ── PYTHON AI CALLBACK ─────────────────────────────────────────

  /**
   * Python calls this when interview finishes — updates DB with final results
   * Protected by PYTHON_CALLBACK_SECRET env variable
   */
  @Public()
  @Post("python-callback")
  @ApiOperation({ summary: "🐍 Python: Interview complete callback" })
  pythonCallback(@Body() dto: InterviewCompleteCallbackDto) {
    return this.interviewService.handlePythonCallback(dto);
  }
}
