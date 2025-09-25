import prisma from "@packages/libs/prisma";
import cron from "node-cron";

// Runs every hour at minute 0 (e.g., 1:00, 2:00, 3:00, etc.)
cron.schedule("0 * * * *", async () => {
  try {
    const now = new Date();

    // Delete products where isDeleted = true and deletedAt <= now
    await prisma.products.deleteMany({
      where: {
        isDeleted: true,
        deletedAt: {
          lte: now,
        },
      },
    });
  } catch (error) {
    console.log(error);
  }
});
