using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ecomm.API.Controllers.Dashboard;

[ApiController]
[Authorize(Policy = "AdminOnly")]
[Route("api/admin/dashboard")]
public class AdminDashboardController : ControllerBase
{
    private readonly IGetDashboardStatsUseCase _getDashboardStatsUseCase;

    public AdminDashboardController(IGetDashboardStatsUseCase getDashboardStatsUseCase)
    {
        _getDashboardStatsUseCase = getDashboardStatsUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboardStats([FromQuery] DashboardQueryParamsDto queryParams)
    {
        var result = await _getDashboardStatsUseCase.ExecuteAsync(queryParams);
        return Ok(result);
    }
}
