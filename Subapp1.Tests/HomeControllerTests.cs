using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Moq;
using StudyRoomBooking.Mvc.Controllers;
using Xunit;

namespace Subapp1.Tests;

public class HomeControllerTests
{
    [Fact]
    public void Index_WhenAnonymous_ShowsHomeView()
    {
        var controller = CreateController(new ClaimsPrincipal(new ClaimsIdentity()));

        var result = controller.Index();

        var view = Assert.IsType<ViewResult>(result);
        Assert.Null(view.ViewName);
    }

    [Fact]
    public void Index_WhenAuthenticated_RedirectsToRooms()
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "student1")],
            authenticationType: "test");
        var controller = CreateController(new ClaimsPrincipal(identity));

        var result = controller.Index();

        var redirect = Assert.IsType<RedirectToActionResult>(result);
        Assert.Equal("Index", redirect.ActionName);
        Assert.Equal("Rooms", redirect.ControllerName);
    }

    private static HomeController CreateController(ClaimsPrincipal user)
    {
        var httpContext = new DefaultHttpContext { User = user };
        var controller = new HomeController
        {
            ControllerContext = new ControllerContext { HttpContext = httpContext },
            TempData = new TempDataDictionary(
                httpContext,
                Mock.Of<ITempDataProvider>())
        };

        return controller;
    }
}
