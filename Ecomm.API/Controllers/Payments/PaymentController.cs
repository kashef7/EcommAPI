using Ecomm.Application.UseCases.Abstraction.Payments;
using Ecomm.Infrastructure.Services.Implementation;
using Ecomm.Infrastructure.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Stripe;

namespace Ecomm.API.Controllers.Payments;

[ApiController]
[Authorize]
[Route("api/payments")]
public class PaymentController : ControllerBase
{
    private readonly IHandlePaymentResultUseCase _handlePaymentResultUseCase;
    private readonly StripeOptions _stripeOptions;
    private readonly ILogger<PaymentController> _logger;

    public PaymentController(
        IHandlePaymentResultUseCase handlePaymentResultUseCase,
        IOptions<StripeOptions> stripeOptions,
        ILogger<PaymentController> logger)
    {
        _handlePaymentResultUseCase = handlePaymentResultUseCase;
        _stripeOptions = stripeOptions.Value;
        _logger = logger;
    }

    [AllowAnonymous]
    [HttpPost("stripe-events")]
    public async Task<IActionResult> HandleStripeEvent()
    {
        using var reader = new StreamReader(Request.Body);
        var json = await reader.ReadToEndAsync();

        Event stripeEvent;
        try
        {
            stripeEvent = EventUtility.ConstructEvent(
                json,
                Request.Headers["Stripe-Signature"],
                _stripeOptions.WebhookSecret,
                throwOnApiVersionMismatch: false);
        }
        catch (StripeException ex)
        {
            _logger.LogWarning(ex, "Invalid Stripe webhook signature");
            return BadRequest();
        }

        if (stripeEvent.Data.Object is PaymentIntent intent)
        {
            switch (stripeEvent.Type)
            {
                case EventTypes.PaymentIntentSucceeded:
                    await _handlePaymentResultUseCase.ExecuteAsync(StripePaymentService.ProviderName, intent.Id, true);
                    break;
                case EventTypes.PaymentIntentCanceled:
                    await _handlePaymentResultUseCase.ExecuteAsync(StripePaymentService.ProviderName, intent.Id, false);
                    break;
                case EventTypes.PaymentIntentPaymentFailed:
                    _logger.LogInformation("Stripe payment failed for PaymentIntent {PaymentIntentId}", intent.Id);
                    break;
            }
        }

        return Ok();
    }
}
