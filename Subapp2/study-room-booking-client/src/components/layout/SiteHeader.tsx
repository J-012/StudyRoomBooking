import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

/** Up to two initials for the avatar, e.g. "Ismail Hansen" → "IH". */
function initialsOf(name: string | null | undefined): string {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '?'
    const first = parts[0][0]
    const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
    return (first + last).toUpperCase()
}

/** Bootstrap classes for main navigation links; the current page is highlighted. */
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link ${isActive ? 'active fw-semibold text-dark' : 'text-secondary'}`

/**
 * Main navigation. Only the pages everyone uses are in the bar; personal
 * and admin pages are in the dropdown under the user's name.
 */
export default function SiteHeader() {
    const { isAuthenticated, isAdmin, fullName, logout } = useAuth()

    return (
        <header className="bg-white border-bottom sticky-top">
            <nav className="navbar navbar-expand-lg navbar-light py-3">
                <div className="container">
                    <Link className="navbar-brand fw-bold text-dark" to="/">
                        StudyRoomBooking
                    </Link>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#mainNav"
                        aria-controls="mainNav"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div className="collapse navbar-collapse" id="mainNav">
                        <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
                            {/* The room overview is public */}
                            <li className="nav-item">
                                <NavLink className={navLinkClass} to="/room-overview">
                                    Room overview
                                </NavLink>
                            </li>

                            {isAuthenticated && (
                                <li className="nav-item">
                                    <NavLink className={navLinkClass} to="/sessions">
                                        Open sessions
                                    </NavLink>
                                </li>
                            )}

                            {isAuthenticated ? (
                                <li className="nav-item dropdown ms-lg-2">
                                    <button
                                        type="button"
                                        className="btn btn-light border d-flex align-items-center gap-2 dropdown-toggle"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                    >
                                        <span
                                            className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-semibold"
                                            style={{ width: 28, height: 28, fontSize: '0.75rem' }}
                                            aria-hidden="true"
                                        >
                                            {initialsOf(fullName)}
                                        </span>
                                        <span className="small">{fullName}</span>
                                    </button>

                                    <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                                        <li>
                                            <span className="dropdown-item-text small text-secondary">
                                                Signed in as {isAdmin ? 'admin' : 'student'}
                                            </span>
                                        </li>
                                        <li><hr className="dropdown-divider" /></li>
                                        <li>
                                            <Link className="dropdown-item" to="/bookings">
                                                {isAdmin ? 'All bookings' : 'My bookings'}
                                            </Link>
                                        </li>
                                        {isAdmin && (
                                            <li>
                                                <Link className="dropdown-item" to="/admin">
                                                    Administration
                                                </Link>
                                            </li>
                                        )}
                                        <li><hr className="dropdown-divider" /></li>
                                        <li>
                                            <button type="button" className="dropdown-item text-danger" onClick={logout}>
                                                Log out
                                            </button>
                                        </li>
                                    </ul>
                                </li>
                            ) : (
                                <>
                                    <li className="nav-item mt-2 mt-lg-0">
                                        <Link className="btn btn-outline-dark px-3" to="/login">
                                            Log in
                                        </Link>
                                    </li>
                                    <li className="nav-item mt-2 mt-lg-0">
                                        <Link className="btn btn-primary px-3" to="/register">
                                            Register
                                        </Link>
                                    </li>
                                </>
                            )}
                        </ul>
                    </div>
                </div>
            </nav>
        </header>
    )
}
