using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StudyRoomBooking.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddBookingCourses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Preserve existing course associations before removing the old column.
            migrationBuilder.Sql("""
                CREATE TABLE "_BookingCourseTransfer" (
                    "StudySessionId" INTEGER NOT NULL,
                    "CourseCode" TEXT NOT NULL
                );
                """);

            migrationBuilder.Sql("""
                INSERT INTO "_BookingCourseTransfer"
                SELECT "Id", "CourseCode"
                FROM "StudySessions"
                WHERE "CourseCode" IS NOT NULL;
                """);

            migrationBuilder.DropForeignKey(
                name: "FK_StudySessions_Courses_CourseCode",
                table: "StudySessions");

            migrationBuilder.DropIndex(
                name: "IX_StudySessions_CourseCode",
                table: "StudySessions");

            migrationBuilder.DropColumn(
                name: "CourseCode",
                table: "StudySessions");

            migrationBuilder.CreateTable(
                name: "StudySessionCourses",
                columns: table => new
                {
                    StudySessionId = table.Column<int>(type: "INTEGER", nullable: false),
                    CourseCode = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudySessionCourses", x => new { x.StudySessionId, x.CourseCode });
                    table.ForeignKey(
                        name: "FK_StudySessionCourses_Courses_CourseCode",
                        column: x => x.CourseCode,
                        principalTable: "Courses",
                        principalColumn: "CourseCode",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StudySessionCourses_StudySessions_StudySessionId",
                        column: x => x.StudySessionId,
                        principalTable: "StudySessions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StudySessionCourses_CourseCode",
                table: "StudySessionCourses",
                column: "CourseCode");
            
            // Transfer existing course associations to the new join table.
            migrationBuilder.Sql("""
                INSERT INTO "StudySessionCourses"
                    ("StudySessionId", "CourseCode")
                SELECT "StudySessionId", "CourseCode"
                FROM "_BookingCourseTransfer";
                """);

            migrationBuilder.Sql("""
                DROP TABLE "_BookingCourseTransfer";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StudySessionCourses");

            migrationBuilder.AddColumn<string>(
                name: "CourseCode",
                table: "StudySessions",
                type: "TEXT",
                maxLength: 20,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_StudySessions_CourseCode",
                table: "StudySessions",
                column: "CourseCode");

            migrationBuilder.AddForeignKey(
                name: "FK_StudySessions_Courses_CourseCode",
                table: "StudySessions",
                column: "CourseCode",
                principalTable: "Courses",
                principalColumn: "CourseCode",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
