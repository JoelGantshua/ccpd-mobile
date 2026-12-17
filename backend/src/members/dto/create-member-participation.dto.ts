import { acceptedMemberComponents } from '../member-components.js';
import { IsString, MinLength, MaxLength, Matches, IsIn, Equals, IsDateString, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
const trim = Transform(({value}) => typeof value === 'string' ? value.trim() : value);
export class CreateMemberParticipationDto {
  @trim @IsString() @MinLength(1) @MaxLength(100) 
  lastName!: string;
  @trim @IsString() @MinLength(1) @MaxLength(100) 
  firstName!: string;
  @trim @IsString() @MinLength(1) @MaxLength(25) @Matches(/^\+?[0-9][0-9 ().-]{5,24}$/)
  phone!: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(150) 
  city?: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(150) 
  municipality?: string;
  @trim @IsString() @MinLength(1) @MaxLength(100) @IsIn(acceptedMemberComponents)
  component!: string;
  @trim @IsString() @MinLength(1) @MaxLength(200) 
  institution!: string;
  @trim @IsString() @MinLength(1) @MaxLength(150) 
  position!: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(300) 
  electoralInfo?: string;
  @trim @IsString() @MinLength(1) @MaxLength(100) @IsIn(["Consultation provinciale", "Réunion / Atelier", "Commission technique", "Soumettre une contribution", "Apporter une expertise", "Autre"])
  participationType!: string;
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @MinLength(0) @MaxLength(1500) 
  motivation?: string;
  @trim @IsString() @MinLength(1) @MaxLength(150) 
  signedAtPlace!: string;
  @trim @IsString() @MinLength(10) @MaxLength(10) @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true})
  signedDate!: string;
  @trim @IsString() @MinLength(1) @MaxLength(150) 
  signatureName!: string;
  @Equals(true) certifiedAccuracy!: boolean;
  @Equals(true) acceptedRules!: boolean;
  @Equals(true) acceptedConfidentiality!: boolean;
  @trim @IsString() @MinLength(1) @MaxLength(30) @Equals('ccpd-v1')
  commitmentVersion!: string;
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
