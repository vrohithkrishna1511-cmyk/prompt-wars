import express from 'express';
import { Conversation } from '../models/Conversation.js';
import { protect } from '../middleware/auth.js';
import { emitToUser } from '../services/agents/orchestrator.js';
import { runNotificationAgent } from '../services/agents/notificationAgent.js';

const router = express.Router();

router.get('/conversations', protect, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { participants: req.user._id };
    const conversations = await Conversation.find(filter)
      .populate('participants', 'name role department')
      .populate('messages.sender', 'name role')
      .sort({ lastMessageAt: -1 });
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.post('/conversations/start', protect, async (req, res, next) => {
  try {
    const { recipientId, matchId, subject, initialMessage } = req.body;
    if (!recipientId || !subject) {
      return res.status(400).json({ message: 'recipientId and subject are required.' });
    }

    let existing = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId] },
      ...(matchId ? { match: matchId } : {}),
    })
      .populate('participants', 'name role department')
      .populate('messages.sender', 'name role');

    if (existing) {
      if (initialMessage) {
        existing.messages.push({
          sender: req.user._id,
          senderRole: req.user.role,
          content: initialMessage,
        });
        existing.lastMessageAt = new Date();
        await existing.save();
        existing = await Conversation.findById(existing._id)
          .populate('participants', 'name role department')
          .populate('messages.sender', 'name role');
      }
      return res.json({ conversation: existing });
    }

    const conv = await Conversation.create({
      participants: [req.user._id, recipientId],
      match: matchId || undefined,
      subject,
      messages: initialMessage
        ? [
            {
              sender: req.user._id,
              senderRole: req.user.role,
              content: initialMessage,
            },
          ]
        : [],
      lastMessageAt: new Date(),
    });

    await runNotificationAgent({
      userId: recipientId,
      type: 'message',
      title: 'New Recovery Conversation',
      message: `${req.user.name} started a secure thread: "${subject}"`,
      link: '/dashboard/messages',
    });

    const populated = await Conversation.findById(conv._id)
      .populate('participants', 'name role department')
      .populate('messages.sender', 'name role');

    res.status(201).json({ conversation: populated });
  } catch (err) {
    next(err);
  }
});

router.post('/conversations/:id/send', protect, async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty.' });
    }

    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ message: 'Conversation not found.' });

    const isParticipant =
      req.user.role === 'admin' ||
      conv.participants.some((p) => p.toString() === req.user._id.toString());
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized for this conversation.' });
    }

    conv.messages.push({
      sender: req.user._id,
      senderRole: req.user.role,
      content: content.trim(),
    });
    conv.lastMessageAt = new Date();
    await conv.save();

    const populated = await Conversation.findById(conv._id)
      .populate('participants', 'name role department')
      .populate('messages.sender', 'name role');

    for (const p of conv.participants) {
      if (p.toString() !== req.user._id.toString()) {
        emitToUser(p, 'message:new', {
          conversationId: conv._id,
          conversation: populated,
        });
      }
    }

    res.json({ conversation: populated });
  } catch (err) {
    next(err);
  }
});

export default router;
