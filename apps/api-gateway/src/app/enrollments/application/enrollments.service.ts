import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { catchError, throwError, timeout } from 'rxjs';
import { CreateEnrollmentDto } from '../presentation/dto/create-enrollment.dto';

export const ENROLLMENTS_SERVICE = 'ENROLLMENTS_SERVICE';
export const ENROLLMENTS_RMQ_SERVICE = 'ENROLLMENTS_RMQ_SERVICE';

@Injectable()
export class EnrollmentsService {
  constructor(
    @Inject(ENROLLMENTS_SERVICE) private readonly client: ClientProxy,
  ) {}

  create(createEnrollmentDto: CreateEnrollmentDto) {
    return this.send('create_enrollment', {
      ...createEnrollmentDto,
      status: 'pending',
    });
  }

  checkoutCourse(courseId: string, studentSubId: string) {
    return this.send<{ checkoutUrl: string; id: string }>('checkout_course', {
      courseId,
      studentSubId,
    });
  }

  getPurchaseByIdForUser(purchaseId: string, userSubId: string) {
    return this.send('get_purchase_by_id_for_user', {
      purchaseId,
      userSubId,
    });
  }

  listMyEnrollments(studentSubId: string) {
    return this.send('list_my_enrollments', studentSubId);
  }

  getPurchaseHistory(studentSubId: string) {
    return this.send('get_purchase_history', studentSubId);
  }

  getEnrollmentById(id: string) {
    return this.send('get_enrollment_by_id', id);
  }

  private send<TResponse = unknown>(pattern: string, payload: unknown) {
    return this.client.send<TResponse>(pattern, payload).pipe(
      timeout(5000),
      catchError((err: string | object) =>
        throwError(() => new RpcException(err)),
      ),
    );
  }
}
