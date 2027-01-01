import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { defaultIfEmpty, firstValueFrom, lastValueFrom, timeout } from 'rxjs';
import { CourseEntity } from 'src/app/enrollments/domain/course.entity';
import {
  EnrollmentsRepository,
  type IEnrollmentsRepository,
} from 'src/app/enrollments/domain/enrollments.repository';
import { UserEntity } from 'src/app/enrollments/domain/user.entity';
import {
  COURSES_SERVICE,
  ENROLLMENTS_SERVICE,
  USERS_SERVICE,
} from 'src/app/enrollments/enrollments.constants';
import { CreateEnrollmentDto } from 'src/app/enrollments/presentation/dtos/create-enrollment.dto';

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    @Inject(EnrollmentsRepository)
    private readonly enrollmentsRepository: IEnrollmentsRepository,
    @Inject(USERS_SERVICE) private readonly usersClient: ClientProxy,
    @Inject(COURSES_SERVICE) private readonly coursesClient: ClientProxy,
    @Inject(ENROLLMENTS_SERVICE)
    private readonly enrollmentsClient: ClientProxy,
  ) {}

  async create(dto: CreateEnrollmentDto) {
    this.logger.log('Create enrollment process started');
    const { courseId, studentSubId } = dto;

    console.log(dto);
    const [user, course] = await Promise.all([
      firstValueFrom(
        this.usersClient.send<UserEntity>('getUserById', studentSubId),
      ),
      firstValueFrom(
        this.coursesClient.send<CourseEntity>('get_course_by_id', courseId),
      ),
    ]);

    console.log({ user });
    if (!course) {
      throw new RpcException({ message: 'Course not foud', status: 404 });
    }

    this.logger.log('User and course fetched successfully');

    const enrollment = await this.enrollmentsRepository.create({
      courseId,
      studentSubId,
      status: 'pending',
      pricePaid: course?.price,
      courseTitle: course?.title,
      studentName: `${user.firstName} ${user.lastName}`,
    });

    this.logger.log('Enrollment created, emitting event');

    await lastValueFrom(
      this.enrollmentsClient
        .emit('enroll_student_request', {
          enrollment_id: enrollment.id,
        })
        .pipe(timeout(5000), defaultIfEmpty(undefined)),
    );

    return enrollment;
  }

  async checkoutCourse(dto: { courseId: string; studentSubId: string }) {
    const { courseId, studentSubId } = dto;
    const [user, course] = await Promise.all([
      firstValueFrom(
        this.usersClient.send<UserEntity | null>('getUserById', studentSubId),
      ),
      firstValueFrom(
        this.coursesClient.send<CourseEntity | null>(
          'get_course_by_id',
          courseId,
        ),
      ),
    ]);

    if (!user) {
      throw new RpcException({ message: 'User not found', code: 404 });
    }

    if (user.role !== 'student') {
      throw new RpcException({
        message: 'Only students can purchase courses',
        code: 403,
      });
    }

    if (!course) {
      throw new RpcException({ message: 'Course not found', code: 404 });
    }

    const existingPurchases =
      await this.enrollmentsRepository.findByStudentAndCourse(
        studentSubId,
        courseId,
      );
    if (existingPurchases.some((purchase) => purchase.status === 'completed')) {
      throw new RpcException({
        message: 'You have already purchased this course',
        code: 409,
      });
    }

    const enrollment = await this.enrollmentsRepository.create({
      courseId,
      studentSubId,
      status: 'pending',
      pricePaid: course.price,
      courseTitle: course.title,
      studentName: `${user.firstName} ${user.lastName}`.trim(),
    });

    return {
      checkoutUrl: `https://checkout.example.com/${enrollment.id}`,
      id: enrollment.id,
    };
  }

  async confirmPurchase(purchaseId: string) {
    const enrollment = await this.enrollmentsRepository.findById(purchaseId);
    if (!enrollment) {
      throw new RpcException({ message: 'Purchase not found', code: 404 });
    }

    await lastValueFrom(
      this.enrollmentsClient
        .emit('enroll_student_request', {
          enrollment_id: enrollment.id,
        })
        .pipe(timeout(5000), defaultIfEmpty(undefined)),
    );

    return {
      id: enrollment.id,
      status: 'confirmed',
    };
  }

  async handlePurchaseConfirmed(purchaseId: string): Promise<void> {
    const enrollment = await this.enrollmentsRepository.findById(purchaseId);
    if (!enrollment) {
      throw new Error(`Purchase ${purchaseId} not found`);
    }
    await this.enrollStudent(enrollment.id);
  }

  async handleUserUpdated(studentSubId: string, studentName: string): Promise<void> {
    await this.enrollmentsRepository.updateStudentName(
      studentSubId,
      studentName,
    );
  }

  async getPurchaseByIdForUser(purchaseId: string, userSubId: string) {
    const user = await firstValueFrom(
      this.usersClient.send<UserEntity | null>('getUserById', userSubId),
    );
    if (user?.role === 'instructor') {
      throw new RpcException({
        message: 'Instructors cannot access purchases',
        code: 403,
      });
    }

    const purchase = await this.enrollmentsRepository.findById(purchaseId);
    if (!purchase || purchase.studentSubId !== userSubId) {
      throw new RpcException({ message: 'Purchase not found', code: 404 });
    }

    return purchase;
  }

  async enrollStudent(enrollmentId: string) {
    this.logger.log(`Processing enrollment for enrollmentId: ${enrollmentId}`);
    await this.enrollmentsRepository.updateStatus(enrollmentId, 'completed');
    this.logger.log(`Enrollment ${enrollmentId} processed successfully`);
  }

  async listMyEnrollments(userId: string) {
    return this.enrollmentsRepository.findByUserId(userId);
  }

  async getPurchaseHistory(userId: string) {
    return this.enrollmentsRepository.findByUserId(userId);
  }

  async getEnrollmentById(id: string) {
    return this.enrollmentsRepository.findById(id);
  }
}
