import { useEffect, useState } from 'react'

/** Keeps time-dependent status labels current without reading the clock during render. */
export function useCurrentTime(intervalMs = 30_000): number {
    const [now, setNow] = useState(Date.now)
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
        return () => window.clearInterval(timer)
    }, [intervalMs])
    return now
}
