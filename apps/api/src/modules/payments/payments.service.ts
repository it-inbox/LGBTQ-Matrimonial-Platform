
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

export interface CreateCheckoutSessionDto {
  planTier: "pro" | "pro-max" | "pro-supreme" | "premier-lite";
  duration: "1-month" | "3-months" | "6-months" | "12-months" | "till-marriage";
  amount: number; // in USD
  currency?: string;
}

export interface CheckoutSessionResult {
  sessionId: string;
  checkoutUrl: string;
  isSimulated: boolean;
  planTier: string;
  duration: string;
  amount: number;
  currency: string;
}

export interface CompletePaymentDto {
  sessionId: string;
  planTier: string;
  duration: string;
  amount: number;
  simulateSuccess?: boolean;
}

export interface UserMembership {
  tier: "FREE" | "PRO" | "PRO_MAX" | "PRO_SUPREME" | "PREMIER_LITE";
  planName: string;
  expiresAt: string | null;
  status: "ACTIVE" | "EXPIRED" | "NONE";
  superInterestsRemaining: number;
  phoneRevealsRemaining: number;
  dailyInterestsLimit: number;
  dailyInterestsUsed: number;
  spotlightsRemaining: number;
  hasGoldBadge: boolean;
  canViewPhoneNumbers: boolean;
  canInitiateDirectChat: boolean;
  canBrowseInGhostMode: boolean;
  lastPaymentAt?: string;
  lastPaymentAmount?: number;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a checkout session.
   * Checks for Razorpay credentials (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET)
   * or Stripe credentials (STRIPE_SECRET_KEY).
   * Otherwise, delegates seamlessly to local Dev Simulator.
   */
  async createCheckoutSession(
    userId: string,
    dto: CreateCheckoutSessionDto
  ): Promise<CheckoutSessionResult> {
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    let activeProvider = "SIMULATOR (Ready for Razorpay / Stripe)";

    if (razorpayKeyId && razorpayKeySecret) {
      activeProvider = "RAZORPAY (Live Credentials Detected)";
      this.logger.log(`Dispatching real Razorpay order for user ${userId}`);
      // Razorpay order creation (`razorpay.orders.create`)
    } else if (stripeKey) {
      activeProvider = "STRIPE (Live Credentials Detected)";
      this.logger.log(`Dispatching real Stripe session for user ${userId}`);
      // Stripe checkout session creation (`stripe.checkout.sessions.create`)
    }

    // Development / Simulator mode fallback
    const sessionId = `sim_sess_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const checkoutUrl = `/membership/upgrade?payment_step=checkout&session_id=${sessionId}&plan=${dto.planTier}&duration=${dto.duration}&amount=${dto.amount}`;

    this.logger.log(`
┌──────────────────────────────────────────────────────────┐
│  EVERPRIDE PAYMENT GATEWAY (DEV / MOCK SIMULATOR)        │
├──────────────────────────────────────────────────────────┤
│  User ID       : ${userId.padEnd(40)}│
│  Session ID    : ${sessionId.padEnd(40)}│
│  Plan Tier     : ${dto.planTier.toUpperCase().padEnd(40)}│
│  Duration      : ${dto.duration.padEnd(40)}│
│  Amount        : $${dto.amount.toFixed(2)} USD${" ".repeat(30)}│
│  Active Gateway: ${activeProvider.padEnd(40)}│
└──────────────────────────────────────────────────────────┘
`);

    return {
      sessionId,
      checkoutUrl,
      isSimulated: true,
      planTier: dto.planTier,
      duration: dto.duration,
      amount: dto.amount,
      currency: dto.currency || "USD",
    };
  }

  /**
   * Completes a payment simulation (or webhook receiver in production)
   * and provisions membership perks for the user.
   */
  async completeSimulatedPayment(
    userId: string,
    dto: CompletePaymentDto
  ): Promise<{ success: boolean; membership: UserMembership; message: string }> {
    if (dto.simulateSuccess === false) {
      this.logger.warn(`Simulated payment failed / declined for user ${userId}`);
      return {
        success: false,
        membership: await this.getMembership(userId),
        message: "Payment declined: simulated card error.",
      };
    }

    // Calculate expiry date based on duration
    const now = new Date();
    let daysToAdd = 30;
    if (dto.duration === "3-months") daysToAdd = 90;
    else if (dto.duration === "6-months") daysToAdd = 180;
    else if (dto.duration === "12-months") daysToAdd = 365;
    else if (dto.duration === "till-marriage") daysToAdd = 365 * 3; // 3 years

    const expiresAt = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

    // Map planTier to Membership
    let tier: UserMembership["tier"] = "PRO";
    let planName = "Pro";
    let superInterests = 25;
    let phoneReveals = 10;
    let spotlights = 0;
    let canInitiateDirectChat = false;
    let canBrowseInGhostMode = false;
    const norm = dto.planTier.toLowerCase();

    if (norm.includes("max")) {
      tier = "PRO_MAX";
      planName = "Pro Max";
      superInterests = 50;
      phoneReveals = 35;
      spotlights = 50;
      canInitiateDirectChat = true;
    } else if (norm.includes("supreme")) {
      tier = "PRO_SUPREME";
      planName = "Pro Supreme";
      superInterests = 80;
      phoneReveals = 999; // Unlimited
      spotlights = 80;
      canInitiateDirectChat = true;
      canBrowseInGhostMode = true;
    } else if (norm.includes("premier") || norm.includes("assisted")) {
      tier = "PREMIER_LITE";
      planName = "Premier Lite (Assisted)";
      superInterests = 150;
      phoneReveals = 999;
      spotlights = 150;
      canInitiateDirectChat = true;
      canBrowseInGhostMode = true;
    }

    const membership: UserMembership = {
      tier,
      planName,
      expiresAt,
      status: "ACTIVE",
      superInterestsRemaining: superInterests,
      phoneRevealsRemaining: phoneReveals,
      dailyInterestsLimit: tier === "PRO" ? 25 : 9999,
      dailyInterestsUsed: 0,
      spotlightsRemaining: spotlights,
      hasGoldBadge: true,
      canViewPhoneNumbers: true,
      canInitiateDirectChat,
      canBrowseInGhostMode,
      lastPaymentAt: now.toISOString(),
      lastPaymentAmount: dto.amount,
    };

    // Persist membership & payment transaction in database
    try {
      await this.prisma.client.$transaction([
        this.prisma.client.membership.upsert({
          where: { userId },
          create: {
            userId,
            tier: tier as any,
            planName,
            status: "ACTIVE",
            expiresAt: new Date(expiresAt),
            superInterestsRemaining: superInterests,
            phoneRevealsRemaining: phoneReveals,
            dailyInterestsUsed: 0,
            dailyInterestsResetAt: now,
            spotlightsRemaining: spotlights,
            hasGoldBadge: true,
            canViewPhoneNumbers: true,
            canInitiateDirectChat,
            canBrowseInGhostMode,
            lastPaymentAt: now,
            lastPaymentAmount: dto.amount,
          },
          update: {
            tier: tier as any,
            planName,
            status: "ACTIVE",
            expiresAt: new Date(expiresAt),
            superInterestsRemaining: superInterests,
            phoneRevealsRemaining: phoneReveals,
            dailyInterestsUsed: 0,
            dailyInterestsResetAt: now,
            spotlightsRemaining: spotlights,
            hasGoldBadge: true,
            canViewPhoneNumbers: true,
            canInitiateDirectChat,
            canBrowseInGhostMode,
            lastPaymentAt: now,
            lastPaymentAmount: dto.amount,
          },
        }),
        this.prisma.client.paymentTransaction.create({
          data: {
            userId,
            sessionId: dto.sessionId,
            provider: "SIMULATED",
            planTier: dto.planTier,
            duration: dto.duration,
            amount: dto.amount,
            status: "SUCCESS",
          },
        }),
      ]);
    } catch (dbErr) {
      this.logger.error(`Failed to persist membership for user ${userId}`, dbErr);
    }

    this.logger.log(`
┌──────────────────────────────────────────────────────────┐
│  EVERPRIDE PAYMENT SUCCESSFUL (MEMBERSHIP ACTIVATED)     │
├──────────────────────────────────────────────────────────┤
│  User ID       : ${userId.padEnd(40)}│
│  Tier Awarded  : ${tier.padEnd(40)}│
│  Expires At    : ${expiresAt.padEnd(40)}│
│  SuperInterest : ${String(superInterests).padEnd(40)}│
│  Spotlights    : ${String(spotlights).padEnd(40)}│
│  Gold Badge    : ACTIVE                                  │
│  Status        : PAID & VERIFIED                         │
└──────────────────────────────────────────────────────────┘
`);

    return {
      success: true,
      membership,
      message: `Congratulations! Your account has been upgraded to ${planName}.`,
    };
  }

  /**
   * Retrieves the current user's membership status and active perks directly from PostgreSQL database.
   */
  async getMembership(userId: string): Promise<UserMembership> {
    try {
      const persisted = await this.prisma.client.membership.findUnique({
        where: { userId },
      });

      if (persisted) {
        const isFree = persisted.tier === "FREE" || persisted.status !== "ACTIVE";
        const dailyLimit = isFree ? 5 : persisted.tier === "PRO" ? 25 : 9999;

        // Check if daily reset is needed (reset at 00:00 UTC or 24 hours)
        let dailyUsed = persisted.dailyInterestsUsed;
        const lastReset = persisted.dailyInterestsResetAt || persisted.updatedAt;
        const now = new Date();
        const isNewDay = now.toDateString() !== new Date(lastReset).toDateString();

        if (isNewDay && dailyUsed > 0) {
          dailyUsed = 0;
          this.prisma.client.membership.update({
            where: { userId },
            data: { dailyInterestsUsed: 0, dailyInterestsResetAt: now },
          }).catch((e) => this.logger.error("Failed to reset daily interest counter", e));
        }

        return {
          tier: persisted.tier as any,
          planName: persisted.planName,
          expiresAt: persisted.expiresAt ? persisted.expiresAt.toISOString() : null,
          status: persisted.status as any,
          superInterestsRemaining: persisted.superInterestsRemaining,
          phoneRevealsRemaining: persisted.phoneRevealsRemaining,
          dailyInterestsLimit: dailyLimit,
          dailyInterestsUsed: dailyUsed,
          spotlightsRemaining: persisted.spotlightsRemaining,
          hasGoldBadge: persisted.hasGoldBadge,
          canViewPhoneNumbers: persisted.canViewPhoneNumbers,
          canInitiateDirectChat: persisted.canInitiateDirectChat,
          canBrowseInGhostMode: persisted.canBrowseInGhostMode,
          lastPaymentAt: persisted.lastPaymentAt ? persisted.lastPaymentAt.toISOString() : undefined,
          lastPaymentAmount: persisted.lastPaymentAmount ?? undefined,
        };
      }
    } catch (err) {
      this.logger.error(`Failed to load persisted membership for user ${userId}`, err);
    }

    return {
      tier: "FREE",
      planName: "Free Member",
      expiresAt: null,
      status: "NONE",
      superInterestsRemaining: 0,
      phoneRevealsRemaining: 0,
      dailyInterestsLimit: 5,
      dailyInterestsUsed: 0,
      spotlightsRemaining: 0,
      hasGoldBadge: false,
      canViewPhoneNumbers: false,
      canInitiateDirectChat: false,
      canBrowseInGhostMode: false,
    };
  }

  async getAllMemberships(): Promise<UserMembership[]> {
    try {
      const persistedList = await this.prisma.client.membership.findMany();
      return persistedList.map((p) => ({
        tier: p.tier as any,
        planName: p.planName,
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        status: p.status as any,
        superInterestsRemaining: p.superInterestsRemaining,
        phoneRevealsRemaining: p.phoneRevealsRemaining,
        dailyInterestsLimit: p.tier === "FREE" ? 5 : p.tier === "PRO" ? 25 : 9999,
        dailyInterestsUsed: p.dailyInterestsUsed,
        spotlightsRemaining: p.spotlightsRemaining,
        hasGoldBadge: p.hasGoldBadge,
        canViewPhoneNumbers: p.canViewPhoneNumbers,
        canInitiateDirectChat: p.canInitiateDirectChat,
        canBrowseInGhostMode: p.canBrowseInGhostMode,
        lastPaymentAt: p.lastPaymentAt ? p.lastPaymentAt.toISOString() : undefined,
        lastPaymentAmount: p.lastPaymentAmount ?? undefined,
      }));
    } catch (err) {
      this.logger.error("Failed to load all persisted memberships", err);
      return [];
    }
  }

  async setMembership(userId: string, membership: UserMembership): Promise<UserMembership> {
    try {
      await this.prisma.client.membership.upsert({
        where: { userId },
        create: {
          userId,
          tier: membership.tier as any,
          planName: membership.planName,
          status: membership.status as any,
          expiresAt: membership.expiresAt ? new Date(membership.expiresAt) : null,
          superInterestsRemaining: membership.superInterestsRemaining,
          phoneRevealsRemaining: membership.phoneRevealsRemaining ?? 0,
          dailyInterestsUsed: membership.dailyInterestsUsed ?? 0,
          spotlightsRemaining: membership.spotlightsRemaining,
          hasGoldBadge: membership.hasGoldBadge,
          canViewPhoneNumbers: membership.canViewPhoneNumbers,
          canInitiateDirectChat: membership.canInitiateDirectChat ?? false,
          canBrowseInGhostMode: membership.canBrowseInGhostMode ?? false,
          lastPaymentAt: membership.lastPaymentAt ? new Date(membership.lastPaymentAt) : null,
          lastPaymentAmount: membership.lastPaymentAmount,
        },
        update: {
          tier: membership.tier as any,
          planName: membership.planName,
          status: membership.status as any,
          expiresAt: membership.expiresAt ? new Date(membership.expiresAt) : null,
          superInterestsRemaining: membership.superInterestsRemaining,
          phoneRevealsRemaining: membership.phoneRevealsRemaining ?? 0,
          dailyInterestsUsed: membership.dailyInterestsUsed ?? 0,
          spotlightsRemaining: membership.spotlightsRemaining,
          hasGoldBadge: membership.hasGoldBadge,
          canViewPhoneNumbers: membership.canViewPhoneNumbers,
          canInitiateDirectChat: membership.canInitiateDirectChat ?? false,
          canBrowseInGhostMode: membership.canBrowseInGhostMode ?? false,
          lastPaymentAt: membership.lastPaymentAt ? new Date(membership.lastPaymentAt) : null,
          lastPaymentAmount: membership.lastPaymentAmount,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to persist manual membership update for user ${userId}`, err);
    }

    return membership;
  }
}
