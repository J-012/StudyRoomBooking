import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './AuthPage.css'

const steps = [
    ['01', 'Find the right room', 'Filter by building, capacity, date, time, and facilities.'],
    ['02', 'Meet your classmates', 'Join an existing study session or invite others to yours.'],
    ['03', 'Stay on track', 'Keep upcoming reservations and joined rooms in one place.'],
]

/** Shared login and registration layout, including the home-page room links. */
export default function AuthPageLayout({ children }: { children: ReactNode }) {
    return (
        <main className="auth-home">
            <div className="container auth-home-content">
                <div className="row g-5 align-items-center">
                    <section className="col-lg-6 auth-home-left">
                        <div className="auth-home-intro">
                            <h1 className="auth-home-title">Make space for better study days.</h1>
                            <p className="auth-home-lead">
                                Find a room that fits your plans, bring classmates together, and keep every study
                                session easy to find.
                            </p>
                            <div className="d-flex flex-wrap gap-3 auth-home-actions">
                                <Link className="btn btn-primary btn-lg" to="/room-overview">Find a room</Link>
                                <Link className="btn btn-rooms-to-join btn-lg" to="/sessions">Rooms to join</Link>
                            </div>
                        </div>

                        <section className="auth-home-steps" aria-label="How it works">
                            {steps.map(([number, title, description]) => (
                                <div className="auth-home-step" key={number}>
                                    <span className="auth-home-step-number" aria-hidden="true">{number}</span>
                                    <div>
                                        <h2>{title}</h2>
                                        <p>{description}</p>
                                    </div>
                                </div>
                            ))}
                        </section>
                    </section>

                    <div className="col-lg-6">
                        <section className="auth-home-panel">{children}</section>
                    </div>
                </div>
            </div>
        </main>
    )
}
