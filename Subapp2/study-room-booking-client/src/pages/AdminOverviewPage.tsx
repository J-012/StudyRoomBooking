import { Link } from 'react-router-dom'
import { getRooms } from '../api/roomsApi'
import { getBuildings } from '../api/buildingsApi'
import { getAmenities } from '../api/amenitiesApi'
import { getCourses } from '../api/coursesApi'
import { getBookings } from '../api/bookingsApi'
import { useAsyncData } from '../hooks/useAsyncData'

const sections = [
    { title: 'Rooms', path: '/rooms', description: 'Manage rooms and capacity.' },
    { title: 'Buildings', path: '/buildings', description: 'Manage buildings and addresses.' },
    { title: 'Facilities', path: '/amenities', description: 'Manage available facilities.' },
    { title: 'Courses', path: '/courses', description: 'Manage courses available for booking.' },
    { title: 'Bookings', path: '/bookings', description: 'View and manage all bookings.' },
]

/** Uses existing admin-accessible API endpoints instead of duplicating data logic. */
async function loadCounts() {
    const results = await Promise.all([getRooms(), getBuildings(), getAmenities(), getCourses(), getBookings()])
    return results.map(items => items.length)
}

/** Central entry point for administrators. */
export default function AdminOverviewPage() {
    const { data, loading, error, refresh } = useAsyncData(loadCounts, 'Could not load the administration overview.')
    return (
        <main className="container py-5">
            <header className="mb-4">
                <span className="section-eyebrow">Admin</span>
                <h1 className="h2 fw-bold mt-1">Administration</h1>
                <p className="text-secondary">Manage resources and bookings in one place.</p>
            </header>
            {error && <div className="error-message mb-4" role="alert">{error} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button></div>}
            <div className="row g-3">
                {sections.map((section, index) => (
                    <div className="col-12 col-md-6 col-lg-4" key={section.path}>
                        <article className="card card-body h-100 p-4">
                            <h2 className="h5">{section.title}</h2>
                            <p className="h3 fw-bold" aria-live="polite">{loading ? '…' : data?.[index] ?? '–'}</p>
                            <p className="text-secondary">{section.description}</p>
                            <Link to={section.path} className="btn btn-outline-dark mt-auto">Manage {section.title.toLowerCase()}</Link>
                        </article>
                    </div>
                ))}
            </div>
        </main>
    )
}
