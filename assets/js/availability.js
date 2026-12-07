// Shared mock schedule. Stable per contractor/date; no real bookings or external calendars.
function isCalendarDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
}
function calendarToday() {
    const parts = new Intl.DateTimeFormat('en', {timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const part = name => parts.find(item=>item.type===name).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
}
function shiftCalendarDate(iso, days) {
    const date = new Date(iso + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
function shiftCalendarMonth(iso, months) {
    const date = new Date(iso + 'T12:00:00Z');
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const last = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
    date.setUTCDate(Math.min(day,last));
    return date.toISOString().slice(0,10);
}
function calendarDates(anchor, view) {
    if (!isCalendarDate(anchor)) throw new Error('Invalid calendar date');
    const date = new Date(anchor + 'T12:00:00Z');
    const first = view === 'month' ? anchor.slice(0,8)+'01' : shiftCalendarDate(anchor,-((date.getUTCDay()+6)%7));
    const count = view === 'month' ? new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate() : 7;
    return Array.from({length:count},(_,index)=>shiftCalendarDate(first,index));
}
function contractorAvailability(id, date) {
    if (!id || !isCalendarDate(date)) throw new Error('Contractor and valid date are required');
    let hash = 2166136261;
    for (const char of id + '|' + date) hash = Math.imul(hash ^ char.charCodeAt(0),16777619) >>> 0;
    const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
    const bookedShare = weekday === 5 || weekday === 6 ? 34 : weekday === 0 ? 24 : 14;
    return hash % 100 < bookedShare ? 'booked' : 'free';
}
