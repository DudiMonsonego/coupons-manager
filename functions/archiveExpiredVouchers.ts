import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// This function automatically archives expired vouchers
// Run this daily via scheduler
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const archivedCount = [];
    const restoredCount = [];

    // Get all vouchers (not archived)
    const activeVouchers = await base44.asServiceRole.entities.Voucher.filter({
      is_archived: false
    });

    // Archive expired vouchers
    for (const voucher of activeVouchers) {
      const expiryDate = new Date(voucher.expiry_date);
      expiryDate.setHours(23, 59, 59, 999);

      if (expiryDate < today && voucher.status !== 'fully_used') {
        await base44.asServiceRole.entities.Voucher.update(voucher.id, {
          is_archived: true,
          status: 'expired'
        });
        archivedCount.push(voucher.name);
      }
    }

    // Get all archived vouchers to check if any should be restored
    const archivedVouchers = await base44.asServiceRole.entities.Voucher.filter({
      is_archived: true
    });

    // Restore vouchers that are now valid (expiry date was extended)
    for (const voucher of archivedVouchers) {
      const expiryDate = new Date(voucher.expiry_date);
      expiryDate.setHours(23, 59, 59, 999);

      // If expiry date is in the future and status is expired, restore it
      if (expiryDate >= today && voucher.status === 'expired') {
        await base44.asServiceRole.entities.Voucher.update(voucher.id, {
          is_archived: false,
          status: 'unused'
        });
        restoredCount.push(voucher.name);
      }
    }

    return Response.json({
      success: true,
      archived: archivedCount.length,
      archivedVouchers: archivedCount,
      restored: restoredCount.length,
      restoredVouchers: restoredCount
    });

  } catch (error) {
    console.error("Error archiving expired vouchers:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});