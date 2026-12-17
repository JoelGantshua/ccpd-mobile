import { acceptedMemberComponents } from '../member-components.js';
import { IsString, MinLength, MaxLength, Matches, IsIn, Equals, IsDateString, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
const trim = Transform(({value}) => typeof value === 'string' ? value.trim() : value);
export class UpdateMemberProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(100) 
  lastName?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(100) 
  firstName?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(25) @Matches(/^\+?[0-9][0-9 ().-]{5,24}$/)
  phone?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(150) 
  city?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(150) 
  municipality?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(100) @IsIn(acceptedMemberComponents)
  component?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(200) 
  institution?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(1) @MaxLength(150) 
  position?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(300) 
  electoralInfo?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MaxLength(100)
  gender?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MaxLength(100)
  ageGroup?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MaxLength(100)
  sector?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MaxLength(100)
  professionalCategory?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MaxLength(100)
  politicalMandate?: string;
}
