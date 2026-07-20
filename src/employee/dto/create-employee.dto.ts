export class CreateEmployeeDto {
  name: string | undefined;
  department?: string | undefined;
  designation?: string | undefined;
  mobile?: string | undefined;
  email?: string | null | undefined;
  username?: string | null | undefined;
  password?: string | null | undefined;
  role?: string | null | undefined;
}
