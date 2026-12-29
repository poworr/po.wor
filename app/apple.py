# apple.py: reads and writes Apple Calendar and Reminders for the notebook.
# js/apple.js decides what to change; this file only does it, through EventKit (Apple's own kit for both apps).
# Days are "2026-12-16", times are minutes from midnight (18:00 = 1080), None: no time.

import json
import threading
from datetime import datetime, timedelta

import objc
from Foundation import NSCalendar, NSDate, NSDateComponents

objc.loadBundle("EventKit", globals(), "/System/Library/Frameworks/EventKit.framework")

NAME = "po.wor"                      # the calendar and the list for what you write in po.wor
EVENT, REMINDER = 0, 1
KINDS = {"event": EVENT, "task": REMINDER}
ONLY_THIS = 0                        # of a repeating event: this one, not the later ones
NO_NUMBER = 2 ** 63 - 1              # Apple's "not set" in a date
WAIT = 20                            # seconds for Apple to answer


# ===== Tell Python what these Apple calls look like =====
def _block(*types):
    return {"callable": {"retval": {"type": b"v"}, "arguments": dict(enumerate([{"type": b"^v"}, *({"type": t} for t in types)]))}}


for _sel in (b"requestFullAccessToEventsWithCompletion:", b"requestFullAccessToRemindersWithCompletion:"):
    objc.registerMetaDataForSelector(b"EKEventStore", _sel, {"arguments": {2: _block(objc._C_NSBOOL, b"@")}})
objc.registerMetaDataForSelector(b"EKEventStore", b"fetchRemindersMatchingPredicate:completion:", {"arguments": {3: _block(b"@")}})
for _sel in (b"saveEvent:span:error:", b"removeEvent:span:error:", b"saveReminder:commit:error:",
             b"removeReminder:commit:error:", b"saveCalendar:commit:error:"):
    objc.registerMetaDataForSelector(b"EKEventStore", _sel, {"arguments": {4: {"type_modifier": b"o"}}})

_store = EKEventStore.alloc().init()
_lock = threading.Lock()             # one at a time


def answer(job, *args):
    """Run a job and give the page its answer as text. A problem is an answer too, never an empty list."""
    with _lock:
        try:
            return json.dumps(job(*args))
        except Exception as problem:
            return json.dumps({"error": str(problem) or type(problem).__name__})


# ===== Permission =====
def _allowed(kind):
    return EKEventStore.authorizationStatusForEntityType_(kind) == 3   # 3: full access


def _check():
    for kind, name in ((EVENT, "Calendars"), (REMINDER, "Reminders")):
        if not _allowed(kind):
            raise PermissionError(f"not allowed yet: System Settings → Privacy & Security → {name} → Notebook")


def allow():
    for kind, ask in ((EVENT, _store.requestFullAccessToEventsWithCompletion_), (REMINDER, _store.requestFullAccessToRemindersWithCompletion_)):
        if _allowed(kind):
            continue
        done = threading.Event()
        ask(lambda ok, error: done.set())
        done.wait(300)               # you may take a while to answer
    _check()
    _store.reset()                   # what it read before you said yes was empty
    return {"ok": True}


# ===== Reading =====
def _lists(kind):
    return list(_store.calendarsForEntityType_(kind) or [])


def _moment(date):                   # Apple's date → Python's, in this Mac's time
    return datetime.fromtimestamp(date.timeIntervalSince1970())


def _apple_date(when):
    return NSDate.dateWithTimeIntervalSince1970_(when.timestamp())


def _day(when):
    return when.strftime("%Y-%m-%d")


def _minutes(when):
    return when.hour * 60 + when.minute


def _changed(thing):
    date = thing.lastModifiedDate()
    return int(date.timeIntervalSince1970() * 1000) if date else 0


def _event(e):
    start, end = _moment(e.startDate()), _moment(e.endDate())
    repeats = bool(e.hasRecurrenceRules()) or bool(e.isDetached())
    first = e.occurrenceDate() if repeats else None
    timed = not e.isAllDay()
    return {
        "key": e.eventIdentifier() + ("|" + _day(_moment(first)) if first else ""), "id": e.eventIdentifier(),
        "list": e.calendar().calendarIdentifier(), "kind": "event", "title": str(e.title() or ""), "day": _day(start),
        "start": _minutes(start) if timed else None,
        "end": _minutes(end) if timed and _day(end) == _day(start) and end > start else None,
        "done": False, "locked": repeats or not e.calendar().allowsContentModifications(), "changed": _changed(e),
    }


def _reminder(r):
    due, day, start = r.dueDateComponents(), None, None
    if due is not None:
        if due.hour() == NO_NUMBER:
            day = f"{due.year():04d}-{due.month():02d}-{due.day():02d}"
        else:
            when = _moment(NSCalendar.currentCalendar().dateFromComponents_(due))   # it may be in another time zone
            day, start = _day(when), _minutes(when)
    repeats = bool(r.hasRecurrenceRules())
    return {
        "key": r.calendarItemIdentifier() + (f"|{day}" if repeats else ""), "id": r.calendarItemIdentifier(),
        "list": r.calendar().calendarIdentifier(), "kind": "task", "title": str(r.title() or ""), "day": day, "start": start, "end": None,
        "done": bool(r.isCompleted()), "locked": repeats or not r.calendar().allowsContentModifications(), "changed": _changed(r),
    }


def _fetch(which):
    got, done = [], threading.Event()

    def take(reminders):
        got.append(reminders)
        done.set()
    _store.fetchRemindersMatchingPredicate_completion_(which, take)
    if not done.wait(WAIT) or got[0] is None:
        raise TimeoutError("Reminders didn't answer, trying again soon")
    return got[0]


def read(first, last, ids):
    _check()
    _store.refreshSourcesIfNecessary()
    begin, end = datetime.fromisoformat(first), datetime.fromisoformat(last) + timedelta(days=1)
    calendars, lists = _lists(EVENT), _lists(REMINDER)
    known = {c.calendarIdentifier() for c in calendars + lists}
    found, ticked = {}, []

    if calendars:
        window = _store.predicateForEventsWithStartDate_endDate_calendars_(_apple_date(begin), _apple_date(end), calendars)
        for e in _store.eventsMatchingPredicate_(window) or []:
            # shortcut: an event over several days shows on its first day only
            if e.status() != 3 and _moment(e.startDate()) >= begin:   # 3: cancelled
                item = _event(e)
                found[item["key"]] = item
    if lists:
        # all open ones: asked for a range of days, Apple leaves out some that have a day but no time
        for r in _fetch(_store.predicateForIncompleteRemindersWithDueDateStarting_ending_calendars_(None, None, lists)):
            item = _reminder(r)
            if item["day"] and first <= item["day"] <= last:
                found[item["key"]] = item
        # a repeating one you tick becomes the next one, and Apple leaves a finished copy: so it can be told from one that was moved
        for r in _fetch(_store.predicateForCompletedRemindersWithCompletionDateStarting_ending_calendars_(_apple_date(begin), None, lists)):
            item = _reminder(r)
            ticked.append({"title": item["title"], "day": item["day"]})

    # what po.wor already knows, also when it's done, without a day or further away
    for kind, name in ids:
        thing = _store.eventWithIdentifier_(name) if kind == "event" else _store.calendarItemWithIdentifier_(name)
        if thing is None or thing.calendar() is None or thing.calendar().calendarIdentifier() not in known:
            continue
        if kind == "event" and (thing.hasRecurrenceRules() or thing.status() == 3):
            continue                 # each time it repeats is in the window above
        item = _event(thing) if kind == "event" else _reminder(thing)
        found.setdefault(item["key"], item)
    return {"items": list(found.values()), "lists": sorted(known), "ticked": ticked}


# ===== Writing =====
def _must(result):
    ok, error = result
    if not ok:
        raise RuntimeError(str(error.localizedDescription()) if error else "Apple didn't save it")


def _home(kind):
    """The calendar or list named po.wor. Made the first time, where your new ones go by default."""
    for c in _lists(kind):
        if c.title() == NAME and c.allowsContentModifications():
            return c
    usual = _store.defaultCalendarForNewEvents() if kind == EVENT else _store.defaultCalendarForNewReminders()
    sources = ([usual.source()] if usual else []) + [s for s in _store.sources() if s.sourceType() in (0, 2)]   # on this Mac, iCloud
    problem = None
    for source in sources:           # some accounts don't let an app make one: then the next
        new = EKCalendar.calendarForEntityType_eventStore_(kind, _store)
        new.setTitle_(NAME)
        new.setSource_(source)
        ok, problem = _store.saveCalendar_commit_error_(new, True, None)
        if ok:
            return new
    raise RuntimeError(f"couldn't make the “{NAME}” calendar" + (f": {problem.localizedDescription()}" if problem else ""))


def _at(day, minutes):
    return datetime.fromisoformat(day) + timedelta(minutes=minutes or 0)


def _set_event_time(e, day, start, end):
    was = None
    if e.startDate() and e.endDate():
        was = _moment(e.endDate()) - _moment(e.startDate())
    if start is None:
        begin = _at(day, 0)
        stop = begin + (was if was and e.isAllDay() else timedelta(days=1, seconds=-1))
    else:
        begin = _at(day, start)
        # no end written: as long as it was, or an hour
        stop = _at(day, end) if end is not None else begin + (was if was and not e.isAllDay() else timedelta(hours=1))
    e.setAllDay_(start is None)
    e.setStartDate_(_apple_date(begin))
    e.setEndDate_(_apple_date(stop))


def _set_due(r, day, start):
    for alarm in list(r.alarms() or []):
        if alarm.absoluteDate() is not None:
            r.removeAlarm_(alarm)    # the old time
    if day is None:
        r.setDueDateComponents_(None)
        return
    when, due = _at(day, start), NSDateComponents.alloc().init()
    due.setYear_(when.year)
    due.setMonth_(when.month)
    due.setDay_(when.day)
    if start is not None:
        due.setHour_(when.hour)
        due.setMinute_(when.minute)
        r.addAlarm_(EKAlarm.alarmWithAbsoluteDate_(_apple_date(when)))   # so it reminds you
    r.setDueDateComponents_(due)


def write(change):
    _check()
    change = json.loads(change)
    event, do = change["kind"] == "event", change["do"]
    if do == "add":
        home = _home(KINDS[change["kind"]])
        thing = EKEvent.eventWithEventStore_(_store) if event else EKReminder.reminderWithEventStore_(_store)
        thing.setCalendar_(home)
    else:
        thing = _store.eventWithIdentifier_(change["id"]) if event else _store.calendarItemWithIdentifier_(change["id"])
        if thing is None:
            if do == "remove":
                return {"ok": True}
            raise LookupError("it's not in Apple any more")
        if event and thing.hasRecurrenceRules():
            raise PermissionError("it repeats: change it in Apple Calendar")
    if do == "remove":
        _must(_store.removeEvent_span_error_(thing, ONLY_THIS, None) if event else _store.removeReminder_commit_error_(thing, True, None))
        return {"ok": True}

    new = change["set"]
    if "title" in new:
        thing.setTitle_(new["title"])
    if "day" in new:
        if event:
            _set_event_time(thing, new["day"], new["start"], new["end"])
        else:
            _set_due(thing, new["day"], new["start"])
    if "done" in new and not event:
        thing.setCompleted_(new["done"])
    try:
        _must(_store.saveEvent_span_error_(thing, ONLY_THIS, None) if event else _store.saveReminder_commit_error_(thing, True, None))
    except Exception:
        thing.rollback()             # not saved, like a meeting someone else made: forget the change
        raise
    return {"item": _event(thing) if event else _reminder(thing)}
