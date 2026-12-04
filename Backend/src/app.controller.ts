import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'API root health check',
    description:
      'Returns a basic greeting string used by container healthchecks.',
  })
  @ApiOkResponse({ description: 'Service is reachable.' })
  getHello(): string {
    return this.appService.getHello();
  }
}
