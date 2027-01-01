import { Inject, Injectable, Optional } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { defaultIfEmpty, lastValueFrom, timeout } from 'rxjs';
import { UserEntity } from 'src/app/users/domain/user.entity';
import {
  type IUserRepository,
  UserRepository,
} from 'src/app/users/domain/user.repository';
import { UserSignedUpEvent } from 'src/app/users/events/user-signed-up.event';
import { UpdateUserDto } from 'src/app/users/presentation/dto/update-user.dto';
import {
  COURSES_RMQ_SERVICE,
  ENROLLMENTS_RMQ_SERVICE,
  SUPPORT_RMQ_SERVICE,
} from 'src/app/users/users.constants';

@Injectable()
export class UsersService {
  constructor(
    @Inject(UserRepository) private readonly userRepository: IUserRepository,
    @Optional()
    @Inject(COURSES_RMQ_SERVICE)
    private readonly coursesRmqClient?: ClientProxy,
    @Optional()
    @Inject(ENROLLMENTS_RMQ_SERVICE)
    private readonly enrollmentsRmqClient?: ClientProxy,
    @Optional()
    @Inject(SUPPORT_RMQ_SERVICE)
    private readonly supportRmqClient?: ClientProxy,
  ) {}

  public async createUser(payload: UserSignedUpEvent) {
    const userExists = await this.userRepository.findOneByEmail(payload.email);
    if (userExists) {
      throw new RpcException({
        message: 'Email already in use',
        code: 409,
      });
    }

    const newUser = UserEntity.create(payload);

    await this.userRepository.save(newUser);
    return newUser;
  }

  public getUserById(subId: string) {
    return this.userRepository.findOneById(subId);
  }

  public async updateUser(subId: string, dto: UpdateUserDto) {
    const user = await this.userRepository.findOneById(subId);
    if (!user) throw new RpcException({ message: 'User not found', code: 404 });

    user.sub_id = subId;
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.biography !== undefined) user.biography = dto.biography;
    if (dto.interests !== undefined) user.interests = dto.interests;
    if (dto.profilePictureUrl !== undefined) {
      user.profilePictureUrl = dto.profilePictureUrl;
    }

    await this.userRepository.save(user);

    const fullName = [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    const publishTasks: Promise<unknown>[] = [];

    if (this.coursesRmqClient) {
      publishTasks.push(
        this.emitEvent(this.coursesRmqClient, 'user_updated', {
          sub_id: subId,
          name: fullName,
          profilePictureUrl: user.profilePictureUrl,
        }),
      );
    }

    if (this.enrollmentsRmqClient) {
      publishTasks.push(
        this.emitEvent(this.enrollmentsRmqClient, 'user_updated', {
          sub_id: subId,
          name: fullName,
        }),
      );
    }

    if (this.supportRmqClient) {
      publishTasks.push(
        this.emitEvent(this.supportRmqClient, 'user_updated', {
          user_sub_id: subId,
          name: fullName,
          email: user.email,
        }),
      );
    }

    await Promise.all(publishTasks);

    return user;
  }

  public async assignRole(subId: string, role: string) {
    const user = await this.userRepository.findOneById(subId);
    if (!user) throw new RpcException({ message: 'User not found', code: 404 });

    user.role = role;
    user.sub_id = subId;
    await this.userRepository.save(user);

    return user;
  }

  private async emitEvent(
    client: ClientProxy,
    pattern: string,
    payload: unknown,
  ): Promise<void> {
    await lastValueFrom(
      client.emit(pattern, payload).pipe(
        timeout(5000),
        defaultIfEmpty(undefined),
      ),
    );
  }
}
