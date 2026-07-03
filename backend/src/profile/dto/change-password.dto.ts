import { IsString, MinLength, Matches } from 'class-validator';

// Must stay in sync with STRONG_PW_RE in profile.service.ts and SecurityTab RULES on the frontend.
const SPECIAL = /[!@#$%^&*]/;

export class ChangePasswordDto {
  @IsString()
  oldPassword: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters.' })
  @Matches(/[A-Z]/, {
    message: 'New password must contain at least 1 uppercase letter (A–Z).',
  })
  @Matches(/[a-z]/, {
    message: 'New password must contain at least 1 lowercase letter (a–z).',
  })
  @Matches(/\d/, {
    message: 'New password must contain at least 1 number (0–9).',
  })
  @Matches(SPECIAL, {
    message: 'New password must contain at least 1 special symbol (!@#$%^&*).',
  })
  newPassword: string;

  @IsString()
  confirmPassword: string;
}
