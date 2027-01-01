import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import { EnrollmentsService } from 'src/app/enrollments/application/enrollments.service';
import { handleRmqFailure } from 'src/libs/rabbitmq/rmq-retry.util';
import { CreateEnrollmentDto } from '../dtos/create-enrollment.dto';

@Controller()
export class EnrollmentsController {
  private readonly logger = new Logger(EnrollmentsController.name);

  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @MessagePattern('create_enrollment')
  async createEnrollment(@Payload() data: CreateEnrollmentDto) {
    return this.enrollmentsService.create(data);
  }

  @EventPattern('enroll_student_request')
  async enrollStudent(
    @Payload() data: { enrollment_id: string },
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel: any = context.getChannelRef();
    const originalMsg: any = context.getMessage();
    try {
      await this.enrollmentsService.enrollStudent(data.enrollment_id);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'enrollments_retry_exchange',
        retryRoutingKey: 'enrollments_retry',
        eventName: 'enroll_student_request',
        error,
        logger: this.logger,
      });
    }
  }

  @EventPattern('purchase_confirmed')
  async handlePurchaseConfirmed(
    @Payload() data: { purchaseId: string; confirmedAt?: string },
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel: any = context.getChannelRef();
    const originalMsg: any = context.getMessage();
    try {
      await this.enrollmentsService.handlePurchaseConfirmed(data.purchaseId);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'enrollments_retry_exchange',
        retryRoutingKey: 'enrollments_retry',
        eventName: 'purchase_confirmed',
        error,
        logger: this.logger,
      });
    }
  }

  @EventPattern('user_updated')
  async handleUserUpdated(
    @Payload() data: { sub_id: string; name: string },
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel: any = context.getChannelRef();
    const originalMsg: any = context.getMessage();
    try {
      await this.enrollmentsService.handleUserUpdated(data.sub_id, data.name);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'enrollments_retry_exchange',
        retryRoutingKey: 'enrollments_retry',
        eventName: 'user_updated',
        error,
        logger: this.logger,
      });
    }
  }

  @MessagePattern('list_my_enrollments')
  async listMyEnrollments(@Payload() userId: string) {
    return this.enrollmentsService.listMyEnrollments(userId);
  }

  @MessagePattern('get_purchase_history')
  async getPurchaseHistory(@Payload() userId: string) {
    return this.enrollmentsService.getPurchaseHistory(userId);
  }

  @MessagePattern('get_enrollment_by_id')
  async getEnrollmentById(@Payload() id: string) {
    return this.enrollmentsService.getEnrollmentById(id);
  }

  @MessagePattern('checkout_course')
  async checkoutCourse(
    @Payload() data: { courseId: string; studentSubId: string },
  ) {
    return this.enrollmentsService.checkoutCourse(data);
  }

  @MessagePattern('confirm_purchase')
  async confirmPurchase(@Payload() data: { purchaseId: string }) {
    return this.enrollmentsService.confirmPurchase(data.purchaseId);
  }

  @MessagePattern('get_purchase_by_id_for_user')
  async getPurchaseByIdForUser(
    @Payload() data: { purchaseId: string; userSubId: string },
  ) {
    return this.enrollmentsService.getPurchaseByIdForUser(
      data.purchaseId,
      data.userSubId,
    );
  }
}
