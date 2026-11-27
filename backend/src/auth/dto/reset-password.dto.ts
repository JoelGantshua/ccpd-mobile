import { IsDefined, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { VerifyEmailDto } from './verify-email.dto.js';
export class ResetPasswordDto extends VerifyEmailDto {
 @IsDefined() @IsString() @MinLength(12) @MaxLength(128) @Matches(/^[^\u0000]*$/u)
 password!: string;
}
