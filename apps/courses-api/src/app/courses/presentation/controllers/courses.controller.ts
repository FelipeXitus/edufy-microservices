import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import { CoursesService } from 'src/app/courses/application/courses.service';
import { UserUpdatedEvent } from 'src/app/users/events/user-updated.event';
import { handleRmqFailure } from 'src/libs/rabbitmq/rmq-retry.util';
import { CreateCourseDto } from '../dtos/create-course.dto';

@Controller()
export class CoursesController {
  private readonly logger = new Logger(CoursesController.name);

  constructor(private readonly coursesService: CoursesService) {}

  @MessagePattern('create_course')
  async createCourse(@Payload() data: CreateCourseDto) {
    return this.coursesService.createCourse(data);
  }

  @MessagePattern('list_courses')
  async listCourses() {
    return this.coursesService.listCourses();
  }

  @MessagePattern('get_course_by_id')
  async getCourseById(@Payload() id: string) {
    return this.coursesService.getCourseById(id);
  }

  @MessagePattern('list_my_courses')
  async listMyCourses(@Payload() instructorSubId: string) {
    return this.coursesService.listMyCourses(instructorSubId);
  }

  @EventPattern('user_updated')
  async handleUserUpdated(
    @Payload() payload: UserUpdatedEvent,
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      await this.coursesService.handleUserUpdatedEvent(
        payload.sub_id,
        payload.name,
        payload.profilePictureUrl,
      );
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call,@typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'courses_retry_exchange',
        retryRoutingKey: 'courses_retry',
        eventName: 'user_updated',
        error,
        logger: this.logger,
      });
    }
  }
}
