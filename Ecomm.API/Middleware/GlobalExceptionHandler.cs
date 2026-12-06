using Ecomm.Application.Exceptions;
using Ecomm.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Ecomm.API.Middleware;

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var method = httpContext.Request.Method;
        var path = httpContext.Request.Path;

        var (statusCode, title) = exception switch
        {
            // 409 Conflict: Business state or uniqueness conflicts
            CategoryHasProductsException => (StatusCodes.Status409Conflict, "Category Has Products"),
            InsufficientStockException => (StatusCodes.Status409Conflict, "Insufficient Stock"),
            InvalidStatusTransitionException => (StatusCodes.Status409Conflict, "Invalid Status Transition"),
            EmailAlreadyExistsException => (StatusCodes.Status409Conflict, "Email Already Exists"),
            ProductConflictException => (StatusCodes.Status409Conflict, "Conflict"),
            InvalidCartException => (StatusCodes.Status409Conflict, "Invalid Cart"),
            OrderCannotBePaidException => (StatusCodes.Status409Conflict, "Order Cannot Be Paid"),
            PaymentCannotBePaidException => (StatusCodes.Status409Conflict, "Payment Cannot Be Paid"),
            TagAlreadyExistsException => (StatusCodes.Status409Conflict, "Tag Already Exists"),
            TagInUseException => (StatusCodes.Status409Conflict, "Tag In Use"),

            // 401 Unauthorized: All authentication & refresh token failures
            InvalidCredentialsException => (StatusCodes.Status401Unauthorized, "Invalid Credentials"),
            ExpiredRefreshTokenException => (StatusCodes.Status401Unauthorized, "Refresh Token Expired"),
            InvalidRefreshTokenException => (StatusCodes.Status401Unauthorized, "Invalid Refresh Token"),
            RefreshTokenNotFoundException => (StatusCodes.Status401Unauthorized, "Invalid Refresh Token"),

            // 404 Not Found: Missing domain resources
            CategoryNotFoundException => (StatusCodes.Status404NotFound, "Category Not Found"),
            VariantNotFoundException => (StatusCodes.Status404NotFound, "Variant Not Found"),
            ProductVariantNotFoundException => (StatusCodes.Status404NotFound, "Variant Not Found"),
            ProductOptionNotFoundException => (StatusCodes.Status404NotFound, "Product Option Not Found"),
            ProductOptionValueNotFoundException => (StatusCodes.Status404NotFound, "Product Option Value Not Found"),
            CartItemNotFoundException => (StatusCodes.Status404NotFound, "Cart Item Not Found"),
            UserNotFoundException => (StatusCodes.Status404NotFound, "User Not Found"),
            ProductNotFoundException => (StatusCodes.Status404NotFound, "Product Not Found"),
            OrderNotFoundException => (StatusCodes.Status404NotFound, "Order Not Found"),
            PaymentNotFoundException => (StatusCodes.Status404NotFound, "Payment Not Found"),
            TagNotFoundException => (StatusCodes.Status404NotFound, "Tag Not Found"),

            // 400 Bad Request: Domain validation rules (keep below specific subclasses if any inherit from DomainException)
            IncorrectPasswordException => (StatusCodes.Status400BadRequest, "Incorrect Password"),
            DomainException => (StatusCodes.Status400BadRequest, "Domain Validation Error"),
            EmptyCartException => (StatusCodes.Status400BadRequest, "Cart Is Empty"),

            // 409 Conflict: Concurrency / unique constraint violation
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Concurrency Conflict"),
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } => (StatusCodes.Status409Conflict, "Conflict"),

            // 500 Internal Server Error: Unhandled exceptions
            _ => (StatusCodes.Status500InternalServerError, "Internal Server Error")
        };

        if (statusCode == StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception | {Method} {Path}", method, path);
        }
        else
        {
            logger.LogWarning("Handled domain exception | {Method} {Path} | {ExceptionMessage}", method, path, exception.Message);
        }

        var detail = exception switch
        {
            DbUpdateConcurrencyException
                => "The data was changed by another request. Please reload and try again.",
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } }
                => "The request conflicted with another request. Please try again.",
            _ when statusCode == StatusCodes.Status500InternalServerError
                => "An unexpected error occurred. Please try again later.",
            _ => exception.Message
        };

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail
        };

        if (exception is InvalidCartException invalidCartException)
        {
            problemDetails.Extensions["issues"] = invalidCartException.Issues;
        }

        httpContext.Response.StatusCode = statusCode;
        await httpContext.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

        return true;
    }
}
