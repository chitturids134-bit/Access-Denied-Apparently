# Vulnerability Investigation Report

Before applying fixes, the following vulnerabilities were identified in the Event Manager application.

## 1. Unauthorized Event Discovery
- **Endpoint**: `GET /api/events`
- **Observation**: The endpoint returns all events in the system to any authenticated user.
- **Evidence**: In `server/routes/events.js`, the route handler returns the entire `events` array without filtering by `creatorId` or `invitedEmails`.
- **Risk**: Users can see private events they were not invited to.

## 2. Private Detail Disclosure
- **Endpoint**: `GET /api/events/:id`
- **Observation**: Any authenticated user can view the full details of any event if they know the ID.
- **Evidence**: In `server/routes/events.js`, the route handler fetches the event by ID and returns it without checking if the user is the creator or an invitee.
- **Risk**: Leaks sensitive event information (time, location, guest list) to unauthorized users.

## 3. RSVP Gatekeeping Bypass
- **Endpoint**: `POST /api/events/:id/rsvp`
- **Observation**: Any authenticated user can RSVP to any event, even if not on the guest list.
- **Evidence**: In `server/routes/events.js`, the RSVP handler pushes the user's ID to the event's `rsvps` array without verifying if the user's email is in the `invitedEmails` list.
- **Risk**: Allows anyone to join private events.

## 4. Unauthorized Data Deletion
- **Endpoint**: `DELETE /api/events/:id`
- **Observation**: Any authenticated user can delete any event.
- **Evidence**: In `server/routes/events.js`, the delete handler removes the event from the store based on ID without checking if `req.user.id` matches `event.creatorId`.
- **Risk**: Malicious or accidental deletion of other users' data.

## 5. Misleading UI
- **Component**: `client/src/pages/EventDetail.jsx`
- **Observation**: Action buttons (RSVP and Delete) are visible to all logged-in users regardless of their permissions.
- **Evidence**: The JSX unconditionally renders the RSVP and Delete buttons for any user who can view the page.
- **Risk**: Encourages unauthorized actions and provides a confusing user experience.
