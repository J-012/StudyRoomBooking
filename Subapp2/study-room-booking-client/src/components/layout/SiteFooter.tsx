import { Link } from 'react-router-dom'

/** Displays footer navigation for public and authenticated pages. */
export default function SiteFooter() {
    return (
        <footer className="footer">
            <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
                <div>© {new Date().getFullYear()} Study Room Booking</div>

                <div className="d-flex gap-4">
                    <Link to="/room-overview">Rooms</Link>
                    <Link to="/sessions">Rooms to join</Link>
                </div>
            </div>
        </footer>
    )
}
