/**
 * Validation Utilities
 */

// Validate that name is at least a triple name
exports.isTripleName = (name) => {
  if (!name) return false;
  const parts = name.trim().split(/\s+/);
  return parts.length >= 3;
};

exports.formatDate = (date) => {
  return new Date(date).toISOString().split("T")[0];
};
