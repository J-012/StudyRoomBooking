using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using StudyRoomBooking.Models;

#nullable disable

namespace StudyRoomBooking.Mvc.Migrations;

[DbContext(typeof(StudyRoomDbContext))]
[Migration("20261129161500_SeedAdditionalRoomCatalog")]
public sealed class SeedAdditionalRoomCatalog : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            WITH candidates(Name, Address, SortOrder) AS (
                VALUES
                    ('Pilestredet 64', 'Pilestredet 64, Oslo', 1),
                    ('Pilestredet 66', 'Pilestredet 66, Oslo', 2),
                    ('Pilestredet 68', 'Pilestredet 68, Oslo', 3),
                    ('St. Olavs gate 34', 'St. Olavs gate 34, Oslo', 4)
            )
            INSERT INTO Buildings (Name, Address)
            SELECT c.Name, c.Address
            FROM candidates c
            WHERE NOT EXISTS (
                SELECT 1 FROM Buildings b WHERE b.Name = c.Name COLLATE NOCASE
            )
            ORDER BY c.SortOrder;
            """);

        migrationBuilder.Sql("""
            WITH candidates(BuildingName, RoomNumber, Capacity, SortOrder) AS (
                VALUES
                    ('Pilestredet 64', '101', 4, 1),
                    ('Pilestredet 64', '102', 6, 2),
                    ('Pilestredet 64', '201', 8, 3),
                    ('Pilestredet 64', '202', 12, 4),
                    ('Pilestredet 66', '101', 6, 5),
                    ('Pilestredet 66', '102', 8, 6),
                    ('Pilestredet 66', '201', 10, 7),
                    ('Pilestredet 66', '202', 12, 8),
                    ('Pilestredet 68', '101', 4, 9),
                    ('Pilestredet 68', '102', 8, 10),
                    ('Pilestredet 68', '201', 10, 11),
                    ('Pilestredet 68', '202', 12, 12),
                    ('St. Olavs gate 34', '101', 4, 13),
                    ('St. Olavs gate 34', '102', 8, 14),
                    ('St. Olavs gate 34', '201', 10, 15),
                    ('St. Olavs gate 34', '202', 12, 16)
            )
            INSERT INTO Rooms (BuildingId, RoomNumber, Capacity)
            SELECT b.Id, c.RoomNumber, c.Capacity
            FROM candidates c
            JOIN Buildings b ON b.Name = c.BuildingName COLLATE NOCASE
            WHERE NOT EXISTS (
                SELECT 1 FROM Rooms r
                WHERE r.BuildingId = b.Id AND r.RoomNumber = c.RoomNumber
            )
            ORDER BY c.SortOrder;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Keep catalog records: bookings may now reference these rooms.
    }
}
