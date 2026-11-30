using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Mvc.Models;

namespace StudyRoomBooking.Mvc.Controllers;

public class HomeController : Controller
{
    // GET: /Home/Index
    public IActionResult Index(string? returnUrl = null)
    {
        returnUrl = !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl) ? returnUrl : null;
        if (User.Identity?.IsAuthenticated == true)
        {
            return returnUrl is null ? RedirectToAction("Index", "Rooms") : LocalRedirect(returnUrl);
        }

        ViewBag.ReturnUrl = returnUrl;
        ViewBag.Error = TempData["LoginError"];
        ViewBag.Success = TempData["LoginSuccess"];

        return View();
    }
    // GET: /Home/Privacy
    public IActionResult Privacy()
    {
        return View();
    }

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
    }
}
