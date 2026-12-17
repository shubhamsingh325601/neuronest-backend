import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { TeacherChildAssignmentDto } from '@modules/children/shared/teacher-child-assignment.dto';
import { AssignTeacherDto } from './dto/assign-teacher.dto';
import { AssignTeacherService } from './assign-teacher.service';

@ApiTags('children')
@Controller({ path: 'children', version: '1' })
export class AssignTeacherController {
  constructor(private readonly assignTeacherService: AssignTeacherService) {}

  @Post(':id/teachers')
  @Auth('child:manage:school')
  @ApiCreatedResponse({ type: TeacherChildAssignmentDto })
  @ApiOperation({
    operationId: 'childAssignTeacher',
    summary: "SENCo/Practice Lead: assign a teacher/TA to a child at their school.",
  })
  assign(
    @Param('id', ParseUUIDPipe) childId: string,
    @Body() dto: AssignTeacherDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<TeacherChildAssignmentDto> {
    return this.assignTeacherService.assign(childId, dto, caller);
  }
}
