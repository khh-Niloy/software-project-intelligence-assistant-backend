import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { Organization, OrganizationSchema } from '../auth/schemas/organization.schema';
import { Invitation, InvitationSchema } from './schemas/invitation.schema';
import { OrganizationController } from './organization.controller';
import { OrganizationService } from './organization.service';

@Module({ imports: [AuthModule, MongooseModule.forFeature([{ name: User.name, schema: UserSchema }, { name: Organization.name, schema: OrganizationSchema }, { name: Invitation.name, schema: InvitationSchema }])], controllers: [OrganizationController], providers: [OrganizationService] })
export class OrganizationModule {}
