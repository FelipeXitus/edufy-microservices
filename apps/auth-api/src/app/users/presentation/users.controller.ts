import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AuthTokenResponse,
  SelfAssignRoleResponse,
  SupportAgentCreatedResponse,
  UsersService,
} from '../application/users.service';
import { CreateSupportAgentDto } from './dto/create-support-agent.dto';
import { LoginDto } from './dto/login.dto';
import { SelfAssignRoleDto } from './dto/self-assign-role.dto';
import { SignupUserDto } from './dto/signup-user.dto';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('createUser')
  public create(
    @Payload() signupUserDto: SignupUserDto,
  ): Promise<AuthTokenResponse> {
    return this.usersService.signup(signupUserDto);
  }

  @MessagePattern('login')
  public login(@Payload() loginDto: LoginDto): Promise<AuthTokenResponse> {
    return this.usersService.login(loginDto);
  }

  @MessagePattern('auth_login')
  public authLogin(@Payload() loginDto: LoginDto): Promise<AuthTokenResponse> {
    return this.usersService.login(loginDto);
  }

  @MessagePattern('validate_user_exists_and_role')
  public validateUserExistsAndRole(
    @Payload() data: { sub_id: string; role?: string },
  ) {
    return this.usersService.validateUserExistsAndRole(data.sub_id);
  }

  @MessagePattern('selfAssignRole')
  public selfAssignRole(
    @Payload() selfAssignRoleDto: SelfAssignRoleDto,
  ): Promise<SelfAssignRoleResponse> {
    return this.usersService.selfAssignRole(selfAssignRoleDto);
  }

  @MessagePattern('createSupportAgent')
  public createSupportAgent(
    @Payload() createSupportAgentDto: CreateSupportAgentDto,
  ): Promise<SupportAgentCreatedResponse> {
    return this.usersService.createSupportAgent(createSupportAgentDto);
  }
}
