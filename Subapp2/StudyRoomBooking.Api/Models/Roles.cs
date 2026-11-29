namespace StudyRoomBooking.Api.Models;

// Role names used by authorization attributes and Identity.
public static class Roles
{
    public const string Admin = "Admin";
    public const string Student = "Student";

    public static readonly string[] All = { Admin, Student };
}
