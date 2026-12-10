// Redacts sensitive ID numbers, emails, and phone numbers from public item listings
export function redactSensitiveText(text = '') {
  if (!text) return '';
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted-email]')
    .replace(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)\d{3}[\s-]?\d{4}/g, '[redacted-phone]')
    .replace(/\b(?:ID|Passport|SSN|Roll|Reg)[\s:#-]*[A-Z0-9-]{4,}\b/gi, '[redacted-id-number]');
}

export function sanitizeFoundItemForPublic(item, viewerUser) {
  const obj = item.toObject ? item.toObject() : { ...item };
  const isOwnerOrAdmin =
    viewerUser &&
    (viewerUser.role === 'admin' ||
      (obj.finder && obj.finder._id
        ? obj.finder._id.toString() === viewerUser._id.toString()
        : obj.finder?.toString() === viewerUser._id.toString()));

  delete obj.privateInspectionNotes;

  if (!isOwnerOrAdmin) {
    obj.description = redactSensitiveText(obj.description);
    obj.distinguishingFeatures = redactSensitiveText(obj.distinguishingFeatures);
    if (obj.isAnonymous && obj.finder && typeof obj.finder === 'object') {
      obj.finder = {
        _id: obj.finder._id,
        name: 'Anonymous Finder',
        role: 'finder',
        department: 'Protected Identity',
      };
    } else if (obj.finder && typeof obj.finder === 'object') {
      obj.finder = {
        _id: obj.finder._id,
        name: obj.finder.name,
        role: obj.finder.role,
        department: obj.finder.department,
      };
    }
  }
  return obj;
}

export function sanitizeLostItemForPublic(item, viewerUser) {
  const obj = item.toObject ? item.toObject() : { ...item };
  const isOwnerOrAdmin =
    viewerUser &&
    (viewerUser.role === 'admin' ||
      (obj.reporter && obj.reporter._id
        ? obj.reporter._id.toString() === viewerUser._id.toString()
        : obj.reporter?.toString() === viewerUser._id.toString()));

  if (!isOwnerOrAdmin) {
    delete obj.privateVerificationDetails;
    obj.description = redactSensitiveText(obj.description);
    if (obj.reporter && typeof obj.reporter === 'object') {
      obj.reporter = {
        _id: obj.reporter._id,
        name: obj.reporter.name,
        role: obj.reporter.role,
        department: obj.reporter.department,
      };
    }
  }
  return obj;
}
