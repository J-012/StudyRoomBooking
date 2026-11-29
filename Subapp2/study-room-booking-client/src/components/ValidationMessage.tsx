interface ValidationMessageProps {
    id: string
    message: string
    className?: string
}

/** Keeps validation feedback visible and announces changes to assistive technology. */
export default function ValidationMessage({ id, message, className = 'small text-danger' }: ValidationMessageProps) {
    return <div id={id} className={message ? className : 'visually-hidden'} aria-live="polite">{message}</div>
}
