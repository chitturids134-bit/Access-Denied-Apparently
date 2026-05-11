import express from 'express';
import { events } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Middleware to protect all routes
router.use(authMiddleware);

router.get('/', (req, res) => {
    const filteredEvents = events.filter(event => 
        event.creatorId === req.user.id || event.invitedEmails.includes(req.user.email)
    );
    res.json(filteredEvents);
});

router.post('/', (req, res) => {
    const { title, description, date, invitedEmails } = req.body;
    const newEvent = {
        id: Date.now().toString(),
        title,
        description,
        date,
        creatorId: req.user.id,
        invitedEmails: invitedEmails || [],
        rsvps: []
    };
    events.push(newEvent);
    console.log(`Invitations sent for event "${title}" to: ${newEvent.invitedEmails.join(', ')}`);
    res.status(201).json(newEvent);
});

// Vulnerability 2: Any user can view any event (FIXED)
router.get('/:id', (req, res) => {
    const event = events.find(e => e.id === req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    const isCreator = event.creatorId === req.user.id;
    const isInvited = event.invitedEmails.includes(req.user.email);

    if (!isCreator && !isInvited) {
        return res.status(403).json({ message: 'Access denied: You are not invited to this event' });
    }

    res.json({
        ...event,
        isCreator,
        isInvited
    });
});

// Vulnerability 3: Any user can RSVP (FIXED)
router.post('/:id/rsvp', (req, res) => {
    const event = events.find(e => e.id === req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    // Check if the user is invited
    const isInvited = event.invitedEmails.includes(req.user.email);
    const isCreator = event.creatorId === req.user.id;

    if (!isInvited && !isCreator) {
        return res.status(403).json({ message: 'Access denied: You must be invited to RSVP' });
    }

    // Check for duplicate RSVP
    if (event.rsvps.includes(req.user.id)) {
        return res.status(400).json({ message: 'You have already RSVPed for this event' });
    }

    event.rsvps.push(req.user.id);
    res.json({ message: 'RSVP successful', event });
});

// Vulnerability 4: Any user can delete any event (FIXED)
router.delete('/:id', (req, res) => {
    const event = events.find(e => e.id === req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    // Check ownership
    if (event.creatorId !== req.user.id) {
        return res.status(403).json({ message: 'Access denied: Only the creator can delete this event' });
    }

    const index = events.findIndex(e => e.id === req.params.id);
    events.splice(index, 1);
    res.json({ message: 'Event deleted' });
});

export default router;
