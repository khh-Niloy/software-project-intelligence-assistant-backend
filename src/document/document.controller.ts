import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DocumentService } from './document.service';

@Controller(['document', 'documents', ''])
@UseGuards(JwtAuthGuard)
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Get('document')
  async getAllDocuments() {
    return this.documentService.getAllDocuments();
  }

  @Get('document/:id')
  async getDocumentById(@Param('id') id: string) {
    return this.documentService.getDocumentById(id);
  }
}
