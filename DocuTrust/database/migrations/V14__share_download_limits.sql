-- Separate download budgets for share links. Views and downloads are counted
-- and capped independently: viewing only touches view_count / max_views, a
-- download only touches download_count / max_downloads. Existing shares keep
-- an unlimited download budget (max_downloads IS NULL) and download_count = 0.
ALTER TABLE shares ADD COLUMN max_downloads  INTEGER CHECK (max_downloads IS NULL OR max_downloads > 0);
ALTER TABLE shares ADD COLUMN download_count INTEGER NOT NULL DEFAULT 0 CHECK (download_count >= 0);
