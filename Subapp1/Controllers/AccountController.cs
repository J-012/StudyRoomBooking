using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Services;

namespace StudyRoomBooking.Mvc.Controllers
{
    public class AccountController : Controller
    {
        private readonly IUserService _userService;

        public AccountController(IUserService userService)
        {
            _userService = userService;
        }

        // Log in.
        [HttpGet]
        public IActionResult Login(string? returnUrl = null)
        {
            returnUrl = GetLocalReturnUrl(returnUrl);
            if (User.Identity != null && User.Identity.IsAuthenticated)
            {
                return returnUrl is null ? RedirectToAction("Index", "Rooms") : LocalRedirect(returnUrl);
            }

            return RedirectToAction("Index", "Home", new { returnUrl });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Login(string userId, string password, string? returnUrl = null)
        {
            returnUrl = GetLocalReturnUrl(returnUrl);
            // Check the user's login details.
            var user = await _userService.AuthenticateAsync(userId, password);

            if (user is null)
            {
                TempData["LoginError"] = "Invalid username or password.";
                return RedirectToAction("Index", "Home", new { returnUrl });
            }

            // Add the user's details to the sign-in claims.
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Role, user.Role.ToString()),
            };

            var identity = new ClaimsIdentity(
                claims,
                CookieAuthenticationDefaults.AuthenticationScheme
            );
            // Sign in and create the auth cookie.
            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity)
            );

            return returnUrl is null ? RedirectToAction("Index", "Rooms") : LocalRedirect(returnUrl);
        }

        // Register a new user.

        [HttpGet]
        public IActionResult Register(string? returnUrl = null)
        {
            ViewBag.ReturnUrl = GetLocalReturnUrl(returnUrl);
            return View();
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Register(
            string userId,
            string name,
            string email,
            string password,
            string confirmPassword,
            string? returnUrl = null
        )
        {
            returnUrl = GetLocalReturnUrl(returnUrl);
            ViewBag.ReturnUrl = returnUrl;
            // Check the registration details.
            var result = await _userService.RegisterAsync(userId, name, password, email, confirmPassword);

            if (!result.Succeeded)
            {
                ViewBag.Error = result.ErrorMessage;
                ViewBag.Username = userId;
                ViewBag.Name = name;
                ViewBag.Email = email;
                return View();
            }

            TempData["LoginSuccess"] = "Account created successfully. You can now log in.";
            return RedirectToAction("Index", "Home", new { returnUrl });
        }

        // Sign out the user.

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

            return RedirectToAction("Index", "Home");
        }

        private string? GetLocalReturnUrl(string? returnUrl) =>
            !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl) ? returnUrl : null;

        // Show the access denied page.

        [HttpGet]
        public IActionResult AccessDenied()
        {
            return View();
        }
    }
}
