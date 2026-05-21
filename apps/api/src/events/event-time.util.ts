export function eventEndTime(event: { startsAt: Date; endsAt: Date | null }): Date {
    return event.endsAt ?? event.startsAt;
}

export function isPastEvent(event: { startsAt: Date; endsAt: Date | null }): boolean {
    return eventEndTime(event).getTime() < Date.now();
}

export function isRegistrationOpen(event: { startsAt: Date; endsAt: Date | null }): boolean {
    return !isPastEvent(event);
}
