export function generateICS(title, description, date = new Date()) {
    // Default to tomorrow 10 AM if no date provided
    const startDate = new Date(date);
    startDate.setDate(startDate.getDate() + 1);
    startDate.setHours(10, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setHours(13, 0, 0, 0); // 3 hour duration

    const formatDate = (date) => {
        return date.toISOString().replace(/-|:|\.\d+/g, '');
    };

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//LawAssist//Consumer Court Reminder//EN
BEGIN:VEVENT
UID:${Date.now()}@lawassist.ai
DTSTAMP:${formatDate(new Date())}
DTSTART:${formatDate(startDate)}
DTEND:${formatDate(endDate)}
SUMMARY:${title}
DESCRIPTION:${description}
LOCATION:Consumer Court
BEGIN:VALARM
TRIGGER:-PT24H
DESCRIPTION:Reminder for ${title}
ACTION:DISPLAY
END:VALARM
END:VEVENT
END:VCALENDAR`;

    return new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
}
