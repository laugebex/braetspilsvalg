const { getPoll, json } = require('../lib/shared');

function utcStamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function localStart(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) throw new Error('Invalid date or time');
  const target = Date.parse(date + 'T' + time + ':00Z');
  if (!Number.isFinite(target)) throw new Error('Invalid date or time');
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Europe/Copenhagen', year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
  });
  let instant = target;
  for (let i=0; i<4; i++) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
    const represented = Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second);
    if (represented === target) return new Date(instant);
    instant += target - represented;
  }
  throw new Error('Invalid local time');
}

function icalText(value) {
  return String(value || '').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET') return json(res,405,{error:'Method not allowed'});
  const poll = getPoll(req.query?.pollId);
  if (!poll || !poll.date || !poll.time) return json(res,404,{error:'Spilledatoen er ikke fastlagt.'});
  try {
    const start = localStart(poll.date,poll.time);
    const end = poll.endTime ? localStart(poll.date,poll.endTime) : null;
    if (end && end <= start) throw new Error('Invalid end time');
    const location = poll.host ? 'Hos ' + poll.host : '';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Braetspilsvalg//Spilleaften//DA',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:braetspilsvalg-' + poll.id + '@braetspilsvalg-rg-ae2c.vercel.app',
      'DTSTAMP:' + utcStamp(new Date()),
      'DTSTART:' + utcStamp(start),
      ...(end ? ['DTEND:' + utcStamp(end)] : []),
      'SUMMARY:' + icalText('Brætspil' + (location ? ' – ' + location : '')),
      ...(location ? ['LOCATION:' + icalText(location)] : []),
      'DESCRIPTION:' + icalText('Afstemning: https://tinyurl.com/spilvalg'),
      'URL:https://braetspilsvalg-rg-ae2c.vercel.app/',
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ];
    res.statusCode = 200;
    res.setHeader('Content-Type','text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition','attachment; filename="braetspil-' + poll.date + '.ics"');
    res.setHeader('Cache-Control','no-store');
    return res.end(lines.join('\r\n'));
  } catch (error) {
    return json(res,500,{error:'Kunne ikke oprette kalenderaftalen.'});
  }
};
