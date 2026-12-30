-- Lets the panel detect that another device changed a match first.
ALTER TABLE "Match" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 0;

-- One team per name in each category and season, ignoring case.
CREATE UNIQUE INDEX "Team_season_category_name_key" ON "Team"("seasonId", "category", lower("name"));
