import { Link } from 'react-router-dom'
import { getRooms } from '../api/roomsApi'
import { getBuildings } from '../api/buildingsApi'
import { getAmenities } from '../api/amenitiesApi'
import { getCourses } from '../api/coursesApi'
import { getBookings } from '../api/bookingsApi'
import { useAsyncData } from '../hooks/useAsyncData'

const sections = [
    { title: 'Rom', path: '/rooms', description: 'Administrer rom og kapasitet.' },
    { title: 'Bygg', path: '/buildings', description: 'Administrer bygninger og adresser.' },
    { title: 'Fasiliteter', path: '/amenities', description: 'Administrer tilgjengelige fasiliteter.' },
    { title: 'Emner', path: '/courses', description: 'Administrer emner som kan velges ved booking.' },
    { title: 'Bookinger', path: '/bookings', description: 'Se og administrer alle bookinger.' },
]

/** Uses existing admin-accessible API endpoints instead of duplicating data logic. */
async function loadCounts() {
    const results = await Promise.all([getRooms(), getBuildings(), getAmenities(), getCourses(), getBookings()])
    return results.map(items => items.length)
}

/** Central entry point for administrators. */
export default function AdminOverviewPage() {
    const { data, loading, error, refresh } = useAsyncData(loadCounts, 'Kunne ikke hente administrasjonsoversikten.')
    return (
        <main className="container py-5">
            <header className="mb-4">
                <span className="section-eyebrow">Admin</span>
                <h1 className="h2 fw-bold mt-1">Administrasjon</h1>
                <p className="text-secondary">Administrer ressurser og bookinger på ett sted.</p>
            </header>
            {error && <div className="error-message mb-4" role="alert">{error} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Prøv igjen</button></div>}
            <div className="row g-3">
                {sections.map((section, index) => (
                    <div className="col-12 col-md-6 col-lg-4" key={section.path}>
                        <article className="card card-body h-100 p-4">
                            <h2 className="h5">{section.title}</h2>
                            <p className="h3 fw-bold" aria-live="polite">{loading ? '…' : data?.[index] ?? '–'}</p>
                            <p className="text-secondary">{section.description}</p>
                            <Link to={section.path} className="btn btn-outline-dark mt-auto">Administrer {section.title.toLowerCase()}</Link>
                        </article>
                    </div>
                ))}
            </div>
        </main>
    )
}
