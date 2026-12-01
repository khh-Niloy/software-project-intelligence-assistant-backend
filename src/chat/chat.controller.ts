import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get(['chat/qna', 'qna'])
  async getAllQna() {
    return this.chatService.getAllQnas();
  }

  @Get(['chat/qna/:id', 'qna/:id'])
  async getQnaById(@Param('id') id: string) {
    return this.chatService.getQnaById(id);
  }
}
