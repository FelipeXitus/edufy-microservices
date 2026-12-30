import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CoursesService } from 'src/app/courses/application/courses.service';
import { CreateCourseDto } from 'src/app/courses/presentation/dtos/create-course.dto';
import { CurrentUser } from 'src/app/users/presentation/current-user.decorator';
import { Public } from 'src/app/users/presentation/public.decorator';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @ApiBearerAuth()
  @Get('my-courses')
  public listMyCourses(@CurrentUser() subId: string) {
    return this.coursesService.listMyCourses(subId);
  }

  @ApiBearerAuth()
  @Post('')
  public createCourse(
    @CurrentUser() subId: string,
    @Body() body: CreateCourseDto,
  ) {
    return this.coursesService.createCourse(body, subId);
  }

  @Public()
  @Get('')
  public listCourses() {
    return this.coursesService.listCourses();
  }

  @Public()
  @Get(':id')
  public getCourseById(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Invalid course ID format'),
      }),
    )
    id: string,
  ) {
    return this.coursesService.getCourseById(id);
  }

  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @Post(':id/checkout')
  public checkoutCourse(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Invalid course ID format'),
      }),
    )
    courseId: string,
    @CurrentUser() subId: string,
  ) {
    return this.coursesService.checkoutCourse(courseId, subId);
  }
}
