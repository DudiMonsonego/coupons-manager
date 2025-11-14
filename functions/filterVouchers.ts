/**
 * Backend function to filter vouchers with pagination
 * @param {object} params - Filter parameters
 * @param {string} params.family_id - Family ID to filter by
 * @param {string} params.search - Search query
 * @param {string} params.category - Category filter
 * @param {string} params.status - Status filter
 * @param {number} params.minValue - Minimum value filter
 * @param {number} params.maxValue - Maximum value filter
 * @param {number} params.expiryDays - Days until expiry filter
 * @param {number} params.page - Page number (default 1)
 * @param {number} params.limit - Items per page (default 20)
 * @returns {object} - Filtered vouchers with pagination info
 */

export default async function filterVouchers({ family_id, search, category, status, minValue, maxValue, expiryDays, page = 1, limit = 20 }, { base44 }) {
  if (!family_id) {
    throw new Error('family_id is required');
  }

  // Build filter query
  let query = {
    family_id: family_id,
    is_archived: false
  };

  // Category filter
  if (category && category !== 'all') {
    query.category = category;
  }

  // Status filter
  if (status && status !== 'all') {
    query.status = status;
  }

  // Value range filters
  if (minValue !== undefined && minValue !== null) {
    query.value_numeric = { ...query.value_numeric, $gte: minValue };
  }
  if (maxValue !== undefined && maxValue !== null) {
    query.value_numeric = { ...query.value_numeric, $lte: maxValue };
  }

  // Expiry date filter
  if (expiryDays !== undefined && expiryDays !== null) {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + expiryDays);
    
    query.expiry_date = {
      $gte: today.toISOString().split('T')[0],
      $lte: futureDate.toISOString().split('T')[0]
    };
  }

  // Get all vouchers matching the query
  let vouchers = await base44.entities.Voucher.filter(query, '-created_date');

  // Apply search filter (client-side since it's across multiple fields)
  if (search && search.trim() !== '') {
    const searchLower = search.toLowerCase().trim();
    vouchers = vouchers.filter(v => {
      return (
        v.name?.toLowerCase().includes(searchLower) ||
        v.code?.toLowerCase().includes(searchLower) ||
        v.notes?.toLowerCase().includes(searchLower) ||
        v.tag?.toLowerCase().includes(searchLower)
      );
    });
  }

  // Pagination
  const total = vouchers.length;
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;
  const paginatedVouchers = vouchers.slice(skip, skip + limit);

  return {
    vouchers: paginatedVouchers,
    pagination: {
      page: page,
      limit: limit,
      total: total,
      totalPages: totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}