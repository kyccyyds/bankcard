-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Card" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL DEFAULT '',
    "bankId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "date" TEXT NOT NULL,
    "bin" TEXT NOT NULL DEFAULT '',
    "code" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL,
    "imageUrlBack" TEXT NOT NULL DEFAULT '',
    "alt" TEXT NOT NULL DEFAULT '',
    "showDateOnBack" BOOLEAN NOT NULL DEFAULT false,
    "showBinOnBack" BOOLEAN NOT NULL DEFAULT false,
    "showNoteOnBack" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Card_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("bankId") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Card" ("alt", "bankId", "bin", "code", "createdAt", "date", "id", "imageUrl", "imageUrlBack", "name", "network", "note", "showBinOnBack", "showDateOnBack", "showNoteOnBack", "status", "type", "updatedAt") SELECT "alt", "bankId", "bin", "code", "createdAt", "date", "id", "imageUrl", "imageUrlBack", "name", "network", "note", "showBinOnBack", "showDateOnBack", "showNoteOnBack", "status", "type", "updatedAt" FROM "Card";
DROP TABLE "Card";
ALTER TABLE "new_Card" RENAME TO "Card";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
