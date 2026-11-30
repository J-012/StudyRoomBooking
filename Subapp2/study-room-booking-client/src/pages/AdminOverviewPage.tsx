import { Link } from 'react-router-dom'
import './AdminOverviewPage.css'

const sections = [
    {
        title: 'Rooms',
        path: '/rooms',
        description: 'Edit rooms, capacity, and assigned facilities.',
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21V9h6v12M8 6h.01M16 6h.01" /></svg>,
    },
    {
        title: 'Buildings',
        path: '/buildings',
        description: 'Keep locations and addresses up to date.',
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V5l8-2v18M13 21V9l6-2v14M8 8h2M8 12h2M8 16h2M16 12h1M16 16h1" /></svg>,
    },
    {
        title: 'Courses',
        path: '/courses',
        description: 'Manage course names and descriptions.',
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 6c-2.3-1.6-5-1.8-9-1v14c4-.8 6.7-.6 9 1 2.3-1.6 5-1.8 9-1V5c-4-.8-6.7-.6-9 1ZM12 6v14" /></svg>,
    },
    {
        title: 'Bookings',
        path: '/bookings',
        description: 'Find and edit study sessions across all rooms.',
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>,
    },
]

// Admin entry page with the same layout as the student overview, but with links to admin-only pages.
export default function AdminOverviewPage() {
    return (
        <main className="container py-4 py-lg-5">
            <section className="admin-overview mt-5" aria-labelledby="admin-manage-heading">
                <div className="mb-3">
                    <h1 id="admin-manage-heading" className="h4 fw-bold mb-1">Manage</h1>
                    <p className="text-secondary mb-0">Choose what you want to update.</p>
                </div>
                <div className="row g-3">
                    {sections.map(section => (
                        <div className="col-12 col-md-6" key={section.path}>
                            <Link className="admin-overview-link" to={section.path}>
                                <span className="admin-overview-link-top">
                                    <span className="admin-overview-icon">{section.icon}</span>
                                    <span className="admin-overview-arrow" aria-hidden="true">↗</span>
                                </span>
                                <strong>{section.title}</strong>
                                <span className="admin-overview-link-description">{section.description}</span>
                            </Link>
                        </div>
                    ))}
                </div>
            </section>
        </main>
    )
}
