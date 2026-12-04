import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiProperty,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  success!: boolean;

  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({
    type: [String],
    example: ['Validation failed for one or more request fields.'],
  })
  message!: string[];

  @ApiProperty({ example: '2026-12-04T16:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/api/v1/resource' })
  path!: string;
}

export function ApiValidationErrorResponse(
  description = 'Invalid request payload, query parameters, or path parameters.',
) {
  return ApiBadRequestResponse({
    description,
    type: ApiErrorResponseDto,
  });
}

export function ApiAuthErrors(includeForbidden = true) {
  const decorators = [
    ApiUnauthorizedResponse({
      description: 'Missing, expired, or invalid authentication credentials.',
      type: ApiErrorResponseDto,
    }),
  ];

  if (includeForbidden) {
    decorators.push(
      ApiForbiddenResponse({
        description:
          'Authenticated user lacks the required role, permission, or resource ownership.',
        type: ApiErrorResponseDto,
      }),
    );
  }

  return applyDecorators(...decorators);
}

export function ApiNotFoundError(
  description = 'Requested resource not found.',
) {
  return ApiNotFoundResponse({
    description,
    type: ApiErrorResponseDto,
  });
}

export function ApiConflictError(
  description = 'Request conflicts with current resource state.',
) {
  return ApiConflictResponse({
    description,
    type: ApiErrorResponseDto,
  });
}

export function ApiRateLimitError(
  description = 'Rate limit exceeded. Retry after the throttle window expires.',
) {
  return ApiTooManyRequestsResponse({
    description,
    type: ApiErrorResponseDto,
  });
}
