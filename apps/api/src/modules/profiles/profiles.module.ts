import { Module } from "@nestjs/common";
import { ProfilesService } from "./profiles.service.js";
import { ProfilesController } from "./profiles.controller.js";
import { PaymentsModule } from "../payments/payments.module.js";

@Module({
  imports: [PaymentsModule],
  controllers: [ProfilesController],
  providers: [ProfilesService],
  exports: [ProfilesService],
})
export class ProfilesModule {}
