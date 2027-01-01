import {
  CreateEnrollmentInput,
  EnrollmentEntity,
  EnrollmentProps,
} from './enrollment.entity';

export const EnrollmentsRepository = Symbol('EnrollmentsRepository');

export interface IEnrollmentsRepository {
  create(data: CreateEnrollmentInput): Promise<EnrollmentEntity>;
  findByUserId(userId: string): Promise<EnrollmentEntity[]>;
  findByStudentAndCourse(
    studentSubId: string,
    courseId: string,
  ): Promise<EnrollmentEntity[]>;
  updateStatus(id: string, status: EnrollmentProps['status']): Promise<void>;
  updateStudentName(studentSubId: string, studentName: string): Promise<void>;
  findById(id: string): Promise<EnrollmentEntity | null>;
}
