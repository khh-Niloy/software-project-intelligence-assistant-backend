export class RegisterDto {
  name: string;
  email: string;
  password: string;
  organizationName?: string;
  invitationToken?: string;
}
