import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { JobsModule } from "./jobs/jobs.module";
import { ApplicationsModule } from "./applications/applications.module";
import { AdminModule } from "./admin/admin.module";
import { InterviewModule } from "./interview/interview.module";
import { NotificationsModule } from "./Notification/notifications.module";

@Module({
  imports: [
    // Load env variables globally
    ConfigModule.forRoot({ isGlobal: true }),

    // PostgreSQL connection via TypeORM
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: "postgres",
        host: config.get("DB_HOST", "localhost"),
        port: config.get<number>("DB_PORT", 5432),
        username: config.get("DB_USER", "postgres"),
        password: config.get("DB_PASS", "postgres"),
        database: config.get("DB_NAME", "aiinterview"),
        autoLoadEntities: true,
        synchronize: config.get("NODE_ENV") !== "production", // Auto-sync in dev
        logging: config.get("NODE_ENV") === "development",
      }),
      inject: [ConfigService],
    }),

    AuthModule,
    UsersModule,
    JobsModule,
    ApplicationsModule,
    NotificationsModule,
    InterviewModule,
    AdminModule,
  ],
})
export class AppModule {}
