import { useState, useRef, useLayoutEffect, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';

// Grace period that lets the pointer travel from the trigger across to the tooltip without it
// closing underneath. WCAG 1.4.13 requires hover-triggered content to stay reachable.
const CLOSE_DELAY_MS = 120;

export default function Tooltip({ children, tooltip }) {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);
    const tooltipRef = useRef(null);
    const closeTimer = useRef(null);
    const tooltipId = useId();

    const updatePosition = useCallback(() => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setCoords({
                top: rect.top - 8,
                left: rect.left + rect.width / 2,
            });
        }
    }, []);

    const cancelClose = useCallback(() => {
        if (closeTimer.current) {
            clearTimeout(closeTimer.current);
            closeTimer.current = null;
        }
    }, []);

    const show = useCallback(() => {
        cancelClose();
        updatePosition();
        setOpen(true);
    }, [cancelClose, updatePosition]);

    // Closing is deferred so the pointer can reach the tooltip itself; entering the tooltip
    // cancels the pending close again.
    const scheduleClose = useCallback(() => {
        cancelClose();
        closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
    }, [cancelClose]);

    const clampToViewport = useCallback(() => {
        if (!tooltipRef.current) {
            return;
        }
        const el = tooltipRef.current;
        const rect = el.getBoundingClientRect();
        const pad = 8;

        if (rect.right > window.innerWidth) {
            el.style.left = (window.innerWidth - rect.width - pad) + 'px';
            el.style.transform = 'translateY(-100%)';
        }
        if (rect.left < 0) {
            el.style.left = pad + 'px';
            el.style.transform = 'translateY(-100%)';
        }
    }, []);

    useLayoutEffect(() => {
        if (open) {
            clampToViewport();
        }
    }, [open, coords, clampToViewport]);

    useEffect(() => cancelClose, [cancelClose]);

    useEffect(() => {
        if (!open) {
            return;
        }

        function onPointerDown(e) {
            if (triggerRef.current && !triggerRef.current.contains(e.target)
                && tooltipRef.current && !tooltipRef.current.contains(e.target)) {
                setOpen(false);
            }
        }

        // WCAG 1.4.13 "Dismissible": the tooltip has to go away without moving the pointer
        // or the focus.
        function onKeyDown(e) {
            if (e.key === 'Escape') {
                cancelClose();
                setOpen(false);
            }
        }

        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open, cancelClose]);

    if (!tooltip) {
        return <div className="relative inline-block">{children}</div>;
    }

    return (
        <button
            type="button"
            ref={triggerRef}
            className="relative inline-block cursor-pointer text-left"
            aria-describedby={open ? tooltipId : undefined}
            onMouseEnter={show}
            onMouseLeave={scheduleClose}
            onFocus={show}
            onBlur={scheduleClose}
            onClick={() => (open ? setOpen(false) : show())}
        >
            {children}
            {open && createPortal(
                <div
                    ref={tooltipRef}
                    id={tooltipId}
                    role="tooltip"
                    className="fixed z-50 rounded bg-gray-800 px-3 py-2 text-sm text-white shadow-lg"
                    style={{
                        top: coords.top,
                        left: coords.left,
                        transform: 'translate(-50%, -100%)',
                        maxWidth: 'min(90vw, 400px)',
                    }}
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                >
                    {tooltip}
                </div>,
                document.body
            )}
        </button>
    );
}
