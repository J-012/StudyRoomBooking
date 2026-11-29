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

        // LOGIN
        [HttpGet]
        public IActionResult Login()
        {
            if (User.Identity != null && User.Identity.IsAuthenticated)
            {
                return RedirectToAction("Index", "Rooms");
            }

            return RedirectToAction("Index", "Home");
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Login(string userId, string password)
        {
            // Authenticates the user
            var user = await _userService.AuthenticateAsync(userId, password);

            if (user is null)
            {
                TempData["LoginError"] = "Invalid username or password.";
                return RedirectToAction("Index", "Home");
            }

            // Creates user claims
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
            // Signs in the user and creates an authentication cookie
            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity)
            );

            return RedirectToAction("Index", "Rooms");
        }

        // REGISTER

        [HttpGet]
        public IActionResult Register()
        {
            return View();
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Register(
            string userId,
            string name,
            string email,
            string password,
            string confirmPassword
        )
        {  
            // Validates the users registration information
            var result = await _userService.RegisterAsync(userId, name, password, email, confirmPassword);

            if (!result.Succeeded)
            {
                ViewBag.Error = result.ErrorMessage;
                return View();
            }

            TempData["LoginSuccess"] = "Account created successfully. You can now log in.";
            return RedirectToAction("Index", "Home");
        }

        // LOGOUT

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

            return RedirectToAction("Index", "Home");
        }

        // ACCESS DENIED

        [HttpGet]
        public IActionResult AccessDenied()
        {
            return View();
        }
    }
}
