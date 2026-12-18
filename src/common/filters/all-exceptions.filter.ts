import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = HttpStatus.BAD_REQUEST,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof DomainError) {
      response.status(exception.status).json({
        error: {
          code: exception.code,
          message: exception.message,
        },
      } satisfies ErrorResponseBody);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();
      const body = this.formatHttpException(status, rawResponse, exception.message);
      response.status(status).json(body);
      return;
    }

    const message = exception instanceof Error ? exception.message : 'Unknown internal error';
    const stack = exception instanceof Error ? exception.stack : undefined;
    this.logger.error(`[${request.method} ${request.url}] ${message}`, stack);

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    } satisfies ErrorResponseBody);
  }

  private formatHttpException(status: number, raw: unknown, fallbackMessage: string): ErrorResponseBody {
    if (typeof raw === 'object' && raw !== null) {
      const record = raw as Record<string, unknown>;
      const rawMessage = record.message;
      if (Array.isArray(rawMessage)) {
        return {
          error: {
            code: this.statusToCode(status),
            message: 'Validation failed',
            details: rawMessage.map(String),
          },
        };
      }
      if (typeof rawMessage === 'string') {
        return {
          error: {
            code: this.statusToCode(status),
            message: rawMessage,
          },
        };
      }
    }

    return {
      error: {
        code: this.statusToCode(status),
        message: fallbackMessage,
      },
    };
  }

  private statusToCode(status: number): string {
    if (status === HttpStatus.BAD_REQUEST) return 'BAD_REQUEST';
    if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
    if (status === HttpStatus.CONFLICT) return 'CONFLICT';
    if (status === HttpStatus.TOO_MANY_REQUESTS) return 'TOO_MANY_REQUESTS';
    return `HTTP_${status}`;
  }
}
