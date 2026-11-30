using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Api.Models;

namespace StudyRoomBooking.Api.DAL;
public static class DatabaseInitializer
{
    // Initializes the database, applies migrations, and seeds roles and an admin user in development.
    public static async Task InitializeAsync(IServiceProvider services, IHostEnvironment environment)
    {
        using IServiceScope scope = services.CreateScope();
        StudyRoomBookingDbContext context =
            scope.ServiceProvider.GetRequiredService<StudyRoomBookingDbContext>();

        await context.Database.MigrateAsync();

        RoleManager<IdentityRole> roleManager =
            scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        foreach (string role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                EnsureSucceeded(await roleManager.CreateAsync(new IdentityRole(role)));
            }
        }

        UserManager<ApplicationUser> userManager =
            scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        // The seeded administrator is for the local exam demonstration only.
        if (!environment.IsDevelopment()) return;

        string adminEmail = "admin@studyroombooking.no";

        if (await userManager.FindByEmailAsync(adminEmail) == null)
        {
            ApplicationUser adminUser = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "Admin",
                StudentNumber = "ADMIN"
            };

            IdentityResult result =
                await userManager.CreateAsync(adminUser, "Admin123");

            EnsureSucceeded(result);
            EnsureSucceeded(await userManager.AddToRoleAsync(adminUser, Roles.Admin));
        }
    }
    // Throws an exception if the IdentityResult is not successful.
    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(error => error.Description)));
    }
}
