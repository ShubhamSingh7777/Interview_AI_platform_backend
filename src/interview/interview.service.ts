import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

import {
  InterviewSession,
  InterviewStatus,
  InterviewMessage,
} from "./interview-session.entity";
import {
  Application,
  ApplicationStatus,
} from "../applications/application.entity";
import { User } from "../users/user.entity";
import { Job } from "../jobs/job.entity";
import {
  StartInterviewDto,
  SubmitAnswerDto,
  InterviewCompleteCallbackDto,
} from "./interview.dto";

@Injectable()
export class InterviewService {
  private PYTHON_AI = process.env.PYTHON_AI_SERVICE || "http://localhost:8000";
  private CALLBACK_SECRET = process.env.PYTHON_CALLBACK_SECRET || "secret";

  constructor(
    @InjectRepository(InterviewSession)
    private sessionRepo: Repository<InterviewSession>,
    @InjectRepository(Application) private appRepo: Repository<Application>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Job) private jobRepo: Repository<Job>,
  ) {}

  // ─────────────────────────────────────────────────────────────
  // START INTERVIEW
  // ─────────────────────────────────────────────────────────────

  async startInterview(userId: string, dto: StartInterviewDto) {
    // 1. Validate application belongs to user
    const app = await this.appRepo.findOne({
      where: { id: dto.applicationId, userId },
      relations: ["job"],
    });
    if (!app) throw new NotFoundException("Application not found");
    if (app.interviewAttempted)
      throw new BadRequestException("Interview already completed");
    if (app.status !== ApplicationStatus.INTERVIEW_SCHEDULED) {
      throw new BadRequestException(
        "Interview not scheduled for this application",
      );
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });

    // 2. Create DB session (before calling Python — so we have a record)
    const session = this.sessionRepo.create({
      id: uuidv4(),
      applicationId: dto.applicationId,
      userId,
      jobId: dto.jobId,
      status: InterviewStatus.STARTED,
      messages: [],
    });
    await this.sessionRepo.save(session);

    // 3. Call Python agent
    let pythonResp: any;
    try {
      const { data } = await axios.post(
        `${this.PYTHON_AI}/api/interview/start`,
        {
          applicationId: dto.applicationId,
          userId,
          jobId: dto.jobId,
        },
      );
      pythonResp = data;
      console.log("Python AI response received for interview start", {
        applicationId: dto.applicationId,
        jobId: dto.jobId,
      });
    } catch (err) {
      // Mark session as failed if Python is unreachable
      await this.sessionRepo.update(session.id, {
        status: InterviewStatus.FAILED,
      });
      throw new BadRequestException(
        "AI service unavailable. Please try again later.",
      );
    }

    // 4. Save Python session ID + first AI message to DB
    const firstMsg: InterviewMessage = {
      id: uuidv4(),
      role: "ai",
      text: pythonResp.firstQuestion,
      category: pythonResp.category,
      timestamp: new Date().toISOString(),
    };

    await this.sessionRepo.update(session.id, {
      pythonSessionId: pythonResp.sessionId,
      status: InterviewStatus.IN_PROGRESS,
      messages: [firstMsg],
    });

    // 5. Return to frontend — use NestJS session ID (not Python's)
    return {
      sessionId: session.id, // ← NestJS UUID (used for all subsequent calls)
      candidateName: pythonResp.candidateName,
      jobTitle: pythonResp.jobTitle,
      totalQuestions: pythonResp.totalQuestions,
      firstQuestion: pythonResp.firstQuestion,
      category: pythonResp.category,
      message: pythonResp.message,
    };
  }

  // ─────────────────────────────────────────────────────────────
  // SUBMIT ANSWER
  // ─────────────────────────────────────────────────────────────

  async submitAnswer(userId: string, dto: SubmitAnswerDto) {
    // 1. Load NestJS session

    console.log(userId, "userIduserIduserId");
    const session = await this.sessionRepo.findOne({
      where: { id: dto.sessionId, userId },
    });

    console.log(session, "sessionsessionsessionsession");
    if (!session) throw new NotFoundException("Interview session not found");
    if (session.status === InterviewStatus.COMPLETED) {
      throw new BadRequestException("Interview already completed");
    }
    if (session.status === InterviewStatus.FAILED) {
      throw new BadRequestException(
        "Interview session failed. Cannot continue.",
      );
    }

    // 2. Save user message to DB first
    const userMsg: InterviewMessage = {
      id: uuidv4(),
      role: "user",
      text: dto.answer,
      timestamp: new Date().toISOString(),
    };
    const updatedMessages = [...session.messages, userMsg];
    console.log(updatedMessages, "updatedMessagesupdatedMessages");
    await this.sessionRepo.update(session.id, { messages: updatedMessages });

    // 3. Forward to Python using Python's session ID
    let pythonResp: any;
    try {
      const { data } = await axios.post(
        `${this.PYTHON_AI}/api/interview/answer`,
        {
          sessionId: session.pythonSessionId,
          answer: dto.answer,
        },
      );
      pythonResp = data;
    } catch (err) {
      throw new BadRequestException("AI service error. Please try again.");
    }

    // 4. Save AI response to DB (with all internal fields for admin)
    const aiMsg: InterviewMessage = {
      id: uuidv4(),
      role: "ai",
      text: pythonResp.isComplete
        ? "Thank you for completing the interview. Generating your report..."
        : pythonResp.nextQuestion,
      category: pythonResp.nextCategory,
      turnNo: pythonResp.turnNo,
      // Admin-only fields stored in DB but not sent to candidate frontend
      score: pythonResp.score,
      feedback: pythonResp.feedback,
      strengths: pythonResp.strengths,
      gaps: pythonResp.gaps,
      decision: pythonResp.decision,
      timestamp: new Date().toISOString(),
    };

    const allMessages = [...updatedMessages, aiMsg];

    if (pythonResp.isComplete) {
      // 5a. Interview complete — save full results
      await this.sessionRepo.update(session.id, {
        status: InterviewStatus.COMPLETED,
        messages: allMessages,
        finalScore: pythonResp.finalScore,
        recommendation: pythonResp.recommendation,
        report: pythonResp.report,
        strongAreas: pythonResp.strongAreas || [],
        weakAreas: pythonResp.weakAreas || [],
        categoryScores: pythonResp.categoryScores || {},
        completedAt: new Date(),
      });

      // 6. Mark application as interview attempted
      await this.appRepo.update(session.applicationId, {
        interviewAttempted: true,
      });
    } else {
      // 5b. Still in progress — just update messages
      await this.sessionRepo.update(session.id, {
        messages: allMessages,
        totalTurns: allMessages.filter((m) => m.role === "user").length,
      });
    }

    // 7. Return to frontend — strip admin-only fields
    return {
      isComplete: pythonResp.isComplete,
      weakAreas: pythonResp.weakAreas || [],
      strongAreas: pythonResp.strongAreas || [],
      nextQuestion: pythonResp.nextQuestion,
      nextCategory: pythonResp.nextCategory,
      turnNo: pythonResp.turnNo,
      progress: pythonResp.progress,
      // Final report fields
      finalScore: pythonResp.finalScore,
      recommendation: pythonResp.recommendation,
      report: pythonResp.report,
      categoryScores: pythonResp.categoryScores,
      transcript: pythonResp.isComplete ? pythonResp.transcript : undefined,
    };
    // NOTE: score, feedback, strengths, gaps, decision — NOT returned to candidate
  }

  // ─────────────────────────────────────────────────────────────
  // PYTHON CALLBACK (interview complete — Python notifies NestJS)
  // ─────────────────────────────────────────────────────────────

  async handlePythonCallback(dto: InterviewCompleteCallbackDto) {
    if (dto.secret !== this.CALLBACK_SECRET) {
      throw new ForbiddenException("Invalid callback secret");
    }

    // Find session by pythonSessionId
    const session = await this.sessionRepo.findOne({
      where: { pythonSessionId: dto.pythonSessionId },
    });
    if (!session)
      throw new NotFoundException("Session not found for Python session ID");

    // Update session with final results
    await this.sessionRepo.update(session.id, {
      status: InterviewStatus.COMPLETED,
      finalScore: dto.finalScore,
      recommendation: dto.recommendation,
      report: dto.report,
      strongAreas: dto.strongAreas,
      weakAreas: dto.weakAreas,
      categoryScores: dto.categoryScores,
      totalTurns: dto.totalTurns,
      totalFollowUps: dto.totalFollowUps,
      completedAt: new Date(),
    });

    // Update application status in DB
    const statusMap: Record<string, ApplicationStatus> = {
      selected: ApplicationStatus.SELECTED,
      rejected: ApplicationStatus.REJECTED,
      on_hold: ApplicationStatus.SHORTLISTED,
    };

    await this.appRepo.update(session.applicationId, {
      status: statusMap[dto.recommendation] || ApplicationStatus.SHORTLISTED,
      aiScore: dto.finalScore,
      aiEvaluationSummary: dto.report,
      notes: dto.notes,
      interviewAttempted: true,
    });

    return { success: true, sessionId: session.id };
  }

  // ─────────────────────────────────────────────────────────────
  // GET SESSION (Admin — full transcript with scores)
  // ─────────────────────────────────────────────────────────────

  async getSessionForAdmin(sessionId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: ["user", "job", "application"],
    });
    if (!session) throw new NotFoundException("Session not found");
    return session; // includes all messages with score/feedback
  }

  // ─────────────────────────────────────────────────────────────
  // GET SESSION (Candidate — filtered, no scores)
  // ─────────────────────────────────────────────────────────────

  async getSessionForUser(sessionId: string, userId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId, userId },
    });
    if (!session) throw new NotFoundException("Session not found");

    // Strip admin-only fields from messages
    return {
      ...session,
      messages: session.messages.map(
        ({ score, feedback, strengths, gaps, decision, ...safe }) => safe,
      ),
    };
  }

  // ─────────────────────────────────────────────────────────────
  // GET ALL SESSIONS FOR AN APPLICATION (Admin)
  // ─────────────────────────────────────────────────────────────

  async getSessionsByApplication(applicationId: string) {
    return this.sessionRepo.find({
      where: { applicationId },
      order: { startedAt: "DESC" },
    });
  }
}
