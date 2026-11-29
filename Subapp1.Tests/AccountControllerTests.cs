using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using StudyRoomBooking.Mvc.Controllers;
using StudyRoomBooking.Services;
using Xunit;

namespace Subapp1.Tests;

public class AccountControllerTests
{
    [Fact]
    public void Login_WhenAnonymous_RedirectsToHome()
    {
        var controller = new AccountController(Mock.Of<IUserService>());
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity())
            }
        };

        var result = controller.Login();

        var redirect = Assert.IsType<RedirectToActionResult>(result);
        Assert.Equal("Index", redirect.ActionName);
        Assert.Equal("Home", redirect.ControllerName);
    }

    [Fact]
    public void Login_WhenAuthenticated_RedirectsToRooms()
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "student1")],
            authenticationType: "test");
        var controller = new AccountController(Mock.Of<IUserService>());
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(identity)
            }
        };

        var result = controller.Login();

        var redirect = Assert.IsType<RedirectToActionResult>(result);
        Assert.Equal("Index", redirect.ActionName);
        Assert.Equal("Rooms", redirect.ControllerName);
    }
}
