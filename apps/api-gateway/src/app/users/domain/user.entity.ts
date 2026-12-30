import { UserRoleEnum } from './user.role';

export interface UserProps {
  id: string;
  name: string;
  email: string;
  role: UserRoleEnum;
  biography?: string;
  interests?: string[];
  profilePictureUrl?: string;
  resolvedTickets?: number;
}

export interface UserEntity {
  sub_id: string;
  email: string;
  firstName: string;
  lastName: string;
  role?: UserRoleEnum | string;
  biography?: string;
  interests?: string[] | unknown;
  profilePictureUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
