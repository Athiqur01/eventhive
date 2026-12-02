import type { NextFunction, Request, Response } from "express";

export class AppError extends Error{
    public readonly statusCode: number;
    public readonly status: string;
    public readonly isOperational: boolean;
    public readonly details?: unknown;

    constructor(message: string, statusCode: number = 500, details?: unknown) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const globalErrorHandler=(err:unknown, req:Request, res:Response, next:NextFunction):void=>{
    if (res.headersSent) {
    return next(err);
  }

  const isOperational = err instanceof AppError;

  if (!isOperational) {
    console.error("Unexpected error:", err);
  }

  const error = isOperational
    ? err
    : new AppError("Internal Server Error", 500)

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    errors: error.details,
    
  })
}