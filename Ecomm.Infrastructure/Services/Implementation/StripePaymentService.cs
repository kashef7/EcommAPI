using Ecomm.Application.Dtos.Payment;
using Ecomm.Application.Services.Abstraction;
using Ecomm.Infrastructure.Settings;
using Microsoft.Extensions.Options;
using Stripe;

namespace Ecomm.Infrastructure.Services.Implementation;

public class StripePaymentService : IPaymentService
{
    public const string ProviderName = "Stripe";
    private readonly StripeClient _stripeClient;

    public StripePaymentService(IOptions<StripeOptions> stripeOptions)
    {
        _stripeClient = new StripeClient(stripeOptions.Value.SecretKey);
    }
    public async Task<PaymentInitiationResult> Initiate(PaymentRequestDto requestDto)
    {
        var options = new PaymentIntentCreateOptions
        {
            Amount = (long)Math.Round(requestDto.Amount * 100, MidpointRounding.AwayFromZero),
            Currency = requestDto.Currency.ToLowerInvariant(),
            AutomaticPaymentMethods = new PaymentIntentAutomaticPaymentMethodsOptions
            {
                Enabled = true,
                AllowRedirects = "never"
            },
            Metadata = new Dictionary<string, string>
            {
                ["orderId"] = requestDto.OrderId.ToString()
            }
        };

        var requestOptions = new RequestOptions { IdempotencyKey = $"order-{requestDto.OrderId}" };

        var intent = await new PaymentIntentService(_stripeClient).CreateAsync(options, requestOptions);
        
        return new PaymentInitiationResult(ProviderName, intent.Id, intent.ClientSecret);
    }

    public async Task<string?> GetClientSecretAsync(string providerReference)
    {
        var intent = await new PaymentIntentService(_stripeClient).GetAsync(providerReference);
        return intent.ClientSecret;
    }
}