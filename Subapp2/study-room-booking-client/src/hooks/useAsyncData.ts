import { useEffect, useMemo, useState } from 'react'
import { errorText } from '../utils/errorHandling'

interface LoadResult<T> {
    request: object
    data: T | null
    error: string
}

/** Loads data on mount and refresh, ignoring obsolete results. Pass a stable load function. */
export function useAsyncData<T>(load: () => Promise<T>, fallback: string) {
    const [revision, setRevision] = useState(0)
    const [result, setResult] = useState<LoadResult<T> | null>(null)

    const request = useMemo(() => ({ load, fallback, revision }), [load, fallback, revision])

    useEffect(() => {
        let cancelled = false
        request.load().then(data => {
            if (!cancelled) setResult({ request, data, error: '' })
        }).catch(error => {
            if (!cancelled) {
                setResult({ request, data: null, error: errorText(error, request.fallback) })
            }
        })
        return () => { cancelled = true }
    }, [request])

    // Previous data must not appear as a current result during a refresh.
    const current = result?.request === request ? result : null

    /** Requests a new load without treating a refresh failure as a mutation failure. */
    function refresh() {
        setRevision(value => value + 1)
    }

    return {
        data: current?.data ?? null,
        loading: current === null,
        error: current?.error ?? '',
        refresh,
    }
}
