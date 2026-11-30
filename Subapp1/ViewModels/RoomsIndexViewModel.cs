using System.ComponentModel.DataAnnotations;
using StudyRoomBooking.Models;
using StudyRoomBooking.Services;

namespace StudyRoomBooking.ViewModels;

public class RoomsIndexViewModel
{
    public RoomsIndexViewModel()
    {
        var now = DateTime.Now;
        var currentMinute = new DateTime(now.Year, now.Month, now.Day, now.Hour, now.Minute, 0);
        // Use the next time slot so it does not pass during the first search.
        var minutesToNextQuarter = BookingRules.SlotMinutes - currentMinute.Minute % BookingRules.SlotMinutes;

        var start = currentMinute.AddMinutes(minutesToNextQuarter);
        var end = start.AddHours(1);

        if (end.Date != start.Date)
        {
            start = start.Date.AddDays(1);
            end = start.AddHours(1);
        }

        Date = start.Date;
        StartTime = start.TimeOfDay;
        EndTime = end.TimeOfDay;
    }

    public string? SearchTerm { get; set; }
    public string? Building { get; set; }
    [Range(1, 100, ErrorMessage = "Enter a whole number between 1 and 100 seats, or leave the field empty.")]
    public int? MinCapacity { get; set; }

    public DateTime Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }

    // Allowed values: all, available, booked.
    public string Status { get; set; } = "all";

    public List<Room> Rooms { get; set; } = new();
    public List<string> Buildings { get; set; } = new();
}
