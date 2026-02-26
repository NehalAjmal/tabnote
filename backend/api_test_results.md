# API Test Results

## Health Check
- Status: 200
- Response:
{"status":"healthy","message":"TabNote API is running"}

## Create Tab
- Status: 200
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Testing","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"active","closed_at":"2026-02-26T12:12:44.199328","domain":"example.com","tags":null}

## Get All Tabs
- Status: 200
- Response:
[{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Testing","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"active","closed_at":"2026-02-26T12:12:44.199328","domain":"example.com","tags":null}]

## Get Specific Tab
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Testing","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"active","closed_at":"2026-02-26T12:12:44.199328","domain":"example.com","tags":null}

## Update Tab
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Updated reason","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"active","closed_at":"2026-02-26T12:12:44.199328","domain":"example.com","tags":null}

## Archive Tab
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Updated reason","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"archived","closed_at":"2026-02-26T12:15:40.159596","domain":"example.com","tags":null}

## Graveyard
- Response:
[{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Updated reason","opened_at":"2026-02-26T12:12:43.873040","remind_at":null,"status":"archived","closed_at":"2026-02-26T12:15:40.159596","domain":"example.com","tags":null}]

## Restore Tab
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Updated reason","opened_at":"2026-02-26T12:16:29.757295","remind_at":null,"status":"active","closed_at":null,"domain":"example.com","tags":null}

## Reminders Due
- Response:
[]

## Snooze Reminder
- Response:
{"id":1,"tab_id":"test123","url":"https://example.com","title":"Example","reason":"Updated reason","opened_at":"2026-02-26T12:16:29.757295","remind_at":"2026-02-27T12:17:10.788858","status":"active","closed_at":null,"domain":"example.com","tags":null}