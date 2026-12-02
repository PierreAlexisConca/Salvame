// MongoDB aggregation pipelines used by the AVSA backend.
// Run with: mongosh "$MONGODB_URI"

// Groups products by category. $toDouble is required because unitPrice is stored
// as Decimal128, which $avg cannot consume directly.
db.products.aggregate([
  {
    $group: {
      _id: "$category",
      totalProducts: { $sum: 1 },
      averagePrice:  { $avg: { $toDouble: "$unitPrice" } },
      totalStock:    { $sum: "$currentStock" }
    }
  },
  {
    $project: {
      _id: 0,
      category:      "$_id",
      totalProducts: 1,
      averagePrice: { $round: ["$averagePrice", 2] },
      totalStock:    1
    }
  },
  {
    $sort: { totalStock: -1 }
  }
]);

// Ranks active agrochemical manufacturers. $addToSet removes duplicate categories,
// and the active filter prevents discontinued products from skewing the average.
db.agrochemicals.aggregate([
  {
    $match: { active: true }
  },
  {
    $group: {
      _id:                "$manufacturer",
      totalProducts:      { $sum: 1 },
      categories:         { $addToSet: "$category" },
      averageWaitingDays: { $avg: "$waitingPeriodDays" }
    }
  },
  {
    $project: {
      _id: 0,
      manufacturer:       "$_id",
      totalProducts:      1,
      categories:         1,
      averageWaitingDays: { $round: ["$averageWaitingDays", 1] }
    }
  },
  {
    $sort: { totalProducts: -1 }
  }
]);
