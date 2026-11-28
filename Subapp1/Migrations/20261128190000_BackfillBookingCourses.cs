using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using StudyRoomBooking.Models;

namespace StudyRoomBooking.Mvc.Migrations;

[DbContext(typeof(StudyRoomDbContext))]
[Migration("20261128190000_BackfillBookingCourses")]
public sealed class BackfillBookingCourses : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            INSERT INTO BookingCourses (BookingId, CourseCode)
            SELECT b.BookingId, b.CourseCode
            FROM Bookings AS b
            WHERE b.CourseCode IS NOT NULL
              AND NOT EXISTS (
                  SELECT 1 FROM BookingCourses AS bc
                  WHERE bc.BookingId = b.BookingId AND bc.CourseCode = b.CourseCode
              );
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Keep user selections intact if this migration is rolled back.
    }
}
