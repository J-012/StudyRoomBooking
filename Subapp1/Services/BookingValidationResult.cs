namespace StudyRoomBooking.Services;

// Collects field-level errors so the booking form can show each rule beside its input.
public sealed class BookingValidationResult
{
    private readonly List<ValidationError> _errors = new();

    public bool IsValid => _errors.Count == 0;

    public IReadOnlyList<ValidationError> Errors => _errors;

    public void AddError(string key, string message)
    {
        _errors.Add(new ValidationError(key, message));
    }
}
