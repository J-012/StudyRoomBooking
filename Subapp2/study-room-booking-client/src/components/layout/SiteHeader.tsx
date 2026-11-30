import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

// Main navigation matches the MVC header while keeping client-side routing.
export default function SiteHeader() {
  const { isAuthenticated, isAdmin, fullName, userId, logout } = useAuth();

  return (
    <header className="site-header sticky-top">
      <nav className="navbar navbar-expand-lg" aria-label="Main navigation">
        <div className="container">
          <Link
            className="navbar-brand site-brand"
            to="/"
            aria-label="Study Room Booking home"
          >
            Study Room Booking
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
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNav">
            <div className="site-header-actions d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 mt-3 mt-lg-0 ms-lg-auto">
              <div className="navbar-nav site-main-links">
                <NavLink className="nav-link" to="/room-overview">
                  Find a room
                </NavLink>
                <NavLink className="nav-link" to="/sessions">
                  Rooms to join
                </NavLink>
              </div>

              {isAuthenticated ? (
                // User is logged in, droppdown show user settings only shows admin links if the user is an admin.
                <div className="dropdown">
                  <button
                    type="button"
                    className="btn btn-outline-secondary dropdown-toggle w-100"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {fullName ?? userId ?? "Account"}
                  </button>
                  <ul className="dropdown-menu dropdown-menu-lg-end">
                    <li>
                      <span className="dropdown-item-text small text-secondary">
                        Signed in as {userId ?? fullName}
                      </span>
                    </li>
                    {isAdmin && (
                      <>
                        <li>
                          <hr className="dropdown-divider" />
                        </li>
                        <li>
                          <NavLink className="dropdown-item" to="/admin">
                            Admin overview
                          </NavLink>
                        </li>
                      </>
                    )}
                    <li>
                      <NavLink className="dropdown-item" to="/bookings">
                        {isAdmin ? "All bookings" : "My bookings"}
                      </NavLink>
                    </li>
                    {!isAdmin && (
                      <li>
                        <NavLink className="dropdown-item" to="/joined-rooms">
                          Joined rooms
                        </NavLink>
                      </li>
                    )}

                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={logout}
                      >
                        Log out
                      </button>
                    </li>
                  </ul>
                </div>
              ) : (
                // User is not logged in, show login and register links
                <div className="d-flex flex-column flex-lg-row gap-2">
                  <Link className="btn btn-outline-secondary" to="/">
                    Log in
                  </Link>
                  <Link className="btn btn-primary" to="/register">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
