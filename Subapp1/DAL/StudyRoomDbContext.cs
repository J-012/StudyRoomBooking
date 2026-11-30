using Microsoft.EntityFrameworkCore;

namespace StudyRoomBooking.Models
{
    public class StudyRoomDbContext : DbContext
    {
        public StudyRoomDbContext(DbContextOptions<StudyRoomDbContext> options)
            : base(options) { }

        public DbSet<Room> Rooms { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Booking> Bookings { get; set; }

        public DbSet<Participant> Participants { get; set; } = null!;

        public DbSet<BookingParticipant> BookingParticipants { get; set; } = null!;
        public DbSet<BookingCourse> BookingCourses => Set<BookingCourse>();
        public DbSet<Building> Buildings => Set<Building>();
        public DbSet<Amenity> Amenities => Set<Amenity>();
        public DbSet<RoomAmenity> RoomAmenities => Set<RoomAmenity>();
        public DbSet<Course> Courses { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Store role names as text.
            modelBuilder
                .Entity<User>()
                .Property(user => user.Role)
                .HasConversion<string>()
                .HasMaxLength(20);

            // Add starter rooms to a new database.
            modelBuilder
                .Entity<Room>()
                .HasData(
                    new Room
                    {
                        Id = 1,
                        RoomNumber = "101",
                        BuildingId = 1,
                        Capacity = 6,
                    },
                    new Room
                    {
                        Id = 2,
                        RoomNumber = "102",
                        BuildingId = 1,
                        Capacity = 6,
                    },
                    new Room
                    {
                        Id = 3,
                        RoomNumber = "103",
                        BuildingId = 1,
                        Capacity = 12,
                    },
                    new Room
                    {
                        Id = 4,
                        RoomNumber = "201",
                        BuildingId = 1,
                        Capacity = 6,
                    },
                    new Room
                    {
                        Id = 5,
                        RoomNumber = "202",
                        BuildingId = 1,
                        Capacity = 6,
                    },
                    new Room
                    {
                        Id = 6,
                        RoomNumber = "101",
                        BuildingId = 2,
                        Capacity = 8,
                    },
                    new Room
                    {
                        Id = 7,
                        RoomNumber = "102",
                        BuildingId = 2,
                        Capacity = 8,
                    }
                );

            modelBuilder.Entity<Building>(entity =>
            {
                // Building names must be unique.
                entity.HasIndex(b => b.Name).IsUnique();
                // Keep buildings that still have rooms.
                entity.HasMany(b => b.Rooms).WithOne(r => r.Building)
                    .HasForeignKey(r => r.BuildingId).OnDelete(DeleteBehavior.Restrict);
            });

            // Each facility has a unique name.
            modelBuilder.Entity<Amenity>().HasIndex(a => a.Name).IsUnique();
            // Link rooms and facilities; remove links when either one is deleted.
            modelBuilder.Entity<RoomAmenity>(entity =>
            {
                entity.HasKey(ra => new { ra.RoomId, ra.AmenityId });
                entity.HasOne(ra => ra.Room).WithMany(r => r.RoomAmenities)
                    .HasForeignKey(ra => ra.RoomId).OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(ra => ra.Amenity).WithMany(a => a.RoomAmenities)
                    .HasForeignKey(ra => ra.AmenityId).OnDelete(DeleteBehavior.Cascade);
            });

            // Keep users while their bookings still refer to them.
            modelBuilder
                .Entity<Booking>()
                .HasOne(booking => booking.User)
                .WithMany(user => user.Bookings)
                .HasForeignKey(booking => booking.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Keep rooms while bookings still refer to them.
            modelBuilder
                .Entity<Booking>()
                .HasOne(booking => booking.Room)
                .WithMany(room => room.Bookings)
                .HasForeignKey(booking => booking.RoomId)
                .OnDelete(DeleteBehavior.Restrict);

            // Use the course code as the course ID.
            modelBuilder.Entity<Course>().HasKey(c => c.CourseCode);

            // Keep courses while bookings still refer to them.
            modelBuilder
                .Entity<Booking>()
                .HasOne(b => b.Course)
                .WithMany(c => c.Bookings)
                .HasForeignKey(b => b.CourseCode)
                .OnDelete(DeleteBehavior.Restrict);

            // This key prevents duplicate course links for one booking.
            modelBuilder.Entity<BookingCourse>(entity =>
            {
                entity.HasKey(link => new { link.BookingId, link.CourseCode });
                entity.HasOne(link => link.Booking).WithMany(booking => booking.BookingCourses)
                    .HasForeignKey(link => link.BookingId).OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(link => link.Course).WithMany(course => course.BookingCourses)
                    .HasForeignKey(link => link.CourseCode).OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<Participant>(entity =>
            {
                entity.HasKey(p => p.ParticipantId);

                // A user can have only one participant profile.
                entity.HasIndex(p => p.UserId).IsUnique();

                entity
                    .HasOne(p => p.User)
                    .WithOne(u => u.Participant)
                    .HasForeignKey<Participant>(p => p.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<BookingParticipant>(entity =>
            {
                // A participant can join each booking only once.
                entity.HasKey(bp => new { bp.BookingId, bp.ParticipantId });

                entity
                    .HasOne(bp => bp.Booking)
                    .WithMany(b => b.Participants)
                    .HasForeignKey(bp => bp.BookingId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity
                    .HasOne(bp => bp.Participant)
                    .WithMany(p => p.BookingParticipants)
                    .HasForeignKey(bp => bp.ParticipantId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
            // Make new bookings public by default.
            modelBuilder.Entity<Booking>()
                .Property(booking => booking.IsPublic)
                .HasDefaultValue(true);
        }
    }
}
