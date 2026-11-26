import { Module } from "@nestjs/common";
import { MatchesService } from "./matches.service.js";
import { MatchesController } from "./matches.controller.js";
import { ChatModule } from "../chat/chat.module.js";
import { PaymentsModule } from "../payments/payments.module.js";

@Module({
  imports: [ChatModule, PaymentsModule],
  controllers: [MatchesController],
  providers: [MatchesService],
  exports: [MatchesService],
})
export class MatchesModule {}
