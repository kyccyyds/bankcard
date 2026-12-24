-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Bank" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bankId" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "localName" TEXT NOT NULL,
    "logo" TEXT NOT NULL DEFAULT '',
    "logoHeight" TEXT NOT NULL DEFAULT '3.2rem',
    "color" TEXT NOT NULL DEFAULT '#666666',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Bank" ("bankId", "color", "createdAt", "id", "localName", "logo", "logoHeight", "name", "shortName", "updatedAt") SELECT "bankId", "color", "createdAt", "id", "localName", "logo", "logoHeight", "name", "shortName", "updatedAt" FROM "Bank";
DROP TABLE "Bank";
ALTER TABLE "new_Bank" RENAME TO "Bank";
CREATE UNIQUE INDEX "Bank_bankId_key" ON "Bank"("bankId");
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
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Card_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("bankId") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Card" ("alt", "bankId", "bin", "code", "createdAt", "date", "id", "imageUrl", "imageUrlBack", "name", "nameEn", "network", "note", "showBinOnBack", "showDateOnBack", "showNoteOnBack", "status", "type", "updatedAt") SELECT "alt", "bankId", "bin", "code", "createdAt", "date", "id", "imageUrl", "imageUrlBack", "name", "nameEn", "network", "note", "showBinOnBack", "showDateOnBack", "showNoteOnBack", "status", "type", "updatedAt" FROM "Card";
DROP TABLE "Card";
ALTER TABLE "new_Card" RENAME TO "Card";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
