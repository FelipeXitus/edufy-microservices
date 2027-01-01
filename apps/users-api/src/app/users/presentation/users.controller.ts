import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import { UsersService } from 'src/app/users/application/users.service';
import { UserSignedUpEvent } from 'src/app/users/events/user-signed-up.event';
import { AssignRoleDto } from 'src/app/users/presentation/dto/assign-role.dto';
import { UpdateUserDto } from 'src/app/users/presentation/dto/update-user.dto';
import { handleRmqFailure } from 'src/libs/rabbitmq/rmq-retry.util';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('getUserById')
  public async getUserById(subId: string) {
    return this.usersService.getUserById(subId);
  }

  @MessagePattern('update_user')
  public async updateUser(@Payload() data: UpdateUserDto & { sub_id: string }) {
    const { sub_id, ...dto } = data;
    return this.usersService.updateUser(sub_id, dto);
  }

  @MessagePattern('assign_role')
  public async assignRole(@Payload() data: AssignRoleDto & { sub_id: string }) {
    const { sub_id, role } = data;
    return this.usersService.assignRole(sub_id, role);
  }

  @EventPattern('user_created')
  public async handleUserSignedUp(
    @Payload() payload: UserSignedUpEvent,
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      await this.usersService.createUser(payload);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call,@typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
      this.logger.log(`Acknowledged user_created for user: ${payload.email}`);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'users_retry_exchange',
        retryRoutingKey: 'users_retry',
        eventName: 'user_created',
        error,
        logger: this.logger,
      });
    }
  }

  @EventPattern('user_role_assigned')
  public async handleUserRoleAssigned(
    @Payload() payload: { sub_id: string; role: string },
    @Ctx() context: RmqContext,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      await this.usersService.assignRole(payload.sub_id, payload.role);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call,@typescript-eslint/no-unsafe-member-access
      channel.ack(originalMsg);
      this.logger.log(
        `Acknowledged user_role_assigned for user: ${payload.sub_id} -> ${payload.role}`,
      );
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'users_retry_exchange',
        retryRoutingKey: 'users_retry',
        eventName: 'user_role_assigned',
        error,
        logger: this.logger,
      });
    }
  }
}
