-- Phase 16, item C.6 (R-2, decision 0054): the page a reader reads on, paper,
-- sepia or night, kept with the account like the type size and the line height
-- (NFR-5, decision 0009). Additive: every existing account reads on paper.
CREATE TYPE "ReadingTheme" AS ENUM ('PAPER', 'SEPIA', 'NIGHT');

ALTER TABLE "User" ADD COLUMN "readingTheme" "ReadingTheme" NOT NULL DEFAULT 'PAPER';
