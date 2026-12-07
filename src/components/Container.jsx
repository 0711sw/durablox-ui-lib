import React from "react";
import { ArrowPathIcon } from '@heroicons/react/24/outline';

export default function Container({ children, loading, message }) {
    const childrenArray = React.Children.toArray(children);

    const footer = childrenArray.find(child => {
        return React.isValidElement(child) && child.type === 'footer';
    });

    const body = childrenArray.filter(child => {
        return !React.isValidElement(child) || child.type !== 'footer';
    });

    return (
        <div className="flex items-stretch inset-0 bg-gray-50 min-h-screen p-4 xl:pt-10">
            {/* min-w-0 undoes the automatic minimum size of a flex item. Without it the column
                cannot shrink below the intrinsic width of its content and pushes past the
                padding at narrow viewports (WCAG 1.4.10). */}
            <div className="flex flex-col flex-1 min-w-0 max-w-7xl mx-auto gap-4 justify-between">
                <Body children={body} loading={loading} message={message} />
                <div>{footer}</div>
            </div>
        </div>
    );
}

function Body({loading, message, children}) {
    const busy = loading || !!message;

    return (
        <>
            {/* The status region stays mounted in every state on purpose. Assistive technology
                only announces changes inside live regions it already knows about, so a region
                that is inserted together with its text is easily missed. While there is nothing
                to report it collapses to a visually hidden, empty region. */}
            <div
                role="status"
                aria-live="polite"
                aria-busy={loading || undefined}
                className={busy ? "flex flex-col flex-1 justify-center items-center gap-4" : "sr-only"}
            >
                {loading && <ArrowPathIcon aria-hidden="true" className="h-12 w-12 animate-spin text-gray-400" />}
                {message && <p className="text-center text-lg text-gray-600">{message}</p>}
            </div>
            {!busy && <main className="flex flex-col gap-4">{children}</main>}
        </>
    );
}