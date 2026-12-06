using Ecomm.Application.Dtos.Payment;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.Services.Abstraction;
using Ecomm.Domain.Entities.Payments;
using Ecomm.Application.UseCases.Abstraction.Payments;
using Ecomm.Domain.Enums;

using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Payments;

public class InitiatePaymentUseCase : IInitiatePaymentUseCase
{
    private readonly IUserRepo _userRepo;
    private readonly IPaymentRepo _paymentRepo;
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<InitiatePaymentUseCase> _logger;
    private readonly IPaymentService _paymentService;

    public InitiatePaymentUseCase(IUserRepo userRepo, IPaymentRepo paymentRepo, IOrderRepo orderRepo,IPaymentService paymentService,
        ILogger<InitiatePaymentUseCase> logger)
    {
        _userRepo = userRepo;
        _paymentRepo = paymentRepo;
        _orderRepo = orderRepo;
        _paymentService = paymentService;
        _logger = logger;
    }
    
    public async Task<PaymentInitiatedDto> ExecuteAsync(Guid userId, Guid orderId)
    {
        var user = await _userRepo.GetUserByIdAsync(userId);
        if (user == null)
        {
            _logger.LogWarning("User with id: {UserId} not found", userId);
            throw new UserNotFoundException();
        }

        var order = await _orderRepo.GetByIdAndUserIdAsync(orderId, userId);
        if (order == null)
        {
            _logger.LogWarning("Order with id: {OrderId} not found", orderId);
            throw new OrderNotFoundException();
        }

        if (order.Status != OrderStatus.PendingPayment)
        {
            _logger.LogWarning("Order with id: {OrderId} can not be paid", orderId);
            throw new OrderCannotBePaidException();
        }
        var payment = await _paymentRepo.GetByOrderIdAsync(orderId);
        if (payment != null && payment.Status == PaymentStatus.Pending)
        {
            var newClientSecret = await _paymentService.GetClientSecretAsync(payment.ProviderReference);
            _logger.LogInformation("Payment with id: {PaymentId} is already pending", payment.Id);
            return new PaymentInitiatedDto(payment.Id, orderId,payment.Provider,payment.ProviderReference,newClientSecret);
        }else if (payment != null && payment.Status != PaymentStatus.Pending)
        {
            _logger.LogWarning("Payment with id: {PaymentId} can not be paid", payment.Id);
            throw new PaymentCannotBePaidException();
        }

        const string currency = "egp"; //currency hardcoded for now
        var paymentResult = await _paymentService.Initiate(new PaymentRequestDto(orderId, order.Total, currency));
        var newPayment = new Payment(order,currency,paymentResult.Provider,paymentResult.ProviderRef);
        await _paymentRepo.AddPaymentAsync(newPayment);
        await _paymentRepo.SaveChangesAsync();
        _logger.LogInformation("Payment with id: {PaymentId} has been initiated", newPayment.Id);
        return new PaymentInitiatedDto(newPayment.Id, orderId,newPayment.Provider,newPayment.ProviderReference,paymentResult.ClientSecret);
    }
}