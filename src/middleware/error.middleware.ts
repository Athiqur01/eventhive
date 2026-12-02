import type { NextFunction, Request, Response } from "express";

export class AppError extends Error{
    public readonly statusCode: number;
    public readonly status: string;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number=500){
        super(message)
        this.statusCode=statusCode
        this.status= `${statusCode}`.startsWith("4")? "fail": "error"
        this.isOperational=true;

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
    status: error.status,
    message: error.message,
  })
}