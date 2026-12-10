import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: { type: String, default: 'user' },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    isSystem: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' },
    recoveryCase: { type: mongoose.Schema.Types.ObjectId, ref: 'RecoveryCase' },
    subject: { type: String, required: true, trim: true },
    messages: [messageSchema],
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
