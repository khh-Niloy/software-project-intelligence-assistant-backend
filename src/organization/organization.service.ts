import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { Model, Types } from 'mongoose';
import * as nodemailer from 'nodemailer';
import { User, UserRecord } from '../auth/schemas/user.schema';
import { Organization, OrganizationRecord } from '../auth/schemas/organization.schema';
import { Invitation, InvitationRecord } from './schemas/invitation.schema';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectModel(User.name) private users: Model<UserRecord>,
    @InjectModel(Organization.name) private organizations: Model<OrganizationRecord>,
    @InjectModel(Invitation.name) private invitations: Model<InvitationRecord>,
  ) {}

  async listMembers(user: { organizationId: Types.ObjectId; role: string }) {
    const members = await this.users.find({ organizationId: user.organizationId }).select('name email role createdAt').lean().exec();
    return { members, currentUserRole: user.role };
  }

  async invite(user: { _id: Types.ObjectId; organizationId: Types.ObjectId; role: string }, email: string) {
    if (user.role !== 'admin') throw new ForbiddenException();
    const normalized = email?.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new BadRequestException('A valid email is required');
    const existing = await this.users.findOne({ email: normalized }).exec();
    if (existing) {
      if (String(existing.organizationId) === String(user.organizationId)) throw new ConflictException('This person is already a member');
      throw new ConflictException('This email already belongs to another organization');
    }
    const pending = await this.invitations.findOne({ email: normalized, organizationId: user.organizationId, acceptedAt: null, expiresAt: { $gt: new Date() } }).exec();
    if (pending) throw new ConflictException('An invitation is already pending for this email');

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.invitations.create({ email: normalized, organizationId: user.organizationId, invitedByUserId: user._id, tokenHash, expiresAt });
    const organization = await this.organizations.findById(user.organizationId).lean().exec();
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const inviteUrl = `${frontendUrl}/register?invitationToken=${encodeURIComponent(token)}`;
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    });
    try {
      await transport.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: normalized,
        subject: `Invitation to join ${organization?.name || 'an organization'}`,
        text: `You have been invited to join ${organization?.name || 'an organization'}. Accept within 7 days: ${inviteUrl}`,
        html: `<p>You have been invited to join <strong>${organization?.name || 'an organization'}</strong>.</p><p><a href="${inviteUrl}">Accept invitation</a> (expires in 7 days).</p>`,
      });
    } catch {
      await this.invitations.deleteOne({ tokenHash }).exec();
      throw new BadRequestException('Invitation email could not be sent. Check SMTP configuration.');
    }
    return { message: 'Invitation sent' };
  }

  async updateRole(user: { role: string; organizationId: Types.ObjectId; _id: Types.ObjectId }, memberId: string, role: string) {
    if (user.role !== 'admin') throw new ForbiddenException();
    if (!Types.ObjectId.isValid(memberId) || !['admin', 'member'].includes(role)) throw new BadRequestException('Invalid member or role');
    if (String(user._id) === memberId && role !== 'admin') throw new BadRequestException('You cannot remove your own admin role');
    const member = await this.users.findOneAndUpdate({ _id: memberId, organizationId: user.organizationId }, { $set: { role } }, { new: true }).select('name email role').exec();
    if (!member) throw new NotFoundException('Member not found in your organization');
    return member;
  }

  async acceptInvitation(token: string, userId: Types.ObjectId, email: string) {
    const tokenHash = createHash('sha256').update(token || '').digest('hex');
    const invitation = await this.invitations.findOne({ tokenHash, email: email.toLowerCase(), acceptedAt: null, expiresAt: { $gt: new Date() } }).exec();
    if (!invitation) throw new BadRequestException('Invitation is invalid or expired');
    await this.users.updateOne({ _id: userId }, { $set: { organizationId: invitation.organizationId, role: 'member' } }).exec();
    invitation.acceptedAt = new Date();
    await invitation.save();
    return { message: 'Invitation accepted' };
  }
}
