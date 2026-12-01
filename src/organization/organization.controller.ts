import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { OrganizationService } from './organization.service';

@Controller('organization')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrganizationController {
  constructor(private readonly service: OrganizationService) {}
  @Get('members') members(@CurrentUser() user: any) { return this.service.listMembers(user); }
  @Post('invitations') @Roles('admin') invite(@CurrentUser() user: any, @Body() dto: InviteMemberDto) { return this.service.invite(user, dto.email); }
  @Patch('members/:id/role') @Roles('admin') updateRole(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateRoleDto) { return this.service.updateRole(user, id, dto.role); }
  @Post('invitations/accept') accept(@CurrentUser() user: any, @Body() dto: { token: string }) { return this.service.acceptInvitation(dto.token, user._id, user.email); }
}
