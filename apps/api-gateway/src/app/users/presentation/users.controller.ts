import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from '../application/users.service';
import { CurrentUserSub } from './current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { SelfAssignRoleDto } from './dto/self-assign-role.dto';
import { SignupUserDto } from './dto/signup-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Public } from './public.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Post('')
  public createUser(@Body() body: SignupUserDto) {
    return this.usersService.createUser(body);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  public login(@Body() body: LoginDto) {
    return this.usersService.login(body);
  }

  @ApiBearerAuth()
  @Get('me')
  public me(@CurrentUserSub() sub: string) {
    return this.usersService.getMe(sub);
  }

  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('me')
  public updateUser(
    @CurrentUserSub() sub: string,
    @Body() body: UpdateUserDto,
  ) {
    return this.usersService.updateMe(sub, body);
  }

  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('self-assign-role')
  public selfAssignRole(
    @CurrentUserSub() sub: string,
    @Body() body: SelfAssignRoleDto,
  ) {
    return this.usersService.selfAssignRole(sub, body);
  }

  @ApiBearerAuth()
  @Get('me/courses')
  public getUserCourses(@CurrentUserSub() sub: string) {
    return this.usersService.getMyCourses(sub);
  }

  @ApiBearerAuth()
  @Get('me/purchase-history')
  public getPurchaseHistory(@CurrentUserSub() sub: string) {
    return this.usersService.getMyPurchaseHistory(sub);
  }

  @ApiBearerAuth()
  @Get('me/enrollments')
  public getEnrollments(@CurrentUserSub() sub: string) {
    return this.usersService.getMyEnrollments(sub);
  }
}
