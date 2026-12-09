import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Plan, PlanStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminUpdateSubscriptionDto } from './dto/admin-update-subscription.dto';
import { CreatePlanDto, UpdatePlanDto } from './dto/upsert-plan.dto';
import {
  addBillingPeriod,
  BillingPeriod,
  priceForPeriod,
  readFeatures,
  STARTER_PLAN_CODE,
} from './plan.util';

type SubscriptionWithPlan = Prisma.UserSubscriptionGetPayload<{
  include: { plan: true };
}>;

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlans() {
    const plans = await this.prisma.plan.findMany({
      orderBy: [{ priceMonthly: 'asc' }, { code: 'asc' }],
    });

    return {
      success: true,
      data: plans.map((plan) => this.presentPlan(plan)),
    };
  }

  async createPlan(dto: CreatePlanDto) {
    const code = dto.code.trim().toLowerCase();
    await this.assertCodeIsFree(code);

    let plan: Plan;
    try {
      plan = await this.prisma.plan.create({
        data: {
          code,
          name: dto.name.trim(),
          priceMonthly: dto.priceMonthly,
          priceAnnual: dto.priceAnnual,
          features: dto.features,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`Plan code "${code}" is already in use`);
      }
      throw error;
    }

    return {
      success: true,
      message: 'Plan created',
      data: this.presentPlan(plan),
    };
  }

  async updatePlan(planId: string, dto: UpdatePlanDto) {
    if (
      dto.name === undefined &&
      dto.priceMonthly === undefined &&
      dto.priceAnnual === undefined &&
      dto.features === undefined
    ) {
      throw new BadRequestException(
        'Provide at least one of name, priceMonthly, priceAnnual, or features',
      );
    }

    const current = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!current) {
      throw new NotFoundException('Plan not found');
    }

    let plan: Plan;
    try {
      plan = await this.prisma.$transaction(async (tx) => {
        const saved = await tx.plan.update({
          where: { id: planId },
          data: {
            ...(dto.name !== undefined && { name: dto.name.trim() }),
            ...(dto.priceMonthly !== undefined && { priceMonthly: dto.priceMonthly }),
            ...(dto.priceAnnual !== undefined && { priceAnnual: dto.priceAnnual }),
            ...(dto.features !== undefined && { features: dto.features }),
          },
        });

        if (dto.name !== undefined) {
          await tx.userSubscription.updateMany({
            where: { planId },
            data: { planName: saved.name },
          });
        }

        return saved;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Plan not found');
      }
      throw error;
    }

    return {
      success: true,
      message: 'Plan updated',
      data: this.presentPlan(plan),
    };
  }

  async getMySubscription(userId: string) {
    await this.requireActiveUser(userId);
    const subscription = await this.getOrCreateSubscription(userId);
    return { success: true, data: this.presentSubscription(subscription) };
  }

  /**
   * Switches the member to a plan stored in the plans table.
   * billingPeriod chooses price_monthly or price_annual and sets renewsAt.
   */
  async changeMyPlan(userId: string, planCode: string, billingPeriod: BillingPeriod) {
    await this.requireActiveUser(userId);
    const nextPlan = await this.findPlanByCode(planCode);
    const current = await this.getOrCreateSubscription(userId);

    const updated = await this.prisma.userSubscription.update({
      where: { userId },
      data: {
        planId: nextPlan.id,
        planName: nextPlan.name,
        status: PlanStatus.ACTIVE,
        renewsAt: addBillingPeriod(new Date(), billingPeriod),
      },
      include: { plan: true },
    });

    return {
      success: true,
      message: this.changeMessage(current, nextPlan, billingPeriod),
      data: this.presentSubscription(updated),
    };
  }

  async cancelMySubscription(userId: string) {
    await this.requireActiveUser(userId);
    const current = await this.getOrCreateSubscription(userId);

    if (current.status === PlanStatus.CANCELLED) {
      throw new ConflictException('This subscription is already cancelled');
    }

    const updated = await this.prisma.userSubscription.update({
      where: { userId },
      data: { status: PlanStatus.CANCELLED },
      include: { plan: true },
    });

    return {
      success: true,
      message: 'Subscription cancelled',
      data: this.presentSubscription(updated),
    };
  }

  async updateSubscriptionForUser(userId: string, dto: AdminUpdateSubscriptionDto) {
    if (
      dto.planCode === undefined &&
      dto.status === undefined &&
      dto.renewsAt === undefined
    ) {
      throw new BadRequestException(
        'Provide at least one of planCode, status, or renewsAt',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const plan = dto.planCode ? await this.findPlanByCode(dto.planCode) : null;
    await this.getOrCreateSubscription(userId);

    const updated = await this.prisma.userSubscription.update({
      where: { userId },
      data: {
        ...(plan && { planId: plan.id, planName: plan.name }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.renewsAt !== undefined && {
          renewsAt: dto.renewsAt === null ? null : new Date(dto.renewsAt),
        }),
      },
      include: { plan: true },
    });

    return {
      success: true,
      message: 'Subscription updated',
      data: this.presentSubscription(updated),
    };
  }

  private presentPlan(plan: Plan) {
    return {
      id: plan.id,
      code: plan.code,
      name: plan.name,
      priceMonthly: plan.priceMonthly,
      priceAnnual: plan.priceAnnual,
      features: readFeatures(plan.features),
    };
  }

  private presentSubscription(subscription: SubscriptionWithPlan) {
    return {
      id: subscription.id,
      userId: subscription.userId,
      planName: subscription.planName,
      status: subscription.status,
      renewsAt: subscription.renewsAt,
      plan: this.presentPlan(subscription.plan),
    };
  }

  private changeMessage(
    current: SubscriptionWithPlan,
    nextPlan: Plan,
    billingPeriod: BillingPeriod,
  ): string {
    if (current.status === PlanStatus.CANCELLED) {
      return 'Subscription restarted';
    }
    if (current.planId === nextPlan.id) {
      return 'Subscription renewed';
    }

    const currentPrice = priceForPeriod(current.plan, billingPeriod);
    const nextPrice = priceForPeriod(nextPlan, billingPeriod);
    if (nextPrice > currentPrice) return 'Subscription upgraded';
    if (nextPrice < currentPrice) return 'Subscription downgraded';
    return 'Subscription plan updated';
  }

  private async getOrCreateSubscription(userId: string): Promise<SubscriptionWithPlan> {
    const existing = await this.prisma.userSubscription.findUnique({
      where: { userId },
      include: { plan: true },
    });
    if (existing) {
      return existing;
    }

    const defaultPlan = await this.defaultPlan();
    try {
      return await this.prisma.userSubscription.create({
        data: {
          userId,
          planId: defaultPlan.id,
          planName: defaultPlan.name,
          status: PlanStatus.ACTIVE,
        },
        include: { plan: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const createdByOtherRequest = await this.prisma.userSubscription.findUnique({
          where: { userId },
          include: { plan: true },
        });
        if (createdByOtherRequest) {
          return createdByOtherRequest;
        }
      }
      throw error;
    }
  }

  private async defaultPlan() {
    const starter = await this.prisma.plan.findUnique({
      where: { code: STARTER_PLAN_CODE },
    });
    const plan =
      starter ??
      (await this.prisma.plan.findFirst({
        orderBy: [{ priceMonthly: 'asc' }, { code: 'asc' }],
      }));
    if (!plan) {
      throw new NotFoundException(
        'No membership plan is available. Add a plan first.',
      );
    }
    return plan;
  }

  private async findPlanByCode(code: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { code: code.trim().toLowerCase() },
    });
    if (!plan) {
      throw new NotFoundException(`Plan "${code}" was not found`);
    }
    return plan;
  }

  private async assertCodeIsFree(code: string) {
    const existing = await this.prisma.plan.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException(`Plan code "${code}" is already in use`);
    }
  }

  private async requireActiveUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is not active');
    }
  }
}
