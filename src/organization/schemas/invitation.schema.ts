import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type InvitationRecord = HydratedDocument<Invitation>;

@Schema({ timestamps: true, collection: 'invitations' })
export class Invitation {
  @Prop({ required: true, lowercase: true, trim: true }) email: string;
  @Prop({ type: Types.ObjectId, ref: 'Organization', required: true, index: true }) organizationId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) invitedByUserId: Types.ObjectId;
  @Prop({ required: true, unique: true, select: false }) tokenHash: string;
  @Prop({ required: true, index: true }) expiresAt: Date;
  @Prop({ type: Date, default: null }) acceptedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export const InvitationSchema = SchemaFactory.createForClass(Invitation);
