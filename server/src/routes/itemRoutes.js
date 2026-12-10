import express from 'express';
import { LostItem, ITEM_CATEGORIES } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Match } from '../models/Match.js';
import { RecoveryCase } from '../models/RecoveryCase.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { sanitizeFoundItemForPublic, sanitizeLostItemForPublic } from '../utils/privacy.js';
import { triggerLostItemWorkflow, triggerFoundItemWorkflow } from '../services/agents/workflowRunner.js';

const router = express.Router();

router.post('/upload', protect, uploadImages.array('images', 5), (req, res) => {
  const urls = (req.files || []).map((file) => `/uploads/${file.filename}`);
  res.status(201).json({ urls });
});

router.get('/stats', optionalAuth, async (_req, res, next) => {
  try {
    const [totalLost, totalFound, totalMatches, recoveredCases, recentMatches] = await Promise.all([
      LostItem.countDocuments({ isFlagged: false }),
      FoundItem.countDocuments({ isFlagged: false }),
      Match.countDocuments({ status: { $ne: 'rejected' } }),
      RecoveryCase.countDocuments({ status: 'recovered' }),
      Match.countDocuments({ confidenceLevel: 'High', status: { $ne: 'rejected' } }),
    ]);

    const categoryAgg = await LostItem.aggregate([
      { $group: { _id: '$category', lost: { $sum: 1 } } },
    ]);
    const foundCatAgg = await FoundItem.aggregate([
      { $group: { _id: '$category', found: { $sum: 1 } } },
    ]);

    const categoryMap = new Map();
    ITEM_CATEGORIES.forEach((cat) => categoryMap.set(cat, { category: cat, lost: 0, found: 0 }));
    categoryAgg.forEach((row) => {
      const entry = categoryMap.get(row._id) || { category: row._id, lost: 0, found: 0 };
      entry.lost = row.lost;
      categoryMap.set(row._id, entry);
    });
    foundCatAgg.forEach((row) => {
      const entry = categoryMap.get(row._id) || { category: row._id, lost: 0, found: 0 };
      entry.found = row.found;
      categoryMap.set(row._id, entry);
    });

    const locationAgg = await LostItem.aggregate([
      { $group: { _id: '$location.name', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);

    res.json({
      totals: {
        totalLost,
        totalFound,
        potentialMatches: totalMatches,
        highConfidenceMatches: recentMatches,
        recoveredItems: recoveredCases,
      },
      categories: Array.from(categoryMap.values()),
      topLocations: locationAgg.map((l) => ({ name: l._id || 'Campus', count: l.count })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/browse', optionalAuth, async (req, res, next) => {
  try {
    const {
      type = 'all',
      category,
      search,
      location,
      status,
      sort = 'newest',
    } = req.query;

    const filter = { isFlagged: false };
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (location) {
      filter['location.name'] = { $regex: location, $options: 'i' };
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { color: { $regex: search, $options: 'i' } },
        { 'location.name': { $regex: search, $options: 'i' } },
      ];
    }

    const sortSpec = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    let lost = [];
    let found = [];
    if (type === 'all' || type === 'lost') {
      const lostDocs = await LostItem.find(filter)
        .populate('reporter', 'name role department')
        .sort(sortSpec)
        .limit(50);
      lost = lostDocs.map((d) => ({
        ...sanitizeLostItemForPublic(d, req.user),
        itemType: 'lost',
      }));
    }
    if (type === 'all' || type === 'found') {
      const foundDocs = await FoundItem.find(filter)
        .populate('finder', 'name role department')
        .sort(sortSpec)
        .limit(50);
      found = foundDocs.map((d) => ({
        ...sanitizeFoundItemForPublic(d, req.user),
        itemType: 'found',
      }));
    }

    const combined = [...lost, ...found].sort((a, b) => {
      const da = new Date(a.createdAt).getTime();
      const db = new Date(b.createdAt).getTime();
      return sort === 'oldest' ? da - db : db - da;
    });

    res.json({ items: combined, lostCount: lost.length, foundCount: found.length });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', protect, async (req, res, next) => {
  try {
    const [lostItems, foundItems] = await Promise.all([
      LostItem.find({ reporter: req.user._id }).sort({ createdAt: -1 }),
      FoundItem.find({ finder: req.user._id }).sort({ createdAt: -1 }),
    ]);
    res.json({ lostItems, foundItems });
  } catch (err) {
    next(err);
  }
});

router.post('/lost', protect, async (req, res, next) => {
  try {
    const {
      title,
      category,
      description,
      brand,
      color,
      distinguishingFeatures,
      privateVerificationDetails,
      dateLost,
      approximateTime,
      location,
      images,
      contactPreference,
      rewardNote,
    } = req.body;

    if (!title || !category || !description || !dateLost || !location?.name) {
      return res.status(400).json({ message: 'Please complete all required lost item fields.' });
    }

    const lostItem = await LostItem.create({
      reporter: req.user._id,
      title,
      category,
      description,
      brand: brand || '',
      color: color || '',
      distinguishingFeatures: distinguishingFeatures || '',
      privateVerificationDetails: privateVerificationDetails || distinguishingFeatures || '',
      dateLost: new Date(dateLost),
      approximateTime: approximateTime || 'Afternoon',
      location: {
        name: location.name,
        building: location.building || '',
        coordinates: {
          lat: Number(location.coordinates?.lat ?? 37.4275),
          lng: Number(location.coordinates?.lng ?? -122.1697),
        },
      },
      images: Array.isArray(images) ? images : [],
      contactPreference: contactPreference || 'in-app',
      rewardNote: rewardNote || '',
      status: 'open',
    });

    // Run Agentic AI workflow (Report Analysis -> Image Analysis -> Matchmaking -> Notification)
    const matches = await triggerLostItemWorkflow(lostItem);
    const updated = await LostItem.findById(lostItem._id).populate('reporter', 'name role department');

    res.status(201).json({
      item: updated,
      matchesCreated: matches.length,
      topConfidence: matches.length
        ? Math.max(...matches.map((m) => m.confidenceScore))
        : 0,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/found', protect, async (req, res, next) => {
  try {
    const {
      title,
      category,
      description,
      brand,
      color,
      distinguishingFeatures,
      privateInspectionNotes,
      containsSensitiveIdInfo,
      dateFound,
      approximateTime,
      location,
      storageLocation,
      images,
      contactPreference,
      isAnonymous,
    } = req.body;

    if (!title || !category || !description || !dateFound || !location?.name) {
      return res.status(400).json({ message: 'Please complete all required found item fields.' });
    }

    const foundItem = await FoundItem.create({
      finder: req.user._id,
      title,
      category,
      description,
      brand: brand || '',
      color: color || '',
      distinguishingFeatures: distinguishingFeatures || '',
      privateInspectionNotes: privateInspectionNotes || distinguishingFeatures || '',
      containsSensitiveIdInfo: Boolean(containsSensitiveIdInfo || category === 'Identity Cards'),
      dateFound: new Date(dateFound),
      approximateTime: approximateTime || 'Afternoon',
      location: {
        name: location.name,
        building: location.building || '',
        coordinates: {
          lat: Number(location.coordinates?.lat ?? 37.4275),
          lng: Number(location.coordinates?.lng ?? -122.1697),
        },
      },
      storageLocation: storageLocation || 'Campus Security Desk',
      images: Array.isArray(images) ? images : [],
      contactPreference: contactPreference || 'in-app',
      isAnonymous: Boolean(isAnonymous),
      status: 'available',
    });

    const matches = await triggerFoundItemWorkflow(foundItem);
    const updated = await FoundItem.findById(foundItem._id).populate('finder', 'name role department');

    res.status(201).json({
      item: sanitizeFoundItemForPublic(updated, req.user),
      matchesCreated: matches.length,
      topConfidence: matches.length
        ? Math.max(...matches.map((m) => m.confidenceScore))
        : 0,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/lost/:id', optionalAuth, async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id).populate('reporter', 'name role department');
    if (!item) return res.status(404).json({ message: 'Lost item report not found.' });
    res.json({ item: sanitizeLostItemForPublic(item, req.user), itemType: 'lost' });
  } catch (err) {
    next(err);
  }
});

router.get('/found/:id', optionalAuth, async (req, res, next) => {
  try {
    const item = await FoundItem.findById(req.params.id).populate('finder', 'name role department');
    if (!item) return res.status(404).json({ message: 'Found item report not found.' });
    res.json({ item: sanitizeFoundItemForPublic(item, req.user), itemType: 'found' });
  } catch (err) {
    next(err);
  }
});

export default router;
