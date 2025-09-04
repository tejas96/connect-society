import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get application health status' })
  @ApiResponse({
    status: 200,
    description: 'Health status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', example: '2025-01-04T12:00:00.000Z' },
        uptime: { type: 'number', example: 3600 },
        version: { type: 'string', example: '1.0.0' },
        environment: { type: 'string', example: 'development' },
        services: {
          type: 'object',
          properties: {
            firebase: { type: 'string', example: 'healthy' },
            memory: { type: 'string', example: 'healthy' },
          },
        },
      },
    },
  })
  async check() {
    return this.healthService.getHealth();
  }

  @Get('ready')
  @Public()
  @ApiOperation({ summary: 'Check if application is ready to serve traffic' })
  @ApiResponse({
    status: 200,
    description: 'Application is ready',
  })
  @ApiResponse({
    status: 503,
    description: 'Application is not ready',
  })
  async ready(): Promise<{ status: string; timestamp: string }> {
    const isReady = await this.healthService.isReady();

    if (!isReady) {
      throw new Error('Application not ready');
    }

    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('live')
  @Public()
  @ApiOperation({ summary: 'Check if application is alive' })
  @ApiResponse({
    status: 200,
    description: 'Application is alive',
  })
  async live(): Promise<{ status: string; uptime: number; timestamp: string }> {
    return {
      status: 'alive',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('version')
  @Public()
  @ApiOperation({ summary: 'Get application version information' })
  @ApiResponse({
    status: 200,
    description: 'Version information retrieved successfully',
  })
  async version(): Promise<{
    version: string;
    name: string;
    description: string;
    nodeVersion: string;
    environment: string;
  }> {
    return this.healthService.getVersionInfo();
  }
}
