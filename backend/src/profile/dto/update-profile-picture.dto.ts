import { IsString } from 'class-validator';

export class UpdateProfilePictureDto {
  @IsString()
  url: string;
}
