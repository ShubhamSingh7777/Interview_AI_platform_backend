import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsOptional,
  IsNumber,
  IsArray,
  IsObject,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

// ── Start Interview ────────────────────────────────────────────

export class StartInterviewDto {
  @ApiProperty({ description: "Application ID" })
  @IsUUID()
  applicationId: string;

  @ApiProperty({ description: "Job ID" })
  @IsUUID()
  jobId: string;
}

export class StartInterviewResponseDto {
  @ApiProperty() sessionId: string; // NestJS DB session ID
  @ApiProperty() candidateName: string;
  @ApiProperty() jobTitle: string;
  @ApiProperty() totalQuestions: number;
  @ApiProperty() firstQuestion: string;
  @ApiProperty() category: string;
  @ApiProperty() message: string;
}

// ── Submit Answer ──────────────────────────────────────────────

export class SubmitAnswerDto {
  @ApiProperty({ description: "NestJS session ID (from start response)" })
  @IsUUID()
  sessionId: string;

  @ApiProperty({ description: "Candidate answer text" })
  @IsString()
  @IsNotEmpty()
  answer: string;
}

export class SubmitAnswerResponseDto {
  // Interview state
  @ApiProperty() isComplete: boolean;
  @ApiProperty() weakAreas: string[];
  @ApiProperty() strongAreas: string[];

  // Next question (when not complete)
  @ApiPropertyOptional() nextQuestion?: string;
  @ApiPropertyOptional() nextCategory?: string;
  @ApiPropertyOptional() turnNo?: number;
  @ApiPropertyOptional() progress?: string;

  // Final report (when complete)
  @ApiPropertyOptional() finalScore?: number;
  @ApiPropertyOptional() recommendation?: string;
  @ApiPropertyOptional() report?: string;
  @ApiPropertyOptional() categoryScores?: Record<string, number>;
  @ApiPropertyOptional() transcript?: any[];

  // Admin-only — score/feedback stored in DB, NOT sent to frontend
  // (kept here for internal use, stripped before sending to candidate)
  score?: number;
  feedback?: string;
  strengths?: string[];
  gaps?: string[];
  decision?: string;
}

// ── Python AI Callback (interview complete) ────────────────────

export class InterviewCompleteCallbackDto {
  @ApiProperty() secret: string;
  @ApiProperty() pythonSessionId: string;
  @ApiProperty() applicationId: string;
  @ApiProperty() finalScore: number;
  @ApiProperty() recommendation: string;
  @ApiProperty() report: string;
  @ApiProperty() strongAreas: string[];
  @ApiProperty() weakAreas: string[];
  @ApiProperty() categoryScores: Record<string, number>;
  @ApiProperty() totalTurns: number;
  @ApiProperty() totalFollowUps: number;
  @ApiProperty() transcript: any[];
  @ApiProperty() notes: string;
}

// ── Admin: Session detail ──────────────────────────────────────

export class InterviewSessionDetailDto {
  id: string;
  applicationId: string;
  userId: string;
  jobId: string;
  status: string;
  finalScore: number;
  recommendation: string;
  report: string;
  strongAreas: string[];
  weakAreas: string[];
  categoryScores: Record<string, number>;
  totalTurns: number;
  totalFollowUps: number;
  messages: any[]; // full transcript with scores (admin only)
  startedAt: Date;
  completedAt: Date;
}
